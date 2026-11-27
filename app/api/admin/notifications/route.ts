import { NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { getDatabase } from "@/lib/database/store";
import {
  getActiveEmailProviderName,
  isEmailProviderConfigured,
} from "@/lib/email/client";
import { getOperationalMode } from "@/lib/security";

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  return NextResponse.json({
    mode: getOperationalMode(),
    providers: {
      companyEmail: {
        configured: isEmailProviderConfigured(),
        status: isEmailProviderConfigured()
          ? getActiveEmailProviderName() === "gmail_smtp"
            ? "Configured (Gmail SMTP)"
            : "Configured (Resend API)"
          : "Not Configured — Local Test Adapter Active",
      },
    },
    jobs: db.notificationJobs.filter((j) => j.channel === "email_company"),
    attempts: db.notificationAttempts.slice(0, 100),
  });
}
