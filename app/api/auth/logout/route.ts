import { NextResponse } from "next/server";
import { clearExecutiveSessionCookie } from "@/lib/auth/session";

export async function POST() {
  await clearExecutiveSessionCookie();
  return NextResponse.json({ ok: true });
}
