import crypto from "crypto";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import type {
  AuthenticatedExecutive,
  SystemRole,
  UserPermissions,
} from "@/types";
import { getOperationalMode, safeEqual } from "@/lib/security";
import {
  FULL_PERMISSIONS,
  ensureBootstrapSuperAdmin,
  findAdminUserById,
  findAdminUserByIdentifier,
  getDefaultPermissionsForRole,
  verifyPassword,
} from "@/lib/auth/users";
import { appendAuditLog, mutateDatabase } from "@/lib/database/store";

export const SESSION_COOKIE_NAME = "ravs_command_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface LocalExecutiveCredential {
  id: string;
  email: string;
  name: string;
  role: "CEO" | "CTO";
  designation: string;
  salt: string;
  passwordHash: string;
}

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (getOperationalMode() === "production") {
    throw new Error("AUTH_SECRET must be configured in production mode.");
  }
  // Ephemeral deterministic dev fallback strictly for local non-production runs
  return "ravs-local-dev-ephemeral-signing-key-not-for-production";
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

/**
 * Individual executive accounts for local development when Supabase Auth is not configured.
 * Uses per-executive salted scrypt hashes and environment-provided passwords (never shared).
 */
function getLocalExecutiveAccounts(): LocalExecutiveCredential[] {
  const mode = getOperationalMode();
  if (mode === "production") return [];

  const ceoEmail = (process.env.DEV_CEO_EMAIL || "ceo@ravstech.local").toLowerCase();
  const ctoEmail = (process.env.DEV_CTO_EMAIL || "cto@ravstech.local").toLowerCase();

  // In local development, require explicit env passwords or clearly documented dev-only bootstrap passwords
  const ceoPass = process.env.DEV_CEO_PASSWORD || "RAVS-CEO-Local#2026";
  const ctoPass = process.env.DEV_CTO_PASSWORD || "RAVS-CTO-Local#2026";

  const ceoSalt = "ravs-ceo-salt-v1";
  const ctoSalt = "ravs-cto-salt-v1";

  return [
    {
      id: "exec-ceo",
      email: ceoEmail,
      name: "RAMKRISHNAMOORTHY KR",
      role: "CEO",
      designation: "Co-Founder & Chief Executive Officer — CEO",
      salt: ceoSalt,
      passwordHash: hashPasswordScrypt(ceoPass, ceoSalt),
    },
    {
      id: "exec-cto",
      email: ctoEmail,
      name: "SARVESH R",
      role: "CTO",
      designation: "Co-Founder & Chief Technology Officer — CTO",
      salt: ctoSalt,
      passwordHash: hashPasswordScrypt(ctoPass, ctoSalt),
    },
  ];
}

export interface SessionPayload {
  sub: string;
  email: string;
  username?: string;
  name: string;
  role: "CEO" | "CTO" | "SUPER_ADMIN" | "CO_FOUNDER" | "VIEWER";
  systemRole?: SystemRole;
  designation: string;
  authProvider: "supabase" | "local_session" | "admin_store";
  mfaEnabled: boolean;
  mustChangePassword?: boolean;
  permissions?: UserPermissions;
  sessionVersion?: number;
  executiveProfileId?: string | null;
  exp: number;
}

const VALID_ROLES = new Set([
  "CEO",
  "CTO",
  "SUPER_ADMIN",
  "CO_FOUNDER",
  "VIEWER",
]);

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AuthenticatedExecutive | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  if (!safeEqual(sig, expected)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!VALID_ROLES.has(parsed.role)) return null;

    const derivedSystemRole: SystemRole =
      parsed.systemRole ||
      (parsed.role === "CEO" || parsed.role === "CTO" || parsed.role === "SUPER_ADMIN"
        ? "SUPER_ADMIN"
        : parsed.role === "CO_FOUNDER"
          ? "CO_FOUNDER"
          : "VIEWER");

    return {
      id: parsed.sub,
      email: parsed.email,
      username: parsed.username,
      name: parsed.name,
      role: parsed.role,
      systemRole: derivedSystemRole,
      designation: parsed.designation,
      authProvider: parsed.authProvider,
      mfaEnabled: parsed.mfaEnabled,
      mustChangePassword: Boolean(parsed.mustChangePassword),
      permissions:
        parsed.permissions || getDefaultPermissionsForRole(derivedSystemRole),
      sessionVersion: parsed.sessionVersion,
      executiveProfileId: parsed.executiveProfileId ?? null,
    };
  } catch {
    return null;
  }
}

