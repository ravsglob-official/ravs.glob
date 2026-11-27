import { NextRequest, NextResponse } from "next/server";
import { applyVerifiedWebhookStatusAsync } from "@/lib/notifications/orchestrator";
import { verifyMetaWebhookSignature } from "@/lib/security";
import type { NotificationState } from "@/types";

/**
 * Meta WhatsApp Business Cloud API Webhook Verification (GET)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

  if (mode === "subscribe" && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

/**
 * Meta WhatsApp Business Cloud API Status Webhook (POST)
 * Strictly verifies X-Hub-Signature-256 before mutating notification state.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyMetaWebhookSignature(rawBody, signature, process.env.WHATSAPP_APP_SECRET)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: {
    entry?: Array<{
      changes?: Array<{
        value?: {
          statuses?: Array<{
            id?: string;
            status?: string;
            errors?: Array<{ title?: string; message?: string }>;
          }>;
        };
      }>;
    }>;
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  const allowedStates = new Set<NotificationState>([
    "sent",
    "delivered",
    "read",
    "failed",
  ]);
  let updated = 0;

  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      for (const statusEvent of change.value?.statuses || []) {
        const wamid = statusEvent.id;
        const nextState = statusEvent.status as NotificationState | undefined;
        if (wamid && nextState && allowedStates.has(nextState)) {
          const detail = statusEvent.errors?.[0]?.message || statusEvent.errors?.[0]?.title;
          const job = await applyVerifiedWebhookStatusAsync(wamid, nextState, detail);
          if (job) updated += 1;
        }
      }
    }
  }

  return NextResponse.json({ received: true, updated });
}
