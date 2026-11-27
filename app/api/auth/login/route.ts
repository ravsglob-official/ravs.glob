import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateExecutive,
  setExecutiveSessionCookie,
} from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/security";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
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
      { error: "Valid executive email and password are required." },
      { status: 400 }
    );
  }

  const executive = await authenticateExecutive(
    parsed.data.email,
    parsed.data.password
  );
  if (!executive) {
    return NextResponse.json(
      { error: "Invalid executive credentials." },
      { status: 401 }
    );
  }

  await setExecutiveSessionCookie(executive);
  return NextResponse.json({ executive });
}
