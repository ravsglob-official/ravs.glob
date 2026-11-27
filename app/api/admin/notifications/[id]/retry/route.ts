import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import { appendAuditLogInSupabase } from "@/lib/database/supabase-repo";
import { executeNotificationJob } from "@/lib/notifications/orchestrator";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const updated = await executeNotificationJob(id);
  if (!updated) {
    return NextResponse.json({ error: "Notification job not found." }, { status: 404 });
  }

  const auditEntry = {
    actorId: executive.id,
    actorName: executive.name,
    actorRole: executive.role,
    action: "notification.retried",
    entityType: "notification_job",
    entityId: updated.id,
    summary: `${executive.role} retried ${updated.channel} for ${updated.referenceId} -> ${updated.state}.`,
  };

  if (isSupabaseServiceConfigured()) {
    await appendAuditLogInSupabase(auditEntry);
  } else {
    mutateDatabase((state) => {
      appendAuditLog(state, auditEntry);
    });
  }

  return NextResponse.json({ job: updated });
}
