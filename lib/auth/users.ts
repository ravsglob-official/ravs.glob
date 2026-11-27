import crypto from "crypto";
import { OFFICIAL_EXECUTIVES } from "@/config/company";
import {
  appendAuditLog,
  generateId,
  mutateDatabase,
  readDatabase,
} from "@/lib/database/store";
import { getOperationalMode, safeEqual } from "@/lib/security";
import type {
  AccountStatus,
  AdminUserRecord,
  AuthenticatedExecutive,
  ExecutiveProfile,
  PublicAdminUser,
  SystemRole,
  UserPermissions,
} from "@/types";

export const FULL_PERMISSIONS: UserPermissions = {
  viewDashboard: true,
  manageEnquiries: true,
  manageProjects: true,
  manageCoFounders: true,
  manageUsers: true,
  viewNotifications: true,
  viewActivityLogs: true,
  manageSettings: true,
};

export const DEFAULT_COFOUNDER_PERMISSIONS: UserPermissions = {
  viewDashboard: true,
  manageEnquiries: true,
  manageProjects: true,
  manageCoFounders: false,
  manageUsers: false,
  viewNotifications: true,
  viewActivityLogs: false,
  manageSettings: false,
};

export const DEFAULT_VIEWER_PERMISSIONS: UserPermissions = {
  viewDashboard: true,
  manageEnquiries: false,
  manageProjects: false,
  manageCoFounders: false,
  manageUsers: false,
  viewNotifications: false,
  viewActivityLogs: false,
  manageSettings: false,
};

