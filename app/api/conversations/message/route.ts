import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  clientMessageSchema,
  getClientIp,
} from "@/lib/security";
import { postClientTrackedMessageAsync } from "@/services/enquiries";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`client-msg:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before sending another message." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = clientMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid message request.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const saved = await postClientTrackedMessageAsync(
    parsed.data.referenceId,
    parsed.data.trackingToken,
    parsed.data.body
  );

  if (!saved) {
    return NextResponse.json(
      { error: "Unauthorized or invalid enquiry reference and access token." },
      { status: 403 }
    );
  }

  return NextResponse.json({ message: saved }, { status: 201 });
}
