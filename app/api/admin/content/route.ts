import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  getDatabase,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import { updateContentInSupabase } from "@/lib/database/supabase-repo";
import type { PublishStatus } from "@/types";

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  return NextResponse.json({
    publicProjects: db.publicProjects,
    services: db.services,
    companySettings: db.companySettings,
  });
}

export async function PATCH(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  let body: {
    target?: "project" | "service" | "announcement";
    slug?: string;
    id?: string;
    status?: string;
    publishStatus?: PublishStatus;
    title?: string;
    bodyText?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const updated = isSupabaseServiceConfigured()
    ? await updateContentInSupabase(body, executive)
    : mutateDatabase((state) => {
    if (body.target === "project" && body.slug) {
      const proj = state.publicProjects.find((p) => p.slug === body.slug);
      if (!proj) return null;
      if (body.publishStatus) proj.publishStatus = body.publishStatus;
      if (body.status) proj.status = body.status as typeof proj.status;
      appendAuditLog(state, {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "cms.project_updated",
        entityType: "public_project",
        entityId: proj.slug,
        summary: `Updated public project "${proj.name}" (status: ${proj.status}, visibility: ${proj.publishStatus}).`,
      });
      return proj;
    }

    if (body.target === "service" && body.slug) {
      const svc = state.services.find((s) => s.slug === body.slug);
      if (!svc) return null;
      if (body.publishStatus) svc.status = body.publishStatus;
      appendAuditLog(state, {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "cms.service_updated",
        entityType: "service",
        entityId: svc.slug,
        summary: `Updated service "${svc.title}" visibility to ${svc.status}.`,
      });
      return svc;
    }

    if (body.target === "announcement") {
      if (body.id) {
        const existing = state.companySettings.announcements.find(
          (a) => a.id === body.id
        );
        if (!existing) return null;
        if (body.publishStatus) existing.status = body.publishStatus;
        return existing;
      }
      if (body.title && body.bodyText) {
        const ann = {
          id: generateId(),
          title: body.title.trim(),
          body: body.bodyText.trim(),
          status: (body.publishStatus || "draft") as PublishStatus,
          createdAt: new Date().toISOString(),
        };
        state.companySettings.announcements.unshift(ann);
        appendAuditLog(state, {
          actorId: executive.id,
          actorName: executive.name,
          actorRole: executive.role,
          action: "cms.announcement_created",
          entityType: "announcement",
          entityId: ann.id,
          summary: `Created announcement "${ann.title}" (${ann.status}).`,
        });
        return ann;
      }
    }

    return null;
  });

  if (!updated) {
    return NextResponse.json({ error: "Content target not found." }, { status: 404 });
  }

  return NextResponse.json({ updated });
}
