import {
  generateId,
  isSupabaseServiceConfigured,
  mutateDatabase,
  readDatabase,
  type LocalDatabaseState,
} from "@/lib/database/store";
import {
  applyVerifiedWebhookStatusInSupabase,
  getNotificationJobAndEnquiryInSupabase,
  recordNotificationAttemptInSupabase,
} from "@/lib/database/supabase-repo";
import {
  buildEnquiryEmailSubject,
  getActiveEmailProviderName,
  getCompanyNotificationEmail,
  sendCompanyEmailAlert,
} from "@/lib/email/client";
import {
  getOperationalMode,
  maskEmail,
} from "@/lib/security";
import {
  getCeoWhatsAppNumber,
  getCtoWhatsAppNumber,
  sendWhatsAppEnquiryAlert,
} from "@/lib/whatsapp/client";
import type {
  EnquiryRecord,
  NotificationChannel,
  NotificationJobRecord,
  NotificationState,
  OperationalMode,
} from "@/types";

export interface DispatchOptions {
  mode?: OperationalMode;
  siteUrl?: string;
  whatsappFetcher?: typeof fetch;
  emailFetcher?: typeof fetch;
}

/**
 * Transactionally creates the official company email notification job for each enquiry:
 *   - RAVS TECH Company Email (ravs.glob@gmail.com)
 */
export function enqueueEnquiryNotificationJobs(
  state: LocalDatabaseState,
  enquiry: EnquiryRecord,
  mode: OperationalMode = getOperationalMode()
): NotificationJobRecord[] {
  const now = new Date().toISOString();
  const emailSubject = buildEnquiryEmailSubject(enquiry.referenceId);

  const specs: {
    channel: NotificationChannel;
    recipientLabel: string;
    recipientMasked: string;
    provider: NotificationJobRecord["provider"];
    payloadPreview: string;
  }[] = [
    {
      channel: "email_company",
      recipientLabel: "RAVS TECH Official Email",
      recipientMasked: maskEmail(getCompanyNotificationEmail()),
      provider:
        mode === "local"
          ? "local_test"
          : getActiveEmailProviderName() === "resend"
            ? "resend"
            : "gmail_smtp",
      payloadPreview: `${emailSubject} | Client: ${enquiry.clientName} (${enquiry.clientEmail}) | Project: ${enquiry.projectTitle}`,
    },
  ];

  const created: NotificationJobRecord[] = [];
  for (const spec of specs) {
    const idempotencyKey = `${enquiry.referenceId}:${spec.channel}`;
    const existing = state.notificationJobs.find(
      (j) => j.idempotencyKey === idempotencyKey
    );
    if (existing) {
      created.push(existing);
      continue;
    }

    const job: NotificationJobRecord = {
      id: generateId(),
      enquiryId: enquiry.id,
      referenceId: enquiry.referenceId,
      channel: spec.channel,
      recipientLabel: spec.recipientLabel,
      recipientMasked: spec.recipientMasked,
      provider: spec.provider,
      mode,
      state: "queued",
      providerMessageId: null,
      attemptCount: 0,
      maxAttempts: 5,
      lastError: null,
      payloadPreview: spec.payloadPreview,
      idempotencyKey,
      createdAt: now,
      updatedAt: now,
    };
    state.notificationJobs.unshift(job);
    created.push(job);
  }
  return created;
}

/**
 * Executes a single notification job independently and logs the attempt.
 * Preserves enquiry even when external delivery fails.
 */
