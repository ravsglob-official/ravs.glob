import { NextResponse } from "next/server";
import { isSupabaseAuthConfigured } from "@/lib/auth/session";
import { isSupabaseServiceConfigured } from "@/lib/database/store";
import { isEmailProviderConfigured } from "@/lib/email/client";
import { getOperationalMode } from "@/lib/security";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    platform: "RAVS TECH",
    mode: getOperationalMode(),
    timestamp: new Date().toISOString(),
    integrations: {
      supabaseDatabase: isSupabaseServiceConfigured() ? "configured" : "local_store",
      supabaseAuth: isSupabaseAuthConfigured() ? "configured" : "local_dev_sessions",
      emailProvider: isEmailProviderConfigured() ? "configured" : "test_mode_adapter",
    },
  });
}
