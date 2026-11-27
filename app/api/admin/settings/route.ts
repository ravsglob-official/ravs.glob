import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  getDatabase,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import { updateSettingsInSupabase } from "@/lib/database/supabase-repo";
import type { CompanySettingsRecord } from "@/types";

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  return NextResponse.json({ settings: db.companySettings });
}

export async function PATCH(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  let body: Partial<CompanySettingsRecord>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const updated = isSupabaseServiceConfigured()
    ? await updateSettingsInSupabase(body, executive)
    : mutateDatabase((state) => {
    const settings = state.companySettings;
    if (typeof body.description === "string" && body.description.trim().length >= 20) {
      settings.description = body.description.trim();
    }
    if (typeof body.primaryTagline === "string" && body.primaryTagline.trim()) {
      settings.primaryTagline = body.primaryTagline.trim();
    }
    if (typeof body.secondaryTagline === "string" && body.secondaryTagline.trim()) {
      settings.secondaryTagline = body.secondaryTagline.trim();
    }
    if (Array.isArray(body.executives) && body.executives.length === 5) {
      settings.executives = body.executives;
    }
    settings.updatedAt = new Date().toISOString();

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "settings.updated",
      entityType: "company_settings",
      entityId: "primary",
      summary: `${executive.role} updated RAVS TECH company & leadership configuration.`,
    });

    return settings;
  });

  return NextResponse.json({ settings: updated });
}
