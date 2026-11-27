import {
  appendAuditLog,
  generateId,
  isSupabaseServiceConfigured,
  mutateDatabase,
  nextEnquiryReference,
  readDatabase,
} from "@/lib/database/store";
import {
  createEnquiryInSupabase,
  lookupTrackedEnquiryInSupabase,
  postClientTrackedMessageInSupabase,
} from "@/lib/database/supabase-repo";
import {
  dispatchEnquiryNotifications,
  enqueueEnquiryNotificationJobs,
  type DispatchOptions,
} from "@/lib/notifications/orchestrator";
import {
  generateTrackingToken,
  getOperationalMode,
  safeEqual,
  sha256,
} from "@/lib/security";
import type {
  EnquiryCategory,
  EnquiryRecord,
  MessageRecord,
  NotificationJobRecord,
} from "@/types";

export interface CreateEnquiryInput {
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  intent: string;
  category: EnquiryCategory;
  projectTitle: string;
  description: string;
  estimatedBudgetInr: string;
  expectedDeadline: string;
  hardwareRequirements: string;
  softwareRequirements: string;
  additionalInfo: string;
  consentAccepted: true;
  idempotencyKey?: string;
}

export interface CreateEnquiryOutput {
  enquiry: EnquiryRecord;
  trackingToken: string | null; // Returned only on fresh creation (null on idempotent replay)
  duplicatePrevented: boolean;
  notificationJobs: NotificationJobRecord[];
}

/**
 * Atomically persists Client, Enquiry, Shared Conversation, Initial Message,
 * and THREE independent Notification Jobs (CEO WhatsApp, CTO WhatsApp, Company Email),
 * then dispatches the notification jobs without risking loss of the enquiry.
 */
export async function createClientEnquiry(
  input: CreateEnquiryInput,
  dispatchOptions: DispatchOptions = {}
): Promise<CreateEnquiryOutput> {
  const mode = dispatchOptions.mode ?? getOperationalMode();

  if (isSupabaseServiceConfigured()) {
    const rawTrackingToken = generateTrackingToken();
    const trackingTokenHash = sha256(rawTrackingToken);
    const sbResult = await createEnquiryInSupabase(
      input,
      trackingTokenHash,
      mode
    );
    if (sbResult.duplicate) {
      return {
        enquiry: sbResult.enquiry,
        trackingToken: null,
        duplicatePrevented: true,
        notificationJobs: sbResult.jobs,
      };
    }
    const notificationJobs = await dispatchEnquiryNotifications(
      sbResult.jobIds,
      { ...dispatchOptions, mode }
    );
    return {
      enquiry: sbResult.enquiry,
      trackingToken: rawTrackingToken,
      duplicatePrevented: false,
      notificationJobs,
    };
  }

  // Check idempotency key to prevent duplicate submissions
  if (input.idempotencyKey) {
    const existingState = readDatabase();
    const existing = existingState.enquiries.find(
      (e) => e.idempotencyKey === input.idempotencyKey
    );
    if (existing) {
      const existingJobs = existingState.notificationJobs.filter(
        (j) => j.enquiryId === existing.id
      );
      return {
        enquiry: existing,
        trackingToken: null,
        duplicatePrevented: true,
        notificationJobs: existingJobs,
      };
    }
  }

  const rawTrackingToken = generateTrackingToken();
  const trackingTokenHash = sha256(rawTrackingToken);
  const now = new Date().toISOString();

  const { enquiry, jobIds } = mutateDatabase((state) => {
    // Upsert client by email
    let client = state.clients.find(
      (c) => c.email.toLowerCase() === input.email.toLowerCase()
    );
    if (!client) {
      client = {
        id: generateId(),
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        organization: input.organization,
        createdAt: now,
        updatedAt: now,
      };
      state.clients.unshift(client);
    } else {
      client.fullName = input.fullName;
      client.phone = input.phone;
      if (input.organization) client.organization = input.organization;
      client.updatedAt = now;
    }

    const referenceId = nextEnquiryReference(state);
    const createdEnquiry: EnquiryRecord = {
      id: generateId(),
      referenceId,
      trackingTokenHash,
      clientId: client.id,
      clientName: input.fullName,
      clientEmail: input.email,
      clientPhone: input.phone,
      organization: input.organization,
      intent: input.intent,
      category: input.category,
      projectTitle: input.projectTitle,
      description: input.description,
      estimatedBudgetInr: input.estimatedBudgetInr,
      expectedDeadline: input.expectedDeadline,
      hardwareRequirements: input.hardwareRequirements,
      softwareRequirements: input.softwareRequirements,
      additionalInfo: input.additionalInfo,
      consentAccepted: true,
      stage: "New",
      priority: "Medium",
      assignedExecutiveId: null,
      assignedExecutiveName: null,
      followUpDate: null,
      idempotencyKey: input.idempotencyKey,
      createdAt: now,
      updatedAt: now,
    };
    state.enquiries.unshift(createdEnquiry);

    // Create shared conversation for CEO & CTO
    const conversationId = generateId();
    state.conversations.unshift({
      id: conversationId,
      enquiryId: createdEnquiry.id,
      referenceId,
      clientName: input.fullName,
      projectTitle: input.projectTitle,
      status: "Awaiting RAVS",
      unreadByCeo: 1,
      unreadByCto: 1,
      lastRespondedBy: null,
      lastMessageAt: now,
      createdAt: now,
    });

    // Store initial requirement summary as first client message
    const firstMessage: MessageRecord = {
      id: generateId(),
      conversationId,
      enquiryId: createdEnquiry.id,
      senderType: "client",
      senderId: client.id,
      senderName: input.fullName,
      body: `[${input.intent} — ${input.category}]\nProject: ${input.projectTitle}\nBudget: ${input.estimatedBudgetInr}\nDeadline: ${input.expectedDeadline}\n\n${input.description}`,
      createdAt: now,
    };
    state.messages.push(firstMessage);

    // Transactionally enqueue 3 independent notification jobs
    const jobs = enqueueEnquiryNotificationJobs(state, createdEnquiry, mode);

    appendAuditLog(state, {
      actorId: client.id,
      actorName: input.fullName,
      actorRole: "Client",
      action: "enquiry.created",
      entityType: "enquiry",
      entityId: createdEnquiry.id,
      summary: `Created enquiry ${referenceId} (${input.category}) with email notification job.`,
    });

    return { enquiry: createdEnquiry, jobIds: jobs.map((j) => j.id) };
  });

  // Dispatch all 3 jobs concurrently — enquiry remains saved even if external APIs fail
  const notificationJobs = await dispatchEnquiryNotifications(jobIds, {
    ...dispatchOptions,
    mode,
  });

  return {
    enquiry,
    trackingToken: rawTrackingToken,
    duplicatePrevented: false,
    notificationJobs,
  };
}