export async function executeNotificationJob(
  jobId: string,
  options: DispatchOptions = {}
): Promise<NotificationJobRecord | null> {
  const useSupabase = isSupabaseServiceConfigured();
  let job: NotificationJobRecord | undefined;
  let enquiry: EnquiryRecord | undefined;

  if (useSupabase) {
    const loaded = await getNotificationJobAndEnquiryInSupabase(jobId);
    if (!loaded) return null;
    job = loaded.job;
    enquiry = loaded.enquiry;
  } else {
    const snapshot = readDatabase();
    job = snapshot.notificationJobs.find((j) => j.id === jobId);
    if (!job) return null;
    enquiry = snapshot.enquiries.find((e) => e.id === job!.enquiryId);
    if (!enquiry) return null;
  }

  const mode = options.mode ?? job.mode ?? getOperationalMode();
  const siteUrl =
    options.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  let ok = false;
  let simulated = false;
  let provider: NotificationJobRecord["provider"] = job.provider;
  let httpStatus: number | null = null;
  let providerMessageId: string | null = null;
  let summary = "";
  let error: string | undefined;

  if (job.channel === "whatsapp_ceo" || job.channel === "whatsapp_cto") {
    const recipientPhone =
      job.channel === "whatsapp_ceo"
        ? getCeoWhatsAppNumber()
        : getCtoWhatsAppNumber();
    const res = await sendWhatsAppEnquiryAlert({
      recipientPhone,
      recipientLabel: job.recipientLabel,
      enquiry,
      siteUrl,
      mode,
      fetcher: options.whatsappFetcher,
    });
    ok = res.ok;
    simulated = res.simulated;
    provider = res.provider;
    httpStatus = res.httpStatus;
    providerMessageId = res.providerMessageId;
    summary = res.summary;
    error = res.error;
  } else {
    const res = await sendCompanyEmailAlert({
      recipientEmail: getCompanyNotificationEmail(),
      enquiry,
      siteUrl,
      mode,
      fetcher: options.emailFetcher,
    });
    ok = res.ok;
    simulated = res.simulated;
    provider = res.provider;
    httpStatus = res.httpStatus;
    providerMessageId = res.providerMessageId;
    summary = res.summary;
    error = res.error;
  }

  if (useSupabase) {
    return recordNotificationAttemptInSupabase(jobId, {
      attemptCount: job.attemptCount + 1,
      provider,
      providerMessageId: providerMessageId || job.providerMessageId,
      state: ok ? "submitted" : "failed",
      lastError: ok ? null : error || summary,
      attemptStatus: simulated ? "simulated" : ok ? "succeeded" : "failed",
      httpStatus,
      responseSummary: summary,
    });
  }

  return mutateDatabase((state) => {
    const target = state.notificationJobs.find((j) => j.id === jobId);
    if (!target) return null;

    target.attemptCount += 1;
    target.provider = provider;
    target.providerMessageId = providerMessageId || target.providerMessageId;
    // IMPORTANT: Never mark as "delivered" or "read" on initial submission.
    // Only verified webhook events promote state to "delivered" or "read".
    target.state = ok ? "submitted" : "failed";
    target.lastError = ok ? null : error || summary;
    target.updatedAt = new Date().toISOString();

    state.notificationAttempts.unshift({
      id: generateId(),
      jobId: target.id,
      attemptNumber: target.attemptCount,
      provider,
      status: simulated ? "simulated" : ok ? "succeeded" : "failed",
      httpStatus,
      responseSummary: summary,
      createdAt: new Date().toISOString(),
    });

    return target;
  });
}

/**
 * Dispatches all notification jobs for an enquiry concurrently so a failure in
 * one destination never blocks the other two.
 */
export async function dispatchEnquiryNotifications(
  jobIds: string[],
  options: DispatchOptions = {}
): Promise<NotificationJobRecord[]> {
  const settled = await Promise.all(
    jobIds.map((id) => executeNotificationJob(id, options))
  );
  return settled.filter((j): j is NotificationJobRecord => j !== null);
}

/**
 * Updates notification state strictly from verified provider webhooks.
 * Ignores duplicate or regressive transitions.
 */
const STATE_RANK: Record<NotificationState, number> = {
  queued: 0,
  submitted: 1,
  sent: 2,
  delivered: 3,
  read: 4,
  failed: 5,
};

export function applyVerifiedWebhookStatus(
  providerMessageId: string,
  nextState: NotificationState,
  detail?: string
): NotificationJobRecord | null {
  return mutateDatabase((state) => {
    const job = state.notificationJobs.find(
      (j) => j.providerMessageId === providerMessageId
    );
    if (!job) return null;

    // Prevent duplicate or out-of-order regression (except explicit failure)
    if (nextState !== "failed" && STATE_RANK[nextState] <= STATE_RANK[job.state]) {
      return job;
    }

    job.state = nextState;
    if (nextState === "failed" && detail) {
      job.lastError = detail;
    }
    job.updatedAt = new Date().toISOString();

    state.notificationAttempts.unshift({
      id: generateId(),
      jobId: job.id,
      attemptNumber: job.attemptCount,
      provider: `${job.provider}:webhook`,
      status: nextState === "failed" ? "failed" : "succeeded",
      httpStatus: 200,
      responseSummary:
        detail || `Verified webhook transitioned notification to "${nextState}".`,
      createdAt: new Date().toISOString(),
    });

    return job;
  });
}

export async function applyVerifiedWebhookStatusAsync(
  providerMessageId: string,
  nextState: NotificationState,
  detail?: string
): Promise<NotificationJobRecord | null> {
  if (isSupabaseServiceConfigured()) {
    return applyVerifiedWebhookStatusInSupabase(
      providerMessageId,
      nextState,
      detail
    );
  }
  return applyVerifiedWebhookStatus(providerMessageId, nextState, detail);
}
