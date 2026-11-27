import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  isSupabaseServiceConfigured,
  mutateDatabase,
  readDatabase,
} from "@/lib/database/store";
import {
  getAdminEnquiryDetailInSupabase,
  updateAdminEnquiryInSupabase,
} from "@/lib/database/supabase-repo";
import { adminEnquiryUpdateSchema } from "@/lib/security";
import type { EnquiryStage, PriorityLevel } from "@/types";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive({
    permission: "manageEnquiries",
  });
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (isSupabaseServiceConfigured()) {
    const viewerRole = executive.role === "CEO" ? "CEO" : "CTO";
    const detail = await getAdminEnquiryDetailInSupabase(id, viewerRole);
    if (!detail) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json(detail);
  }

  const db = readDatabase();
  const enquiry = db.enquiries.find((e) => e.id === id || e.referenceId === id);
  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  // Mark conversation as read for the viewing executive
  mutateDatabase((state) => {
    const conv = state.conversations.find((c) => c.enquiryId === enquiry.id);
    if (conv) {
      if (executive.role === "CEO") conv.unreadByCeo = 0;
      else conv.unreadByCto = 0;
    }
  });

  const fresh = readDatabase();
  const conversation = fresh.conversations.find((c) => c.enquiryId === enquiry.id) || null;
  const messages = fresh.messages
    .filter((m) => m.enquiryId === enquiry.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const internalNotes = fresh.internalNotes
    .filter((n) => n.enquiryId === enquiry.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const notificationJobs = fresh.notificationJobs.filter(
    (j) => j.enquiryId === enquiry.id
  );
  const quotations = fresh.quotations.filter((q) => q.enquiryId === enquiry.id);
  const auditLogs = fresh.auditLogs.filter((l) => l.entityId === enquiry.id);

  return NextResponse.json({
    enquiry,
    conversation,
    messages,
    internalNotes,
    notificationJobs,
    quotations,
    auditLogs,
  });
}

export async function PATCH(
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

  const parsed = adminEnquiryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update fields.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updated = isSupabaseServiceConfigured()
    ? await updateAdminEnquiryInSupabase(
        id,
        {
          stage: parsed.data.stage as EnquiryStage | undefined,
          priority: parsed.data.priority as PriorityLevel | undefined,
          assignedExecutiveId: parsed.data.assignedExecutiveId,
          assignedExecutiveName: parsed.data.assignedExecutiveName,
          followUpDate: parsed.data.followUpDate,
          internalNote: parsed.data.internalNote,
        },
        executive
      )
    : mutateDatabase((state) => {
    const enquiry = state.enquiries.find((e) => e.id === id || e.referenceId === id);
    if (!enquiry) return null;

    const changes: string[] = [];
    if (parsed.data.stage && parsed.data.stage !== enquiry.stage) {
      changes.push(`stage ${enquiry.stage} -> ${parsed.data.stage}`);
      enquiry.stage = parsed.data.stage as EnquiryStage;
    }
    if (parsed.data.priority && parsed.data.priority !== enquiry.priority) {
      changes.push(`priority -> ${parsed.data.priority}`);
      enquiry.priority = parsed.data.priority as PriorityLevel;
    }
    if (parsed.data.assignedExecutiveId !== undefined) {
      enquiry.assignedExecutiveId = parsed.data.assignedExecutiveId;
      enquiry.assignedExecutiveName = parsed.data.assignedExecutiveName ?? null;
      changes.push(`assignee -> ${enquiry.assignedExecutiveName || "Unassigned"}`);
    }
    if (parsed.data.followUpDate !== undefined) {
      enquiry.followUpDate = parsed.data.followUpDate;
      changes.push(`follow-up -> ${parsed.data.followUpDate || "cleared"}`);
    }
    if (parsed.data.internalNote) {
      state.internalNotes.unshift({
        id: generateId(),
        enquiryId: enquiry.id,
        authorId: executive.id,
        authorName: executive.name,
        authorRole: executive.role,
        content: parsed.data.internalNote,
        createdAt: new Date().toISOString(),
      });
      changes.push("added internal note");
    }

    enquiry.updatedAt = new Date().toISOString();

    if (changes.length > 0) {
      appendAuditLog(state, {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "enquiry.updated",
        entityType: "enquiry",
        entityId: enquiry.id,
        summary: `${executive.role} (${executive.name}) updated ${enquiry.referenceId}: ${changes.join(", ")}.`,
      });
    }

    return enquiry;
  });

  if (!updated) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ enquiry: updated });
}
