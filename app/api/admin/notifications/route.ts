import { NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { readDatabase } from "@/lib/database/store";
import { isEmailProviderConfigured } from "@/lib/email/client";
import { getOperationalMode } from "@/lib/security";
import { isWhatsAppConfigured } from "@/lib/whatsapp/client";

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = readDatabase();
  return NextResponse.json({
    mode: getOperationalMode(),
    providers: {
      whatsappCloudApi: {
        configured: isWhatsAppConfigured(),
        status: isWhatsAppConfigured()
          ? "Configured (Meta Graph API)"
          : "Not Configured — Local Test Adapter Active",
      },
      companyEmail: {
        configured: isEmailProviderConfigured(),
        status: isEmailProviderConfigured()
          ? "Configured (Transactional Email API)"
          : "Not Configured — Local Test Adapter Active",
      },
    },
    jobs: db.notificationJobs,
    attempts: db.notificationAttempts.slice(0, 100),
  });
}
