import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import { listAdminUsers } from "@/lib/auth/users";
import {
  appendAuditLog,
  mutateDatabase,
  readDatabase,
} from "@/lib/database/store";

const updateProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  designation: z.string().trim().min(2).max(160).optional(),
  roleCode: z.string().trim().min(2).max(12).optional(),
  department: z.string().trim().min(2).max(160).optional(),
  biography: z.string().trim().max(2000).optional(),
  responsibilities: z.array(z.string().trim().min(1).max(200)).optional(),
  technicalSkills: z.array(z.string().trim().min(1).max(100)).optional(),
  linkedinUrl: z.string().trim().max(300).optional(),
  profilePhotoUrl: z.string().trim().max(500).optional(),
  displayOrder: z.number().int().min(1).max(100).optional(),
  showOnPublicLeadership: z.boolean().optional(),
  showInSolarSystem: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const { errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageCoFounders",
  });
  if (errorResponse) return errorResponse;

  const db = readDatabase();
  const users = listAdminUsers();

  return NextResponse.json({
    executives: db.companySettings.executives,
    users,
  });
}

export async function PATCH(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageCoFounders",
  });
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile update." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updated = mutateDatabase((state) => {
    const profile = state.companySettings.executives.find((e) => e.id === data.id);
    if (!profile) return null;

    if (data.name !== undefined) profile.name = data.name.toUpperCase();
    if (data.designation !== undefined) profile.designation = data.designation;
    if (data.roleCode !== undefined) profile.roleCode = data.roleCode.toUpperCase();
    if (data.department !== undefined) profile.department = data.department;
    if (data.biography !== undefined) profile.biography = data.biography;
    if (data.responsibilities !== undefined) profile.responsibilities = data.responsibilities;
    if (data.technicalSkills !== undefined) profile.technicalSkills = data.technicalSkills;
    if (data.linkedinUrl !== undefined) profile.linkedinUrl = data.linkedinUrl;
    if (data.profilePhotoUrl !== undefined) profile.profilePhotoUrl = data.profilePhotoUrl;
    if (data.displayOrder !== undefined) profile.displayOrder = data.displayOrder;
    if (data.showOnPublicLeadership !== undefined) {
      profile.showOnPublicLeadership = data.showOnPublicLeadership;
    }
    if (data.showInSolarSystem !== undefined) {
      profile.showInSolarSystem = data.showInSolarSystem;
    }
    if (data.isActive !== undefined) profile.isActive = data.isActive;

    state.companySettings.updatedAt = new Date().toISOString();

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.systemRole || executive.role,
      action: "leadership.profile_updated",
      entityType: "executive_profile",
      entityId: profile.id,
      summary: `Updated leadership profile '${profile.name}' (public: ${profile.showOnPublicLeadership !== false}, solar: ${profile.showInSolarSystem !== false}).`,
      result: "SUCCESS",
    });

    return profile;
  });

  if (!updated) {
    return NextResponse.json({ error: "Co-founder profile not found." }, { status: 404 });
  }

  return NextResponse.json({ executiveProfile: updated });
}