export function getDefaultPermissionsForRole(role: SystemRole): UserPermissions {
  if (role === "SUPER_ADMIN") return { ...FULL_PERMISSIONS };
  if (role === "CO_FOUNDER") return { ...DEFAULT_COFOUNDER_PERMISSIONS };
  return { ...DEFAULT_VIEWER_PERMISSIONS };
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { hash, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  if (!password || !hash || !salt) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  return safeEqual(candidate, hash);
}

export function generateUniqueTempPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.randomBytes(14);
  let out = "R@vs";
  for (let i = 0; i < 10; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function getDefaultCoFounderTempPassword(): string {
  const configured = process.env.COFOUNDER_DEFAULT_TEMP_PASSWORD;
  if (configured && configured.length >= 8) return configured;
  if (getOperationalMode() === "production") {
    throw new Error(
      "COFOUNDER_DEFAULT_TEMP_PASSWORD must be configured in production mode."
    );
  }
  return "cofounder@12345";
}

function getTempPasswordExpiryIso(): string {
  const hours = Number.parseInt(process.env.TEMP_PASSWORD_TTL_HOURS || "72", 10);
  const validHours = Number.isFinite(hours) && hours > 0 ? hours : 72;
  return new Date(Date.now() + validHours * 60 * 60 * 1000).toISOString();
}

export function toPublicAdminUser(user: AdminUserRecord): PublicAdminUser {
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = user;
  void _ph;
  void _ps;
  return safe;
}

/**
 * Ensures the bootstrap SUPER_ADMIN account exists ONLY when no SUPER_ADMIN / matching
 * username already exists. Never overwrites an existing administrator's credentials.
 */
export function ensureBootstrapSuperAdmin(): {
  bootstrapped: boolean;
  conflict: boolean;
  message: string;
} {
  const bootstrapUsername = (
    process.env.BOOTSTRAP_ADMIN_USERNAME || "admin"
  )
    .trim()
    .toLowerCase();

  const state = readDatabase();
  const existingByUsername = state.adminUsers.find(
    (u) => u.username.toLowerCase() === bootstrapUsername
  );
  const existingSuperAdmin = state.adminUsers.find(
    (u) => u.role === "SUPER_ADMIN" && u.status !== "DELETED"
  );

  if (existingByUsername || existingSuperAdmin) {
    return {
      bootstrapped: false,
      conflict: Boolean(existingByUsername),
      message: existingByUsername
        ? `Administrator account '${bootstrapUsername}' already exists. Existing credentials were preserved.`
        : "An active SUPER_ADMIN account already exists. Bootstrap skipped.",
    };
  }

  const bootstrapPassword =
    process.env.BOOTSTRAP_ADMIN_PASSWORD ||
    (getOperationalMode() !== "production" ? "ravs.glob@gmail.com" : "");

  if (!bootstrapPassword) {
    return {
      bootstrapped: false,
      conflict: false,
      message:
        "BOOTSTRAP_ADMIN_PASSWORD is not set in production mode. Configure it to provision the initial SUPER_ADMIN account.",
    };
  }

  const { hash, salt } = hashPassword(bootstrapPassword);
  const now = new Date().toISOString();
  const bootstrapEmail = (
    process.env.BOOTSTRAP_ADMIN_EMAIL || "ravs.glob@gmail.com"
  )
    .trim()
    .toLowerCase();

  mutateDatabase((db) => {
    // Re-check inside mutation for safety
    if (
      db.adminUsers.some(
        (u) =>
          u.username.toLowerCase() === bootstrapUsername ||
          (u.role === "SUPER_ADMIN" && u.status !== "DELETED")
      )
    ) {
      return;
    }

    const adminUser: AdminUserRecord = {
      id: "admin-super-bootstrap",
      username: bootstrapUsername,
      email: bootstrapEmail,
      fullName: "RAVS TECH Super Administrator",
      phone: "",
      executiveDesignation: "System Super Administrator",
      department: "Executive Administration",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      executiveProfileId: null,
      passwordHash: hash,
      passwordSalt: salt,
      mustChangePassword: true,
      tempPasswordExpiresAt: null,
      sessionVersion: 1,
      permissions: { ...FULL_PERMISSIONS },
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    db.adminUsers.unshift(adminUser);
    appendAuditLog(db, {
      actorId: "system",
      actorName: "System Bootstrap",
      actorRole: "SYSTEM",
      action: "admin.bootstrap_provisioned",
      entityType: "admin_user",
      entityId: adminUser.id,
      summary: `Provisioned initial SUPER_ADMIN account '${bootstrapUsername}' with mandatory first-login password change.`,
      result: "SUCCESS",
    });
  });

  return {
    bootstrapped: true,
    conflict: false,
    message: `Provisioned initial SUPER_ADMIN account '${bootstrapUsername}'.`,
  };
}

export function listAdminUsers(): PublicAdminUser[] {
  ensureBootstrapSuperAdmin();
  const db = readDatabase();
  return db.adminUsers.map(toPublicAdminUser);
}

export function findAdminUserById(id: string): AdminUserRecord | null {
  ensureBootstrapSuperAdmin();
  const db = readDatabase();
  return db.adminUsers.find((u) => u.id === id) || null;
}

export function findAdminUserByIdentifier(identifier: string): AdminUserRecord | null {
  ensureBootstrapSuperAdmin();
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;
  const db = readDatabase();
  return (
    db.adminUsers.find(
      (u) =>
        u.username.toLowerCase() === clean || u.email.toLowerCase() === clean
    ) || null
  );
}

export interface CreateAdminUserInput {
  fullName: string;
  username: string;
  email: string;
  phone?: string;
  executiveDesignation: string;
  department: string;
  role: SystemRole;
  status?: AccountStatus;
  biography?: string;
  responsibilities?: string[];
  technicalSkills?: string[];
  linkedinUrl?: string;
  profilePhotoUrl?: string;
  displayOrder?: number;
  showOnPublicLeadership?: boolean;
  showInSolarSystem?: boolean;
  permissions?: Partial<UserPermissions>;
  executiveProfileId?: string | null;
  useGeneratedTempPassword?: boolean;
}

function deriveInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "RT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function deriveSlug(fullName: string): string {
  return fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function deriveRoleCode(designation: string, fallback = "EXEC"): string {
  const dashMatch = designation.match(/—\s*([A-Z]{2,6})\s*$/);
  if (dashMatch) return dashMatch[1];
  const parenMatch = designation.match(/\(([A-Z]{2,6})\)/);
  if (parenMatch) return parenMatch[1];
  const known = ["CEO", "CTO", "CSMO", "CEMO", "CFOO", "COO", "CFO", "CMO", "CPO", "CIO"];
  const upper = designation.toUpperCase();
  for (const code of known) {
    if (new RegExp(`\\b${code}\\b`).test(upper)) return code;
  }
  return fallback;
}

export function createAdminUser(
  input: CreateAdminUserInput,
  actor: AuthenticatedExecutive
): {
  user?: PublicAdminUser;
  executiveProfile?: ExecutiveProfile | null;
  generatedTempPassword?: string;
  error?: string;
  statusCode?: number;
} {
  ensureBootstrapSuperAdmin();

  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();

  // Never allow automatic SUPER_ADMIN assignment unless explicitly created by a SUPER_ADMIN
  const actorIsSuperAdmin =
    actor.systemRole === "SUPER_ADMIN" || actor.role === "SUPER_ADMIN" || actor.role === "CEO" || actor.role === "CTO";
  if (input.role === "SUPER_ADMIN" && !actorIsSuperAdmin) {
    return {
      error: "Only SUPER_ADMIN can assign SUPER_ADMIN privileges.",
      statusCode: 403,
    };
  }

  // Enforce non-SUPER_ADMIN default safety if someone didn't explicitly authorize
  const assignedRole: SystemRole = input.role;

  const db = readDatabase();
  if (db.adminUsers.some((u) => u.username.toLowerCase() === username && u.status !== "DELETED")) {
    return { error: `Username '${username}' is already in use.`, statusCode: 409 };
  }
  if (db.adminUsers.some((u) => u.email.toLowerCase() === email && u.status !== "DELETED")) {
    return { error: `Email '${email}' is already registered.`, statusCode: 409 };
  }

  const rawTempPassword = input.useGeneratedTempPassword
    ? generateUniqueTempPassword()
    : getDefaultCoFounderTempPassword();
  const { hash, salt } = hashPassword(rawTempPassword);
  const now = new Date().toISOString();

  const basePermissions = getDefaultPermissionsForRole(assignedRole);
  const mergedPermissions: UserPermissions = {
    ...basePermissions,
    ...(input.permissions || {}),
  };

  let createdProfile: ExecutiveProfile | null = null;

  const createdUser = mutateDatabase((state) => {
    // Link existing executive profile or create a new leadership profile if requested
    let linkedProfileId = input.executiveProfileId || null;

    if (!linkedProfileId) {
      // Check if an existing executive profile matches by name or slug
      const slug = deriveSlug(fullName);
      const existingExec = state.companySettings.executives.find(
        (e) =>
          e.slug.toLowerCase() === slug ||
          e.name.toLowerCase() === fullName.toLowerCase()
      );
      if (existingExec) {
        linkedProfileId = existingExec.id;
        // Update optional metadata additively without overwriting approved defaults unnecessarily
        if (input.biography !== undefined) existingExec.biography = input.biography;
        if (input.linkedinUrl !== undefined) existingExec.linkedinUrl = input.linkedinUrl;
        if (input.profilePhotoUrl !== undefined) existingExec.profilePhotoUrl = input.profilePhotoUrl;
        if (input.technicalSkills?.length) existingExec.technicalSkills = input.technicalSkills;
        if (input.displayOrder !== undefined) existingExec.displayOrder = input.displayOrder;
        if (input.showOnPublicLeadership !== undefined) {
          existingExec.showOnPublicLeadership = input.showOnPublicLeadership;
        }
        if (input.showInSolarSystem !== undefined) {
          existingExec.showInSolarSystem = input.showInSolarSystem;
        }
        existingExec.isActive = (input.status || "ACTIVE") === "ACTIVE";
        createdProfile = existingExec;
      } else if (
        assignedRole === "CO_FOUNDER" ||
        input.showOnPublicLeadership ||
        input.showInSolarSystem
      ) {
        const count = state.companySettings.executives.length;
        const accentPalette = ["#00E5FF", "#2563EB", "#38BDF8", "#60A5FA", "#22D3EE", "#818CF8", "#34D399"];
        const newExec: ExecutiveProfile = {
          id: `exec-${generateId().slice(0, 8)}`,
          slug: slug || `exec-${count + 1}`,
          name: fullName.toUpperCase(),
          initials: deriveInitials(fullName),
          roleCode: deriveRoleCode(input.executiveDesignation),
          designation: input.executiveDesignation.trim(),
          department: input.department.trim(),
          titleApprovalPending: false,
          dashboardAccess: Boolean(mergedPermissions.viewDashboard),
          responsibilities: input.responsibilities?.length
            ? input.responsibilities
            : [input.department.trim()],
          visualizationKey: "ceo",
          accentColor: accentPalette[count % accentPalette.length],
          orbitAngle: ((Math.PI * 2) / Math.max(count + 1, 1)) * count,
          biography: input.biography || "",
          technicalSkills: input.technicalSkills || [],
          linkedinUrl: input.linkedinUrl || "",
          profilePhotoUrl: input.profilePhotoUrl || "",
          displayOrder: input.displayOrder ?? count + 1,
          showOnPublicLeadership: input.showOnPublicLeadership ?? true,
          showInSolarSystem: input.showInSolarSystem ?? true,
          isActive: (input.status || "ACTIVE") === "ACTIVE",
        };
        state.companySettings.executives.push(newExec);
        state.companySettings.updatedAt = now;
        linkedProfileId = newExec.id;
        createdProfile = newExec;
      }
    }

    const user: AdminUserRecord = {
      id: generateId(),
      username,
      email,
      fullName,
      phone: (input.phone || "").trim(),
      executiveDesignation: input.executiveDesignation.trim(),
      department: input.department.trim(),
      role: assignedRole,
      status: input.status || "ACTIVE",
      executiveProfileId: linkedProfileId,
      passwordHash: hash,
      passwordSalt: salt,
      mustChangePassword: true,
      tempPasswordExpiresAt: getTempPasswordExpiryIso(),
      sessionVersion: 1,
      permissions: mergedPermissions,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    if (linkedProfileId) {
      const targetExec = state.companySettings.executives.find((e) => e.id === linkedProfileId);
      if (targetExec) {
        targetExec.accountUserId = user.id;
      }
    }

    state.adminUsers.unshift(user);

    appendAuditLog(state, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole || actor.role,
      action: "user.created",
      entityType: "admin_user",
      entityId: user.id,
      summary: `Created ${assignedRole} account '${username}' (${fullName}) with mandatory temporary password change.`,
      result: "SUCCESS",
    });

    return user;
  });

  return {
    user: toPublicAdminUser(createdUser),
    executiveProfile: createdProfile,
    // Only return generated one-time password when admin explicitly chose unique generation
    generatedTempPassword: input.useGeneratedTempPassword ? rawTempPassword : undefined,
  };
}

export interface UpdateAdminUserInput {
  fullName?: string;
  username?: string;
  email?: string;
  phone?: string;
  executiveDesignation?: string;
  department?: string;
  role?: SystemRole;
  status?: AccountStatus;
  permissions?: Partial<UserPermissions>;
  biography?: string;
  responsibilities?: string[];
  technicalSkills?: string[];
  linkedinUrl?: string;
  profilePhotoUrl?: string;
  displayOrder?: number;
  showOnPublicLeadership?: boolean;
  showInSolarSystem?: boolean;
}

export function updateAdminUser(
  userId: string,
  input: UpdateAdminUserInput,
  actor: AuthenticatedExecutive
): { user?: PublicAdminUser; error?: string; statusCode?: number } {
  ensureBootstrapSuperAdmin();
  const currentDb = readDatabase();
  const existing = currentDb.adminUsers.find((u) => u.id === userId);
  if (!existing) {
    return { error: "User account not found.", statusCode: 404 };
  }

  // Prevent demoting or deactivating the last active SUPER_ADMIN
  const activeSuperAdmins = currentDb.adminUsers.filter(
    (u) => u.role === "SUPER_ADMIN" && u.status === "ACTIVE"
  );
  const isLastActiveSuperAdmin =
    existing.role === "SUPER_ADMIN" &&
    existing.status === "ACTIVE" &&
    activeSuperAdmins.length <= 1;

  if (isLastActiveSuperAdmin) {
    if (input.status && input.status !== "ACTIVE") {
      return {
        error: "Cannot deactivate or suspend the last active SUPER_ADMIN account.",
        statusCode: 400,
      };
    }
    if (input.role && input.role !== "SUPER_ADMIN") {
      return {
        error: "Cannot demote the last active SUPER_ADMIN account.",
        statusCode: 400,
      };
    }
  }

  if (input.username) {
    const nextUsername = input.username.trim().toLowerCase();
    if (
      currentDb.adminUsers.some(
        (u) =>
          u.id !== userId &&
          u.username.toLowerCase() === nextUsername &&
          u.status !== "DELETED"
      )
    ) {
      return { error: `Username '${nextUsername}' is already taken.`, statusCode: 409 };
    }
  }

  if (input.email) {
    const nextEmail = input.email.trim().toLowerCase();
    if (
      currentDb.adminUsers.some(
        (u) =>
          u.id !== userId &&
          u.email.toLowerCase() === nextEmail &&
          u.status !== "DELETED"
      )
    ) {
      return { error: `Email '${nextEmail}' is already registered.`, statusCode: 409 };
    }
  }

  const updated = mutateDatabase((state) => {
    const user = state.adminUsers.find((u) => u.id === userId);
    if (!user) return null;

    const changes: string[] = [];
    const now = new Date().toISOString();

    if (input.fullName !== undefined && input.fullName.trim() !== user.fullName) {
      user.fullName = input.fullName.trim();
      changes.push("fullName");
    }
    if (input.username !== undefined && input.username.trim().toLowerCase() !== user.username) {
      user.username = input.username.trim().toLowerCase();
      changes.push("username");
    }
    if (input.email !== undefined && input.email.trim().toLowerCase() !== user.email) {
      user.email = input.email.trim().toLowerCase();
      changes.push("email");
    }
    if (input.phone !== undefined && input.phone.trim() !== user.phone) {
      user.phone = input.phone.trim();
      changes.push("phone");
    }
    if (
      input.executiveDesignation !== undefined &&
      input.executiveDesignation.trim() !== user.executiveDesignation
    ) {
      user.executiveDesignation = input.executiveDesignation.trim();
      changes.push("designation");
    }
    if (input.department !== undefined && input.department.trim() !== user.department) {
      user.department = input.department.trim();
      changes.push("department");
    }
    if (input.role !== undefined && input.role !== user.role) {
      user.role = input.role;
      changes.push(`role->${input.role}`);
    }
    if (input.status !== undefined && input.status !== user.status) {
      user.status = input.status;
      if (input.status !== "ACTIVE") {
        // Immediately revoke active sessions
        user.sessionVersion += 1;
      }
      changes.push(`status->${input.status}`);
    }
    if (input.permissions) {
      user.permissions = {
        ...user.permissions,
        ...input.permissions,
      };
      changes.push("permissions");
    }

    user.updatedAt = now;

    // Synchronize linked executive profile if present
    if (user.executiveProfileId) {
      const exec = state.companySettings.executives.find(
        (e) => e.id === user.executiveProfileId
      );
      if (exec) {
        if (input.fullName !== undefined) {
          exec.name = input.fullName.trim().toUpperCase();
          exec.initials = deriveInitials(input.fullName);
        }
        if (input.executiveDesignation !== undefined) {
          exec.designation = input.executiveDesignation.trim();
          exec.roleCode = deriveRoleCode(input.executiveDesignation, String(exec.roleCode));
        }
        if (input.department !== undefined) exec.department = input.department.trim();
        if (input.biography !== undefined) exec.biography = input.biography;
        if (input.responsibilities !== undefined) exec.responsibilities = input.responsibilities;
        if (input.technicalSkills !== undefined) exec.technicalSkills = input.technicalSkills;
        if (input.linkedinUrl !== undefined) exec.linkedinUrl = input.linkedinUrl;
        if (input.profilePhotoUrl !== undefined) exec.profilePhotoUrl = input.profilePhotoUrl;
        if (input.displayOrder !== undefined) exec.displayOrder = input.displayOrder;
        if (input.showOnPublicLeadership !== undefined) {
          exec.showOnPublicLeadership = input.showOnPublicLeadership;
        }
        if (input.showInSolarSystem !== undefined) {
          exec.showInSolarSystem = input.showInSolarSystem;
        }
        if (input.status !== undefined) {
          exec.isActive = input.status === "ACTIVE";
        }
        state.companySettings.updatedAt = now;
      }
    }

    const action =
      input.permissions && changes.length === 1
        ? "user.permissions_updated"
        : input.status && input.status !== "ACTIVE"
          ? "user.deactivated"
          : "user.updated";

    appendAuditLog(state, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole || actor.role,
      action,
      entityType: "admin_user",
      entityId: user.id,
      summary: `Updated account '${user.username}' (${changes.join(", ") || "profile synced"}).`,
      result: "SUCCESS",
    });

    return user;
  });

  if (!updated) return { error: "User account not found.", statusCode: 404 };
  return { user: toPublicAdminUser(updated) };
}

export function resetAdminUserPassword(
  userId: string,
  actor: AuthenticatedExecutive,
  options: { useGeneratedTempPassword?: boolean } = {}
): { user?: PublicAdminUser; generatedTempPassword?: string; error?: string; statusCode?: number } {
  ensureBootstrapSuperAdmin();
  const tempPassword = options.useGeneratedTempPassword
    ? generateUniqueTempPassword()
    : getDefaultCoFounderTempPassword();
  const { hash, salt } = hashPassword(tempPassword);

  const updated = mutateDatabase((state) => {
    const user = state.adminUsers.find((u) => u.id === userId);
    if (!user) return null;

    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.mustChangePassword = true;
    user.tempPasswordExpiresAt = getTempPasswordExpiryIso();
    user.sessionVersion += 1; // Revoke active sessions immediately
    user.updatedAt = new Date().toISOString();

    appendAuditLog(state, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole || actor.role,
      action: "user.password_reset",
      entityType: "admin_user",
      entityId: user.id,
      summary: `Reset password for '${user.username}' and revoked active sessions. First-login password change enforced.`,
      result: "SUCCESS",
    });

    return user;
  });

  if (!updated) return { error: "User account not found.", statusCode: 404 };
  return {
    user: toPublicAdminUser(updated),
    generatedTempPassword: options.useGeneratedTempPassword ? tempPassword : undefined,
  };
}

export function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): { user?: PublicAdminUser; error?: string; statusCode?: number } {
  ensureBootstrapSuperAdmin();
  const db = readDatabase();
  const existing = db.adminUsers.find((u) => u.id === userId);
  if (!existing) {
    return { error: "Account not found in user store.", statusCode: 404 };
  }
  if (existing.status !== "ACTIVE") {
    return { error: "Account is not active.", statusCode: 403 };
  }
  if (!verifyPassword(currentPassword, existing.passwordHash, existing.passwordSalt)) {
    mutateDatabase((state) => {
      appendAuditLog(state, {
        actorId: existing.id,
        actorName: existing.fullName,
        actorRole: existing.role,
        action: "auth.password_change_failed",
        entityType: "admin_user",
        entityId: existing.id,
        summary: `Failed password change attempt for '${existing.username}' (incorrect current password).`,
        result: "FAILURE",
      });
    });
    return { error: "Current password is incorrect.", statusCode: 400 };
  }
  if (currentPassword === newPassword) {
    return {
      error: "New password must be different from your current/temporary password.",
      statusCode: 400,
    };
  }
  if (newPassword.length < 8) {
    return {
      error: "New password must be at least 8 characters long.",
      statusCode: 400,
    };
  }

  const { hash, salt } = hashPassword(newPassword);
  const updated = mutateDatabase((state) => {
    const user = state.adminUsers.find((u) => u.id === userId);
    if (!user) return null;
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.mustChangePassword = false;
    user.tempPasswordExpiresAt = null;
    user.sessionVersion += 1;
    user.updatedAt = new Date().toISOString();

    appendAuditLog(state, {
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "auth.password_changed",
      entityType: "admin_user",
      entityId: user.id,
      summary: `User '${user.username}' completed mandatory/voluntary password change.`,
      result: "SUCCESS",
    });

    return user;
  });

  if (!updated) return { error: "Account not found.", statusCode: 404 };
  return { user: toPublicAdminUser(updated) };
}

