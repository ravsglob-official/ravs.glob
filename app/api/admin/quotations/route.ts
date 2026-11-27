import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  getDatabase,
  isSupabaseServiceConfigured,
  mutateDatabase,
  nextQuotationNumber,
} from "@/lib/database/store";
import {
  createQuotationInSupabase,
  updateQuotationStatusInSupabase,
} from "@/lib/database/supabase-repo";
import { quotationCreateSchema } from "@/lib/security";
import { calculateQuotationTotals } from "@/services/business";
import type { QuotationRecord } from "@/types";

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  return NextResponse.json({ quotations: db.quotations });
}

export async function POST(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = quotationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid quotation data.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const created = isSupabaseServiceConfigured()
    ? await createQuotationInSupabase(parsed.data, executive)
    : mutateDatabase((state) => {
    const enquiry = state.enquiries.find(
      (e) => e.id === parsed.data.enquiryId || e.referenceId === parsed.data.enquiryId
    );
    if (!enquiry) return null;

    const totals = calculateQuotationTotals(
      parsed.data.items,
      parsed.data.discountInr,
      parsed.data.advancePercentage
    );
    const now = new Date().toISOString();
    const quotationNumber = nextQuotationNumber(state);

    const quotation: QuotationRecord = {
      id: generateId(),
      quotationNumber,
      enquiryId: enquiry.id,
      referenceId: enquiry.referenceId,
      clientName: enquiry.clientName,
      clientEmail: enquiry.clientEmail,
      organization: enquiry.organization,
      projectTitle: enquiry.projectTitle,
      projectDescription: parsed.data.projectDescription,
      tier: parsed.data.tier,
      items: parsed.data.items,
      subtotalInr: totals.subtotalInr,
      discountInr: totals.discountInr,
      totalInr: totals.totalInr,
      advanceInr: totals.advanceInr,
      remainingInr: totals.remainingInr,
      milestones: totals.milestones,
      validUntil: parsed.data.validUntil,
      estimatedDeliveryDate: parsed.data.estimatedDeliveryDate,
      approvalStatus: parsed.data.approvalStatus || "Draft",
      approvedBy: null,
      createdBy: `${executive.name} (${executive.role})`,
      createdAt: now,
      updatedAt: now,
    };

    state.quotations.unshift(quotation);

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "quotation.created",
      entityType: "quotation",
      entityId: quotation.id,
      summary: `Created quotation ${quotationNumber} (${quotation.tier}) totaling INR ${quotation.totalInr}.`,
    });

    return quotation;
  });

  if (!created) {
    return NextResponse.json({ error: "Linked enquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ quotation: created }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  let body: { id?: string; approvalStatus?: QuotationRecord["approvalStatus"] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.id || !body.approvalStatus) {
    return NextResponse.json(
      { error: "Quotation id and approvalStatus are required." },
      { status: 400 }
    );
  }

  const updated = isSupabaseServiceConfigured()
    ? await updateQuotationStatusInSupabase(body.id, body.approvalStatus, executive)
    : mutateDatabase((state) => {
    const q = state.quotations.find((item) => item.id === body.id);
    if (!q) return null;

    // Require explicit executive authorization before marking Sent
    if (body.approvalStatus === "Sent" && q.approvalStatus !== "Approved" && q.approvalStatus !== "Sent") {
      return { error: "Quotation must be Approved before marking as Sent." };
    }

    q.approvalStatus = body.approvalStatus!;
    if (body.approvalStatus === "Approved") {
      q.approvedBy = `${executive.name} (${executive.role})`;
    }
    if (body.approvalStatus === "Sent") {
      const linkedEnquiry = state.enquiries.find((e) => e.id === q.enquiryId);
      if (linkedEnquiry) {
        linkedEnquiry.stage = "Quotation Sent";
        linkedEnquiry.updatedAt = new Date().toISOString();
      }
    }
    q.updatedAt = new Date().toISOString();

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "quotation.status_updated",
      entityType: "quotation",
      entityId: q.id,
      summary: `${executive.role} updated ${q.quotationNumber} status to ${q.approvalStatus}.`,
    });

    return { quotation: q };
  });

  if (!updated) {
    return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }
  if ("error" in updated) {
    return NextResponse.json({ error: updated.error }, { status: 400 });
  }

  return NextResponse.json(updated);
}
