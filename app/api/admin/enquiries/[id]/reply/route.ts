import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import { replyToEnquiryInSupabase } from "@/lib/database/supabase-repo";
import { adminReplySchema } from "@/lib/security";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive({
    permission: "manageEnquiries",
  });
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = adminReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Reply body is required." },
      { status: 400 }
    );
  }

  const result = isSupabaseServiceConfigured()
    ? await replyToEnquiryInSupabase(
        id,
        parsed.data.body,
        parsed.data.conversationStatus,
        executive
      )
    : mutateDatabase((state) => {
    const enquiry = state.enquiries.find((e) => e.id === id || e.referenceId === id);
    if (!enquiry) return null;

    const conversation = state.conversations.find((c) => c.enquiryId === enquiry.id);
    if (!conversation) return null;

    const now = new Date().toISOString();
    const message = {
      id: generateId(),
      conversationId: conversation.id,
      enquiryId: enquiry.id,
      senderType: "executive" as const,
      senderId: executive.id,
      senderName: executive.name,
      senderRole: executive.role,
      body: parsed.data.body,
      createdAt: now,
    };

    state.messages.push(message);
    conversation.status = parsed.data.conversationStatus || "Awaiting Client";
    conversation.lastRespondedBy = `${executive.name} (${executive.role})`;
    conversation.lastMessageAt = now;

    // Notify the OTHER executive in the shared dashboard so both stay synchronized
    if (executive.role === "CEO") {
      conversation.unreadByCeo = 0;
      conversation.unreadByCto += 1;
    } else {
      conversation.unreadByCto = 0;
      conversation.unreadByCeo += 1;
    }

    if (enquiry.stage === "New" || enquiry.stage === "Reviewed") {
      enquiry.stage = "Contacted";
    }
    enquiry.updatedAt = now;

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "enquiry.replied",
      entityType: "enquiry",
      entityId: enquiry.id,
      summary: `${executive.role} replied to ${enquiry.referenceId}.`,
    });

    return { message, conversation };
  });

  if (!result) {
    return NextResponse.json({ error: "Enquiry conversation not found." }, { status: 404 });
  }

  return NextResponse.json(result, { status: 201 });
}