/**
 * Verifies BOTH enquiry referenceId AND revocable trackingToken before exposing
 * any enquiry details or conversation messages.
 */
export function lookupTrackedEnquiry(referenceId: string, trackingToken: string) {
  const state = readDatabase();
  const enquiry = state.enquiries.find(
    (e) => e.referenceId.toUpperCase() === referenceId.trim().toUpperCase()
  );
  if (!enquiry) return null;

  const candidateHash = sha256(trackingToken.trim());
  if (!safeEqual(candidateHash, enquiry.trackingTokenHash)) {
    return null;
  }

  const conversation = state.conversations.find((c) => c.enquiryId === enquiry.id);
  const messages = state.messages
    .filter((m) => m.enquiryId === enquiry.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    referenceId: enquiry.referenceId,
    projectTitle: enquiry.projectTitle,
    category: enquiry.category,
    stage: enquiry.stage,
    createdAt: enquiry.createdAt,
    updatedAt: enquiry.updatedAt,
    conversationStatus: conversation?.status || "Open",
    messages: messages.map((m) => ({
      id: m.id,
      senderType: m.senderType,
      senderName: m.senderType === "executive" ? `RAVS TECH (${m.senderRole || "Leadership"})` : m.senderName,
      body: m.body,
      createdAt: m.createdAt,
    })),
  };
}

export function postClientTrackedMessage(
  referenceId: string,
  trackingToken: string,
  body: string
): MessageRecord | null {
  return mutateDatabase((state) => {
    const enquiry = state.enquiries.find(
      (e) => e.referenceId.toUpperCase() === referenceId.trim().toUpperCase()
    );
    if (!enquiry) return null;

    const candidateHash = sha256(trackingToken.trim());
    if (!safeEqual(candidateHash, enquiry.trackingTokenHash)) return null;

    const conversation = state.conversations.find((c) => c.enquiryId === enquiry.id);
    if (!conversation) return null;

    const now = new Date().toISOString();
    const message: MessageRecord = {
      id: generateId(),
      conversationId: conversation.id,
      enquiryId: enquiry.id,
      senderType: "client",
      senderId: enquiry.clientId,
      senderName: enquiry.clientName,
      body,
      createdAt: now,
    };
    state.messages.push(message);
    conversation.status = "Awaiting RAVS";
    conversation.unreadByCeo += 1;
    conversation.unreadByCto += 1;
    conversation.lastMessageAt = now;
    enquiry.updatedAt = now;

    return message;
  });
}

export async function lookupTrackedEnquiryAsync(
  referenceId: string,
  trackingToken: string
) {
  if (isSupabaseServiceConfigured()) {
    return lookupTrackedEnquiryInSupabase(referenceId, trackingToken);
  }
  return lookupTrackedEnquiry(referenceId, trackingToken);
}

export async function postClientTrackedMessageAsync(
  referenceId: string,
  trackingToken: string,
  body: string
): Promise<MessageRecord | null> {
  if (isSupabaseServiceConfigured()) {
    return postClientTrackedMessageInSupabase(referenceId, trackingToken, body);
  }
  return postClientTrackedMessage(referenceId, trackingToken, body);
}
