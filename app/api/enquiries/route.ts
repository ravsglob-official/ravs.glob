import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  enquirySubmissionSchema,
  getClientIp,
  getOperationalMode,
} from "@/lib/security";
import { createClientEnquiry, lookupTrackedEnquiryAsync } from "@/services/enquiries";
import type { EnquiryCategory } from "@/types";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`enquiries:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiry submissions. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = enquirySubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed. Please review the highlighted fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await createClientEnquiry({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      organization: parsed.data.organization,
      intent: parsed.data.intent,
      category: parsed.data.category as EnquiryCategory,
      projectTitle: parsed.data.projectTitle,
      description: parsed.data.description,
      estimatedBudgetInr: parsed.data.estimatedBudgetInr,
      expectedDeadline: parsed.data.expectedDeadline,
      hardwareRequirements: parsed.data.hardwareRequirements,
      softwareRequirements: parsed.data.softwareRequirements,
      additionalInfo: parsed.data.additionalInfo,
      consentAccepted: true,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    // IMPORTANT: Never claim external WhatsApp/email delivery before verified confirmation.
    // Never expose internal recipient phone numbers in public response.
    return NextResponse.json(
      {
        message:
          "Your enquiry has been received by RAVS TECH. Our team will review your requirements and contact you.",
        referenceId: result.enquiry.referenceId,
        trackingToken: result.trackingToken,
        duplicatePrevented: result.duplicatePrevented,
        notificationDispatchMode: getOperationalMode(),
        notificationJobsQueued: result.notificationJobs.length,
      },
      { status: result.duplicatePrevented ? 200 : 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to record your enquiry right now. Please try again shortly." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const referenceId = (searchParams.get("referenceId") || "").trim();
  const token = (searchParams.get("token") || "").trim();

  if (!referenceId || !token) {
    return NextResponse.json(
      {
        error:
          "Both your Enquiry Reference ID and secure Access Token are required to view private enquiry details.",
      },
      { status: 400 }
    );
  }

  const tracked = await lookupTrackedEnquiryAsync(referenceId, token);
  if (!tracked) {
    return NextResponse.json(
      { error: "Invalid enquiry reference ID or access token." },
      { status: 404 }
    );
  }

  return NextResponse.json({ enquiry: tracked });
}
