import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import {
  deleteOrDeactivateAdminUser,
  findAdminUserById,
  toPublicAdminUser,
  updateAdminUser,
} from "@/lib/auth/users";

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/)
    .optional(),
  email: z.string().trim().email().max(160).optional(),
  phone: z.string().trim().max(30).optional(),
  executiveDesignation: z.string().trim().min(2).max(160).optional(),
  department: z.string().trim().min(2).max(160).optional(),
  role: z.enum(["SUPER_ADMIN", "CO_FOUNDER", "VIEWER"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
  permissions: z
    .object({
      viewDashboard: z.boolean().optional(),
      manageEnquiries: z.boolean().optional(),
      manageProjects: z.boolean().optional(),
      manageCoFounders: z.boolean().optional(),
      manageUsers: z.boolean().optional(),
      viewNotifications: z.boolean().optional(),
      viewActivityLogs: z.boolean().optional(),
      manageSettings: z.boolean().optional(),
    })
    .optional(),
  biography: z.string().trim().max(2000).optional(),
  responsibilities: z.array(z.string().trim().min(1).max(200)).optional(),
  technicalSkills: z.array(z.string().trim().min(1).max(100)).optional(),
  linkedinUrl: z.string().trim().max(300).optional(),
  profilePhotoUrl: z.string().trim().max(500).optional(),
  displayOrder: z.number().int().min(1).max(100).optional(),
  showOnPublicLeadership: z.boolean().optional(),
  showInSolarSystem: z.boolean().optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageUsers",
  });
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const user = findAdminUserById(id);
  if (!user) {
    return NextResponse.json({ error: "User account not found." }, { status: 404 });
  }
  return NextResponse.json({ user: toPublicAdminUser(user) });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageUsers",
  });
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid update fields.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = updateAdminUser(id, parsed.data, executive);
  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode || 400 }
    );
  }

  return NextResponse.json({ user: result.user });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageUsers",
  });
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  let body: {
    permanent?: boolean;
    hidePublicProfile?: boolean;
    confirmName?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    // Allow empty body for safe soft deactivation
  }

  const result = deleteOrDeactivateAdminUser(id, executive, {
    permanent: Boolean(body.permanent),
    hidePublicProfile: Boolean(body.hidePublicProfile),
    confirmName: body.confirmName,
  });

  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode || 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    user: result.user,
    deletedPermanently: Boolean(result.deletedPermanently),
  });
}