function getSupabaseAuthConfig(): { url: string; key: string } | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (
    !url ||
    !key ||
    url.includes("your-project.supabase.co") ||
    key.includes("your-supabase")
  ) {
    return null;
  }
  return { url, key };
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(getSupabaseAuthConfig());
}

function recordAuthAudit(
  actorId: string,
  actorName: string,
  actorRole: string,
  action: string,
  summary: string,
  result: "SUCCESS" | "FAILURE" | "DENIED"
): void {
  try {
    mutateDatabase((state) => {
      appendAuditLog(state, {
        actorId,
        actorName,
        actorRole,
        action,
        entityType: "auth_session",
        entityId: actorId,
        summary,
        result,
      });
    });
  } catch {
    // Audit logging should never crash auth flow
  }
}

export async function authenticateExecutive(
  identifierInput: string,
  password: string
): Promise<AuthenticatedExecutive | null> {
  const identifier = identifierInput.trim().toLowerCase();
  if (!identifier || !password) return null;

  // Ensure bootstrap admin exists (never overwrites existing accounts)
  ensureBootstrapSuperAdmin();

  // 1. Try Supabase Auth when configured and identifier looks like an email
  const supabaseConfig = getSupabaseAuthConfig();
  if (supabaseConfig && identifier.includes("@")) {
    const supabase = createClient(supabaseConfig.url, supabaseConfig.key);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: identifier,
      password,
    });
    if (!error && data.user) {
      const roleMeta = (data.user.app_metadata?.role ||
        data.user.user_metadata?.role) as string | undefined;
      if (roleMeta === "CEO" || roleMeta === "CTO") {
        const exec: AuthenticatedExecutive = {
          id: data.user.id,
          email: data.user.email || identifier,
          name:
            roleMeta === "CEO"
              ? "RAMKRISHNAMOORTHY KR"
              : "SARVESH R",
          role: roleMeta,
          systemRole: "SUPER_ADMIN",
          designation:
            roleMeta === "CEO"
              ? "Co-Founder & Chief Executive Officer — CEO"
              : "Co-Founder & Chief Technology Officer — CTO",
          authProvider: "supabase",
          mfaEnabled: Boolean(data.user.factors && data.user.factors.length > 0),
          mustChangePassword: false,
          permissions: { ...FULL_PERMISSIONS },
        };
        recordAuthAudit(
          exec.id,
          exec.name,
          exec.role,
          "auth.login",
          `Successful Supabase executive login (${exec.role}).`,
          "SUCCESS"
        );
        return exec;
      }
    }
  }

  // 2. Check managed admin / co-founder / viewer user accounts (supports username OR email)
  const storeUser = findAdminUserByIdentifier(identifier);
  if (storeUser) {
    if (storeUser.status !== "ACTIVE") {
      recordAuthAudit(
        storeUser.id,
        storeUser.fullName,
        storeUser.role,
        "auth.login_denied",
        `Login blocked for inactive/deleted account '${storeUser.username}'.`,
        "DENIED"
      );
      return null;
    }

    // Enforce expiration of unused temporary credentials
    if (
      storeUser.mustChangePassword &&
      storeUser.tempPasswordExpiresAt &&
      new Date(storeUser.tempPasswordExpiresAt).getTime() < Date.now()
    ) {
      recordAuthAudit(
        storeUser.id,
        storeUser.fullName,
        storeUser.role,
        "auth.temp_password_expired",
        `Login denied for '${storeUser.username}' because temporary credentials expired.`,
        "DENIED"
      );
      return null;
    }

    if (!verifyPassword(password, storeUser.passwordHash, storeUser.passwordSalt)) {
      recordAuthAudit(
        storeUser.id,
        storeUser.fullName,
        storeUser.role,
        "auth.login_failed",
        `Failed login attempt for '${storeUser.username}'.`,
        "FAILURE"
      );
      return null;
    }

    // Record lastLoginAt
    mutateDatabase((state) => {
      const target = state.adminUsers.find((u) => u.id === storeUser.id);
      if (target) {
        target.lastLoginAt = new Date().toISOString();
      }
      appendAuditLog(state, {
        actorId: storeUser.id,
        actorName: storeUser.fullName,
        actorRole: storeUser.role,
        action: "auth.login",
        entityType: "auth_session",
        entityId: storeUser.id,
        summary: `Successful login for '${storeUser.username}' (${storeUser.role}).`,
        result: "SUCCESS",
      });
    });

    return {
      id: storeUser.id,
      email: storeUser.email,
      username: storeUser.username,
      name: storeUser.fullName,
      role: storeUser.role,
      systemRole: storeUser.role,
      designation: storeUser.executiveDesignation || storeUser.role,
      authProvider: "admin_store",
      mfaEnabled: false,
      mustChangePassword: storeUser.mustChangePassword,
      permissions: storeUser.permissions,
      sessionVersion: storeUser.sessionVersion,
      executiveProfileId: storeUser.executiveProfileId,
    };
  }

  // 3. Preserve local development executive accounts (CEO & CTO)
  const localAccounts = getLocalExecutiveAccounts();
  const match = localAccounts.find((acc) => acc.email === identifier);
  if (!match) {
    recordAuthAudit(
      "unknown",
      identifier,
      "ANONYMOUS",
      "auth.login_failed",
      `Failed login attempt for unknown identifier '${identifier}'.`,
      "FAILURE"
    );
    return null;
  }

  const candidateHash = hashPasswordScrypt(password, match.salt);
  if (!safeEqual(candidateHash, match.passwordHash)) {
    recordAuthAudit(
      match.id,
      match.name,
      match.role,
      "auth.login_failed",
      `Failed login attempt for executive account '${match.email}'.`,
      "FAILURE"
    );
    return null;
  }

  recordAuthAudit(
    match.id,
    match.name,
    match.role,
    "auth.login",
    `Successful local executive login (${match.role}).`,
    "SUCCESS"
  );

  return {
    id: match.id,
    email: match.email,
    name: match.name,
    role: match.role,
    systemRole: "SUPER_ADMIN",
    designation: match.designation,
    authProvider: "local_session",
    mfaEnabled: false,
    mustChangePassword: false,
    permissions: { ...FULL_PERMISSIONS },
  };
}

