import { NextRequest, NextResponse } from "next/server";
import { applyVerifiedWebhookStatusAsync } from "@/lib/notifications/orchestrator";
import { verifyHmacSignature } from "@/lib/security";
import type { NotificationState } from "@/types";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-ravs-signature") ||
    request.headers.get("x-webhook-signature");

  if (!verifyHmacSignature(rawBody, signature, process.env.EMAIL_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: {
    type?: string;
    data?: { email_id?: string; id?: string; reason?: string };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  const eventMap: Record<string, NotificationState> = {
    "email.sent": "sent",
    "email.delivered": "delivered",
    "email.opened": "read",
    "email.bounced": "failed",
    "email.delivery_delayed": "failed",
  };

  const providerMessageId = payload.data?.email_id || payload.data?.id;
  const nextState = payload.type ? eventMap[payload.type] : undefined;

  if (providerMessageId && nextState) {
    await applyVerifiedWebhookStatusAsync(
      providerMessageId,
      nextState,
      payload.data?.reason
    );
  }

  return NextResponse.json({ received: true });
}
