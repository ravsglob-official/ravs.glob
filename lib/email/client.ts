import nodemailer from "nodemailer";
import { escapeHtml, getOperationalMode, sanitizeHeader } from "@/lib/security";
import type { EnquiryRecord, OperationalMode } from "@/types";

export interface EmailDeliveryResult {
  ok: boolean;
  simulated: boolean;
  provider: "resend" | "gmail_smtp" | "gmail_oauth" | "local_test";
  httpStatus: number | null;
  providerMessageId: string | null;
  summary: string;
  error?: string;
}

export function getCompanyNotificationEmail(): string {
  return process.env.COMPANY_EMAIL || "ravs.glob@gmail.com";
}

export function isGmailSmtpConfigured(): boolean {
  return Boolean(
    process.env.GMAIL_SMTP_USER?.trim() &&
      process.env.GMAIL_SMTP_APP_PASSWORD?.trim()
  );
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.EMAIL_PROVIDER_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export function getActiveEmailProviderName(): "gmail_smtp" | "resend" | "unconfigured" {
  const configuredChoice = (process.env.EMAIL_PROVIDER || "").trim().toLowerCase();
  if (configuredChoice === "gmail_smtp" && isGmailSmtpConfigured()) return "gmail_smtp";
  if (configuredChoice === "resend" && isResendConfigured()) return "resend";
  // Auto-detect if user filled credentials without toggling EMAIL_PROVIDER
  if (isGmailSmtpConfigured()) return "gmail_smtp";
  if (isResendConfigured()) return "resend";
  return "unconfigured";
}

export function isEmailProviderConfigured(): boolean {
  return getActiveEmailProviderName() !== "unconfigured";
}

export function buildEnquiryEmailSubject(enquiryId: string): string {
  return sanitizeHeader(`[RAVS TECH] New Client Enquiry — ${enquiryId}`);
}

export function buildEnquiryEmailHtml(enquiry: EnquiryRecord, siteUrl: string): string {
  const dashboardUrl = `${siteUrl.replace(/\/$/, "")}/admin/enquiries/${encodeURIComponent(enquiry.id)}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(buildEnquiryEmailSubject(enquiry.referenceId))}</title>
</head>
<body style="margin:0;padding:24px;background:#05070D;color:#FFFFFF;font-family:Inter,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#0B1220;border:1px solid #1E293B;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;border-bottom:1px solid #1E293B;background:#05070D;">
        <div style="font-size:12px;letter-spacing:0.2em;color:#00E5FF;font-weight:700;">RAVS TECH — RAVS CONNECT</div>
        <h1 style="margin:8px 0 0;font-size:20px;color:#FFFFFF;">New Client Enquiry — ${escapeHtml(enquiry.referenceId)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <p style="margin:0 0 16px;color:#BFC9D9;font-size:14px;line-height:1.6;">
          A new client enquiry has been securely recorded in RAVS COMMAND.
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="font-size:13px;border-collapse:collapse;">
          <tr><td style="color:#94A3B8;width:160px;">Reference ID</td><td style="color:#00E5FF;font-family:monospace;">${escapeHtml(enquiry.referenceId)}</td></tr>
          <tr><td style="color:#94A3B8;">Client Name</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.clientName)}</td></tr>
          <tr><td style="color:#94A3B8;">Email</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.clientEmail)}</td></tr>
          <tr><td style="color:#94A3B8;">Organization</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.organization || "Not specified")}</td></tr>
          <tr><td style="color:#94A3B8;">Category</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.category)}</td></tr>
          <tr><td style="color:#94A3B8;">Project Title</td><td style="color:#FFFFFF;font-weight:600;">${escapeHtml(enquiry.projectTitle)}</td></tr>
          <tr><td style="color:#94A3B8;">Estimated Budget</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.estimatedBudgetInr || "To be discussed (INR)")}</td></tr>
          <tr><td style="color:#94A3B8;">Expected Deadline</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.expectedDeadline || "Flexible")}</td></tr>
          <tr><td style="color:#94A3B8;">Submitted At</td><td style="color:#FFFFFF;">${escapeHtml(enquiry.createdAt)}</td></tr>
        </table>
        <div style="margin-top:18px;padding:14px;background:#111827;border-radius:8px;border:1px solid #1E293B;">
          <div style="font-size:11px;letter-spacing:0.12em;color:#00E5FF;margin-bottom:6px;">REQUIREMENTS SUMMARY</div>
          <p style="margin:0;color:#E2E8F0;font-size:13px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(enquiry.description)}</p>
        </div>
        <div style="margin-top:24px;">
          <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:12px 20px;background:#2563EB;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;font-size:13px;">
            Open in RAVS COMMAND
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;border-top:1px solid #1E293B;font-size:11px;color:#64748B;">
        RAVS TECH — Engineering Intelligence. Building Tomorrow. Coimbatore, Tamil Nadu, India.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendCompanyEmailAlert(params: {
  recipientEmail: string;
  enquiry: EnquiryRecord;
  siteUrl: string;
  mode?: OperationalMode;
  fetcher?: typeof fetch;
}): Promise<EmailDeliveryResult> {
  const mode = params.mode ?? getOperationalMode();
  const subject = buildEnquiryEmailSubject(params.enquiry.referenceId);
  const html = buildEnquiryEmailHtml(params.enquiry, params.siteUrl);

  if (mode === "local") {
    return {
      ok: true,
      simulated: true,
      provider: "local_test",
      httpStatus: 200,
      providerMessageId: `local_email_${params.enquiry.referenceId}_${Date.now()}`,
      summary: `LOCAL TEST SIMULATION ONLY (not delivered to live inbox ${params.recipientEmail}). Subject: ${subject}`,
    };
  }

  const activeProvider = getActiveEmailProviderName();

  // Option A: Direct Gmail SMTP with Google App Password (TLS 465)
  if (activeProvider === "gmail_smtp") {
    const smtpUser = sanitizeHeader(process.env.GMAIL_SMTP_USER!);
    // Strip spaces users commonly copy from Google's 16-char App Password display
    const smtpPass = process.env.GMAIL_SMTP_APP_PASSWORD!.replace(/\s+/g, "");
    const fromHeader = sanitizeHeader(
      process.env.EMAIL_FROM || `RAVS TECH <${smtpUser}>`
    );

    try {
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: fromHeader,
        to: sanitizeHeader(params.recipientEmail),
        replyTo: sanitizeHeader(params.enquiry.clientEmail),
        subject,
        html,
      });

      return {
        ok: true,
        simulated: false,
        provider: "gmail_smtp",
        httpStatus: 250,
        providerMessageId: info.messageId || null,
        summary: `Submitted via Gmail SMTP (messageId: ${info.messageId || "accepted"}).`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gmail SMTP error";
      return {
        ok: false,
        simulated: false,
        provider: "gmail_smtp",
        httpStatus: null,
        providerMessageId: null,
        summary: `Gmail SMTP delivery failed: ${msg}`,
        error: msg,
      };
    }
  }

  // Option B: Resend Transactional Email API
  if (activeProvider === "resend") {
    try {
      const fetchImpl = params.fetcher ?? fetch;
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.EMAIL_PROVIDER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: sanitizeHeader(process.env.EMAIL_FROM!),
          to: [sanitizeHeader(params.recipientEmail)],
          reply_to: sanitizeHeader(params.enquiry.clientEmail),
          subject,
          html,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };

      if (!response.ok) {
        return {
          ok: false,
          simulated: false,
          provider: "resend",
          httpStatus: response.status,
          providerMessageId: null,
          summary: `Email provider rejected request (${response.status}): ${data.message || "Unknown error"}`,
          error: data.message || `HTTP ${response.status}`,
        };
      }

      return {
        ok: true,
        simulated: false,
        provider: "resend",
        httpStatus: response.status,
        providerMessageId: data.id || null,
        summary: `Submitted to transactional email provider (id: ${data.id || "pending"}).`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      return {
        ok: false,
        simulated: false,
        provider: "resend",
        httpStatus: null,
        providerMessageId: null,
        summary: `Transient network failure sending email: ${msg}`,
        error: msg,
      };
    }
  }

  return {
    ok: false,
    simulated: false,
    provider: "gmail_smtp",
    httpStatus: null,
    providerMessageId: null,
    summary: "Email delivery provider credentials are not configured.",
    error:
      "Configure GMAIL_SMTP_USER + GMAIL_SMTP_APP_PASSWORD (Gmail SMTP) or EMAIL_PROVIDER_API_KEY + EMAIL_FROM (Resend).",
  };
}
