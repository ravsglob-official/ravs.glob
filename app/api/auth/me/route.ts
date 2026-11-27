import { NextResponse } from "next/server";
import { getAuthenticatedExecutive } from "@/lib/auth/session";

export async function GET() {
  const executive = await getAuthenticatedExecutive();
  if (!executive) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ executive });
}
