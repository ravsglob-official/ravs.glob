import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import { updateProjectInSupabase } from "@/lib/database/supabase-repo";
import type { InternalProjectRecord } from "@/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  let body: Partial<InternalProjectRecord>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const updated = isSupabaseServiceConfigured()
    ? await updateProjectInSupabase(id, body, executive)
    : mutateDatabase((state) => {
    const project = state.projects.find((p) => p.id === id || p.projectCode === id);
    if (!project) return null;

    if (body.status) project.status = body.status;
    if (body.paymentStatus) project.paymentStatus = body.paymentStatus;
    if (typeof body.actualExpensesInr === "number")
      project.actualExpensesInr = Math.max(0, body.actualExpensesInr);
    if (Array.isArray(body.milestones)) project.milestones = body.milestones;
    if (Array.isArray(body.procurementItems))
      project.procurementItems = body.procurementItems;
    if (Array.isArray(body.testingChecklist))
      project.testingChecklist = body.testingChecklist;
    if (typeof body.deliveryReadiness === "boolean")
      project.deliveryReadiness = body.deliveryReadiness;
    if (Array.isArray(body.risks)) project.risks = body.risks;
    if (typeof body.notes === "string") project.notes = body.notes;
    project.updatedAt = new Date().toISOString();

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "project.updated",
      entityType: "project",
      entityId: project.id,
      summary: `${executive.role} updated project ${project.projectCode} (${project.status}).`,
    });

    return project;
  });

  if (!updated) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ project: updated });
}