export async function getAuthenticatedExecutive(): Promise<AuthenticatedExecutive | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) return null;

  // Enforce real-time session revocation & live permission sync for admin_store accounts
  if (session.authProvider === "admin_store") {
    const liveUser = findAdminUserById(session.id);
    if (!liveUser || liveUser.status !== "ACTIVE") {
      return null;
    }
    if (
      session.sessionVersion !== undefined &&
      liveUser.sessionVersion !== session.sessionVersion
    ) {
      return null;
    }
    return {
      ...session,
      email: liveUser.email,
      username: liveUser.username,
      name: liveUser.fullName,
      role: liveUser.role,
      systemRole: liveUser.role,
      designation: liveUser.executiveDesignation || liveUser.role,
      mustChangePassword: liveUser.mustChangePassword,
      permissions: liveUser.permissions,
      sessionVersion: liveUser.sessionVersion,
      executiveProfileId: liveUser.executiveProfileId,
    };
  }

  return session;
}

export async function setExecutiveSessionCookie(executive: AuthenticatedExecutive): Promise<void> {
  const token = signSessionToken({
    sub: executive.id,
    email: executive.email,
    username: executive.username,
    name: executive.name,
    role: executive.role,
    systemRole: executive.systemRole,
    designation: executive.designation,
    authProvider: executive.authProvider,
    mfaEnabled: executive.mfaEnabled,
    mustChangePassword: executive.mustChangePassword,
    permissions: executive.permissions,
    sessionVersion: executive.sessionVersion,
    executiveProfileId: executive.executiveProfileId,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearExecutiveSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
