import { NextResponse } from "next/server";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import type { AuthenticatedExecutive, UserPermissions } from "@/types";

export interface GuardOptions {
  permission?: keyof UserPermissions;
  requireSuperAdmin?: boolean;
  allowPasswordChangePending?: boolean;
}

export function isSuperAdmin(executive: AuthenticatedExecutive): boolean {
  return (
    executive.systemRole === "SUPER_ADMIN" ||
    executive.role === "SUPER_ADMIN" ||
    executive.role === "CEO" ||
    executive.role === "CTO"
  );
}

export function hasPermission(
  executive: AuthenticatedExecutive,
  permission: keyof UserPermissions
): boolean {
  if (isSuperAdmin(executive)) return true;
  return Boolean(executive.permissions?.[permission]);
}

export async function requireExecutive(
  options: GuardOptions = {}
): Promise<
  | { executive: AuthenticatedExecutive; errorResponse: null }
  | { executive: null; errorResponse: NextResponse }
> {
  const executive = await getAuthenticatedExecutive();
  if (!executive) {
    return {
      executive: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Authorized personnel only." },
        { status: 401 }
      ),
    };
  }

  if (executive.mustChangePassword && !options.allowPasswordChangePending) {
    return {
      executive: null,
      errorResponse: NextResponse.json(
        {
          error: "Mandatory password change required before accessing the portal.",
          code: "PASSWORD_CHANGE_REQUIRED",
        },
        { status: 403 }
      ),
    };
  }

  if (options.requireSuperAdmin && !isSuperAdmin(executive)) {
    return {
      executive: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden. SUPER_ADMIN privileges required." },
        { status: 403 }
      ),
    };
  }

  if (options.permission && !hasPermission(executive, options.permission)) {
    return {
      executive: null,
      errorResponse: NextResponse.json(
        { error: `Forbidden. Missing required permission: ${options.permission}.` },
        { status: 403 }
      ),
    };
  }

  return { executive, errorResponse: null };
}