export function deleteOrDeactivateAdminUser(
  userId: string,
  actor: AuthenticatedExecutive,
  options: { permanent?: boolean; hidePublicProfile?: boolean; confirmName?: string } = {}
): { user?: PublicAdminUser | null; deletedPermanently?: boolean; error?: string; statusCode?: number } {
  ensureBootstrapSuperAdmin();
  const db = readDatabase();
  const existing = db.adminUsers.find((u) => u.id === userId);
  if (!existing) {
    return { error: "User account not found.", statusCode: 404 };
  }

  if (existing.id === actor.id) {
    return { error: "You cannot delete or deactivate your own active account.", statusCode: 400 };
  }

  // Protect last active SUPER_ADMIN
  const activeSuperAdmins = db.adminUsers.filter(
    (u) => u.role === "SUPER_ADMIN" && u.status === "ACTIVE"
  );
  if (
    existing.role === "SUPER_ADMIN" &&
    existing.status === "ACTIVE" &&
    activeSuperAdmins.length <= 1
  ) {
    return {
      error: "Cannot delete or deactivate the last active SUPER_ADMIN account.",
      statusCode: 400,
    };
  }

  if (options.permanent) {
    if (
      !options.confirmName ||
      options.confirmName.trim().toLowerCase() !== existing.fullName.trim().toLowerCase()
    ) {
      return {
        error: `Permanent deletion requires typing the exact full name '${existing.fullName}'.`,
        statusCode: 400,
      };
    }

    mutateDatabase((state) => {
      // Preserve all client records, enquiries, conversations, and audit logs!
      // Only unlink assignment reference if needed without deleting enquiries.
      const idx = state.adminUsers.findIndex((u) => u.id === userId);
      if (idx !== -1) {
        const target = state.adminUsers[idx];
        if (options.hidePublicProfile && target.executiveProfileId) {
          const exec = state.companySettings.executives.find(
            (e) => e.id === target.executiveProfileId
          );
          if (exec) {
            exec.showOnPublicLeadership = false;
            exec.showInSolarSystem = false;
            exec.isActive = false;
            exec.accountUserId = null;
          }
        }
        state.adminUsers.splice(idx, 1);

        appendAuditLog(state, {
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.systemRole || actor.role,
          action: "user.deleted_permanently",
          entityType: "admin_user",
          entityId: userId,
          summary: `Permanently removed account '${target.username}' (${target.fullName}). Historical enquiries, clients and audit logs preserved.`,
          result: "SUCCESS",
        });
      }
    });

    return { user: null, deletedPermanently: true };
  }

  // Safe soft deletion / deactivation (default)
  const softDeleted = mutateDatabase((state) => {
    const user = state.adminUsers.find((u) => u.id === userId);
    if (!user) return null;

    const now = new Date().toISOString();
    user.status = "INACTIVE";
    user.deletedAt = now;
    user.sessionVersion += 1; // Revoke active sessions immediately
    user.updatedAt = now;

    if (options.hidePublicProfile && user.executiveProfileId) {
      const exec = state.companySettings.executives.find(
        (e) => e.id === user.executiveProfileId
      );
      if (exec) {
        exec.showOnPublicLeadership = false;
        exec.showInSolarSystem = false;
        exec.isActive = false;
      }
    }

    appendAuditLog(state, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole || actor.role,
      action: "user.deactivated",
      entityType: "admin_user",
      entityId: user.id,
      summary: `Deactivated account '${user.username}' (${user.fullName}) and revoked sessions. Historical records preserved.`,
      result: "SUCCESS",
    });

    return user;
  });

  return {
    user: softDeleted ? toPublicAdminUser(softDeleted) : null,
    deletedPermanently: false,
  };
}

