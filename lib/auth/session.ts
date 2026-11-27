import crypto from "crypto";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import type { AuthenticatedExecutive } from "@/types";
import { getSupabaseAdminClient } from "@/lib/database/store";
import { getOperationalMode, safeEqual } from "@/lib/security";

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

interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: "CEO" | "CTO" | "ADMIN";
  designation: string;
  authProvider: "supabase" | "local_session" | "env_admin";
  mfaEnabled: boolean;
  exp: number;
}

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
    if (
      parsed.role !== "CEO" &&
      parsed.role !== "CTO" &&
      parsed.role !== "ADMIN"
    ) return null;

    if (
      parsed.authProvider !== "supabase" &&
      parsed.authProvider !== "local_session" &&
      parsed.authProvider !== "env_admin"
    ) return null;
    return {
      id: parsed.sub,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      designation: parsed.designation,
      authProvider: parsed.authProvider,
      mfaEnabled: parsed.mfaEnabled,
    };
  } catch {
    return null;
  }
}

function getSupabaseAuthConfig(): { url: string; key: string } | null {
  if (process.env.VITEST) return null;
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

export async function authenticateExecutive(
  emailInput: string,
  password: string
): Promise<AuthenticatedExecutive | null> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !password) return null;

  // 1. Independent ADMIN account configured only through private environment variables.
  const adminEmail = process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD;

  if (adminEmail && adminPassword && email === adminEmail) {
    if (adminPassword.length < 16 || !safeEqual(password, adminPassword)) {
      return null;
    }

    return {
      id: "env-admin",
      email: adminEmail,
      name: "RAVS ADMIN",
      role: "ADMIN",
      designation: "System Administrator — ADMIN",
      authProvider: "env_admin",
      mfaEnabled: false,
    };
  }

  // 2. Try Supabase Auth for CEO and CTO when configured
  const supabaseConfig = getSupabaseAuthConfig();
  if (supabaseConfig) {
    const supabase = createClient(supabaseConfig.url, supabaseConfig.key);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (!error && data.user) {
      const rawRole = (data.user.app_metadata?.role ||
        data.user.user_metadata?.role) as string | undefined;
      let roleMeta = rawRole?.trim().toUpperCase();

      if (roleMeta !== "CEO" && roleMeta !== "CTO") {
        const adminSb = getSupabaseAdminClient();
        if (adminSb) {
          const { data: roleRow } = await adminSb
            .from("user_roles")
            .select("role, is_active")
            .eq("user_id", data.user.id)
            .eq("is_active", true)
            .limit(1);
          const dbRole = roleRow?.[0]?.role?.trim().toUpperCase();
          if (dbRole === "CEO" || dbRole === "CTO") {
            roleMeta = dbRole;
          }
        }
      }

      if (roleMeta === "CEO" || roleMeta === "CTO") {
        return {
          id: data.user.id,
          email: data.user.email || email,
          name:
            roleMeta === "CEO"
              ? "RAMKRISHNAMOORTHY KR"
              : "SARVESH R",
          role: roleMeta,
          designation:
            roleMeta === "CEO"
              ? "Co-Founder & Chief Executive Officer — CEO"
              : "Co-Founder & Chief Technology Officer — CTO",
          authProvider: "supabase",
          mfaEnabled: Boolean(data.user.factors && data.user.factors.length > 0),
        };
      }
    }
    if (getOperationalMode() === "production") {
      return null;
    }
  }

  // 3. Local development executive accounts (two individual accounts: CEO & CTO)
  const localAccounts = getLocalExecutiveAccounts();
  const match = localAccounts.find((acc) => acc.email === email);
  if (!match) return null;

  const candidateHash = hashPasswordScrypt(password, match.salt);
  if (!safeEqual(candidateHash, match.passwordHash)) return null;

  return {
    id: match.id,
    email: match.email,
    name: match.name,
    role: match.role,
    designation: match.designation,
    authProvider: "local_session",
    mfaEnabled: false,
  };
}

export async function getAuthenticatedExecutive(): Promise<AuthenticatedExecutive | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function setExecutiveSessionCookie(executive: AuthenticatedExecutive): Promise<void> {
  const token = signSessionToken({
    sub: executive.id,
    email: executive.email,
    name: executive.name,
    role: executive.role,
    designation: executive.designation,
    authProvider: executive.authProvider,
    mfaEnabled: executive.mfaEnabled,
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
