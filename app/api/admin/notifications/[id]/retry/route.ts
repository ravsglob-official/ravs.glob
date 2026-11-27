import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { appendAuditLog, mutateDatabase } from "@/lib/database/store";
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

  mutateDatabase((state) => {
    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "notification.retried",
      entityType: "notification_job",
      entityId: updated.id,
      summary: `${executive.role} retried ${updated.channel} for ${updated.referenceId} -> ${updated.state}.`,
    });
  });

  return NextResponse.json({ job: updated });
}