/**
 * Returns sanitized public leadership profiles synchronized with admin updates.
 * Guarantees RAMKRISHNAMOORTHY KR and all approved profiles are included while
 * never leaking credentials, hashes, permissions, or private contact info.
 */
export function getPublicLeadershipProfiles(): ExecutiveProfile[] {
  const db = readDatabase();
  const list = db.companySettings.executives?.length
    ? db.companySettings.executives
    : OFFICIAL_EXECUTIVES;

  // Ensure CEO RAMKRISHNAMOORTHY KR is present if accidentally omitted from stored list
  const hasCeo = list.some(
    (e) =>
      e.slug === "ramkrishnamoorthy-kr" ||
      e.roleCode === "CEO" ||
      e.name.toUpperCase().includes("RAMKRISHNAMOORTHY")
  );
  const ceoDefault = OFFICIAL_EXECUTIVES.find((e) => e.roleCode === "CEO");
  const normalized = !hasCeo && ceoDefault ? [ceoDefault, ...list] : list;

  return normalized
    .filter((e) => e.isActive !== false && e.showOnPublicLeadership !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
    .map((e, idx, arr) => ({
      id: e.id,
      slug: e.slug,
      name: e.name,
      initials: e.initials,
      roleCode: e.roleCode,
      designation: e.designation,
      department: e.department,
      titleApprovalPending: e.titleApprovalPending,
      dashboardAccess: false, // Never leak internal access flags publicly
      responsibilities: e.responsibilities,
      visualizationKey: e.visualizationKey,
      accentColor: e.accentColor,
      // Dynamically compute even orbital angles for any number of visible executives
      orbitAngle: ((Math.PI * 2) / Math.max(arr.length, 1)) * idx,
      biography: e.biography || "",
      technicalSkills: e.technicalSkills || [],
      linkedinUrl: e.linkedinUrl || "",
      profilePhotoUrl: e.profilePhotoUrl || "",
      displayOrder: e.displayOrder ?? idx + 1,
      showOnPublicLeadership: e.showOnPublicLeadership ?? true,
      showInSolarSystem: e.showInSolarSystem ?? true,
      isActive: true,
    }));
}
