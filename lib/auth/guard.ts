import { NextResponse } from "next/server";
import { getAuthenticatedExecutive } from "@/lib/auth/session";
import type { AuthenticatedExecutive } from "@/types";

export async function requireExecutive(): Promise<
  | { executive: AuthenticatedExecutive; errorResponse: null }
  | { executive: null; errorResponse: NextResponse }
> {
  const executive = await getAuthenticatedExecutive();
  if (!executive) {
    return {
      executive: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Executive access only." },
        { status: 401 }
      ),
    };
  }
  return { executive, errorResponse: null };
}
