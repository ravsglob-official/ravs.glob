import { getOperationalMode, sanitizeHeader } from "@/lib/security";
import type { EnquiryRecord, OperationalMode } from "@/types";

export interface WhatsAppDeliveryResult {
  ok: boolean;
  simulated: boolean;
  provider: "meta_whatsapp_cloud" | "local_test";
  httpStatus: number | null;
  providerMessageId: string | null;
  summary: string;
  error?: string;
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TEMPLATE_NAME
  );
}

export function getCeoWhatsAppNumber(): string {
  return process.env.CEO_WHATSAPP_NUMBER || "+919003630276";
}

export function getCtoWhatsAppNumber(): string {
  return process.env.CTO_WHATSAPP_NUMBER || "+916385405671";
}

export function buildWhatsAppEnquiryMessage(
  enquiry: EnquiryRecord,
  siteUrl: string
): string {
  const safeSummary = sanitizeHeader(enquiry.description).slice(0, 180);
  return [
    "RAVS TECH — NEW CLIENT ENQUIRY",
    `Enquiry ID: ${enquiry.referenceId}`,
    `Client: ${sanitizeHeader(enquiry.clientName)}`,
    `Project: ${sanitizeHeader(enquiry.projectTitle)}`,
    `Category: ${enquiry.category}`,
    `Budget: ${sanitizeHeader(enquiry.estimatedBudgetInr || "To be discussed")}`,
    `Deadline: ${sanitizeHeader(enquiry.expectedDeadline || "Flexible")}`,
    `Message: ${safeSummary}`,
    `Open RAVS Command: ${siteUrl.replace(/\/$/, "")}/admin/enquiries/${enquiry.id}`,
  ].join("\n");
}

/**
 * Official Meta WhatsApp Business Cloud API Adapter.
 * - Never uses unofficial WhatsApp Web scraping or browser redirects.
 * - In `local` mode or when credentials are absent, explicitly runs `local_test` adapter
 *   and clearly marks delivery as SIMULATED (never falsely claims live WhatsApp delivery).
 */
export async function sendWhatsAppEnquiryAlert(params: {
  recipientPhone: string;
  recipientLabel: string;
  enquiry: EnquiryRecord;
  siteUrl: string;
  mode?: OperationalMode;
  fetcher?: typeof fetch;
}): Promise<WhatsAppDeliveryResult> {
  const mode = params.mode ?? getOperationalMode();
  const messagePreview = buildWhatsAppEnquiryMessage(params.enquiry, params.siteUrl);

  // Never send real external WhatsApp messages in local development mode
  if (mode === "local") {
    return {
      ok: true,
      simulated: true,
      provider: "local_test",
      httpStatus: 200,
      providerMessageId: `local_wa_${params.enquiry.referenceId}_${Date.now()}`,
      summary: `LOCAL TEST SIMULATION ONLY (not delivered to live WhatsApp) for ${params.recipientLabel}. Preview length: ${messagePreview.length} chars.`,
    };
  }

  if (!isWhatsAppConfigured()) {
    return {
      ok: false,
      simulated: false,
      provider: "meta_whatsapp_cloud",
      httpStatus: null,
      providerMessageId: null,
      summary: "Meta WhatsApp Business Cloud API credentials are not configured.",
      error:
        "Missing WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, or WHATSAPP_TEMPLATE_NAME.",
    };
  }

  const version = process.env.META_GRAPH_API_VERSION || "v22.0";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME!;
  const toDigits = params.recipientPhone.replace(/[^\d]/g, "");
  const endpoint = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  const isHelloWorldTemplate = templateName.trim().toLowerCase() === "hello_world";
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: toDigits,
    type: "template",
    template: isHelloWorldTemplate
      ? {
          name: "hello_world",
          language: { code: "en_US" },
        }
      : {
          name: templateName,
          language: { code: "en" },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: params.enquiry.referenceId },
                { type: "text", text: sanitizeHeader(params.enquiry.clientName) },
                { type: "text", text: sanitizeHeader(params.enquiry.projectTitle) },
                { type: "text", text: params.enquiry.category },
                {
                  type: "text",
                  text: sanitizeHeader(params.enquiry.estimatedBudgetInr || "TBD"),
                },
                {
                  type: "text",
                  text: sanitizeHeader(params.enquiry.expectedDeadline || "Flexible"),
                },
                {
                  type: "text",
                  text: sanitizeHeader(params.enquiry.description).slice(0, 160),
                },
              ],
            },
          ],
        },
  };

  try {
    const fetchImpl = params.fetcher ?? fetch;
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string; code?: number };
    };

    if (!response.ok) {
      return {
        ok: false,
        simulated: false,
        provider: "meta_whatsapp_cloud",
        httpStatus: response.status,
        providerMessageId: null,
        summary: `Meta API rejected request (${response.status}): ${data.error?.message || "Unknown error"}`,
        error: data.error?.message || `HTTP ${response.status}`,
      };
    }

    const msgId = data.messages?.[0]?.id || null;
    return {
      ok: true,
      simulated: false,
      provider: "meta_whatsapp_cloud",
      httpStatus: response.status,
      providerMessageId: msgId,
      summary: `Accepted by Meta WhatsApp Business Cloud API (wamid: ${msgId || "pending"}). Awaiting webhook delivery confirmation.`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    return {
      ok: false,
      simulated: false,
      provider: "meta_whatsapp_cloud",
      httpStatus: null,
      providerMessageId: null,
      summary: `Transient network failure calling Meta Graph API: ${message}`,
      error: message,
    };
  }
}
