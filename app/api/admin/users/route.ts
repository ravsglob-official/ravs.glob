import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import {
  createAdminUser,
  ensureBootstrapSuperAdmin,
  listAdminUsers,
} from "@/lib/auth/users";
import { readDatabase } from "@/lib/database/store";

const permissionsSchema = z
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
  .optional();

const createUserSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username can only contain letters, numbers, dots, underscores, and hyphens"),
  email: z.string().trim().email("Valid email address is required").max(160),
  phone: z.string().trim().max(30).optional().default(""),
  executiveDesignation: z.string().trim().min(2, "Executive designation is required").max(160),
  department: z.string().trim().min(2, "Department is required").max(160),
  role: z.enum(["SUPER_ADMIN", "CO_FOUNDER", "VIEWER"]).default("CO_FOUNDER"),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional().default("ACTIVE"),
  biography: z.string().trim().max(2000).optional(),
  responsibilities: z.array(z.string().trim().min(1).max(200)).optional(),
  technicalSkills: z.array(z.string().trim().min(1).max(100)).optional(),
  linkedinUrl: z.string().trim().max(300).optional(),
  profilePhotoUrl: z.string().trim().max(500).optional(),
  displayOrder: z.number().int().min(1).max(100).optional(),
  showOnPublicLeadership: z.boolean().optional(),
  showInSolarSystem: z.boolean().optional(),
  permissions: permissionsSchema,
  executiveProfileId: z.string().nullable().optional(),
  useGeneratedTempPassword: z.boolean().optional().default(false),
});

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageUsers",
  });
  if (errorResponse) return errorResponse;

  const bootstrapStatus = ensureBootstrapSuperAdmin();
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const role = (searchParams.get("role") || "").trim();
  const status = (searchParams.get("status") || "").trim();

  const allUsers = listAdminUsers();
  const filtered = allUsers.filter((u) => {
    const matchQ =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.executiveDesignation.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q);
    const matchRole = !role || role === "ALL" || u.role === role;
    const matchStatus = !status || status === "ALL" || u.status === status;
    return matchQ && matchRole && matchStatus;
  });

  const db = readDatabase();
  return NextResponse.json({
    users: filtered,
    executives: db.companySettings.executives,
    bootstrapStatus,
  });
}

export async function POST(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageUsers",
  });
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid user details.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = createAdminUser(parsed.data, executive);
  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode || 400 }
    );
  }

  return NextResponse.json(
    {
      user: result.user,
      executiveProfile: result.executiveProfile,
      generatedTempPassword: result.generatedTempPassword,
      message: result.generatedTempPassword
        ? `Account '${result.user?.username}' created with a unique one-time temporary password. Password change is required on first login.`
        : `Account '${result.user?.username}' created with the server-configured temporary password. Password change is required on first login.`,
    },
    { status: 201 }
  );
}
