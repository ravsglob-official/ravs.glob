import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateExecutive,
  setExecutiveSessionCookie,
} from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security";

const loginSchema = z
  .object({
    identifier: z.string().trim().min(2).max(160).optional(),
    username: z.string().trim().min(2).max(160).optional(),
    email: z.string().trim().min(2).max(160).optional(),
    password: z.string().min(6).max(200),
  })
  .refine(
    (data) => Boolean(data.identifier || data.username || data.email),
    { message: "Username or email is required." }
  );

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid username/email and password are required." },
      { status: 400 }
    );
  }

  const identifier = (
    parsed.data.identifier ||
    parsed.data.username ||
    parsed.data.email ||
    ""
  ).trim();

  const executive = await authenticateExecutive(identifier, parsed.data.password);
  if (!executive) {
    return NextResponse.json(
      { error: "Invalid credentials or account is inactive." },
      { status: 401 }
    );
  }

  await setExecutiveSessionCookie(executive);
  return NextResponse.json({
    executive,
    mustChangePassword: Boolean(executive.mustChangePassword),
  });
}
