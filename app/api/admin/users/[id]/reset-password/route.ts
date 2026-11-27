import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { resetAdminUserPassword } from "@/lib/auth/users";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { executive, errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "manageUsers",
  });
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  let useGeneratedTempPassword = false;
  try {
    const body = (await request.json()) as { useGeneratedTempPassword?: boolean };
    useGeneratedTempPassword = Boolean(body?.useGeneratedTempPassword);
  } catch {
    // Default to server-configured temporary password
  }

  const result = resetAdminUserPassword(id, executive, {
    useGeneratedTempPassword,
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
    generatedTempPassword: result.generatedTempPassword,
    message: result.generatedTempPassword
      ? "Password reset to a unique one-time temporary password. Active sessions have been revoked."
      : "Password reset to the server-configured temporary password. Active sessions have been revoked.",
  });
}
