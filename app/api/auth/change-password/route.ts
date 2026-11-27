import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import { setExecutiveSessionCookie } from "@/lib/auth/session";
import { changeOwnPassword } from "@/lib/auth/users";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6).max(200),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(200),
});

export async function POST(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive({
    allowPasswordChangePending: true,
  });
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Current password and a strong new password (8+ characters) are required.",
      },
      { status: 400 }
    );
  }

  const result = changeOwnPassword(
    executive.id,
    parsed.data.currentPassword,
    parsed.data.newPassword
  );

  if (result.error || !result.user) {
    return NextResponse.json(
      { error: result.error || "Unable to update password." },
      { status: result.statusCode || 400 }
    );
  }

  // Re-issue session cookie with updated sessionVersion & mustChangePassword = false
  await setExecutiveSessionCookie({
    ...executive,
    mustChangePassword: false,
    sessionVersion: result.user.sessionVersion,
  });

  return NextResponse.json({
    ok: true,
    message: "Password updated successfully.",
    mustChangePassword: false,
  });
}
