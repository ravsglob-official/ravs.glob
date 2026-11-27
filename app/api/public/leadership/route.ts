import { NextResponse } from "next/server";
import { getPublicLeadershipProfiles } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const executives = getPublicLeadershipProfiles();
  return NextResponse.json({
    count: executives.length,
    executives,
  });
}
