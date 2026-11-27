import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  getDatabase,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import { recordFinanceEntryInSupabase } from "@/lib/database/supabase-repo";

const entrySchema = z.discriminatedUnion("entryType", [
  z.object({
    entryType: z.literal("expense"),
    projectId: z.string().nullable().default(null),
    category: z.enum(["Hardware", "Software", "Other"]),
    description: z.string().trim().min(2).max(300),
    amountInr: z.number().nonnegative(),
    recordType: z.enum(["Estimated", "Recorded"]),
    incurredAt: z.string().min(4),
  }),
  z.object({
    entryType: z.literal("payment"),
    projectId: z.string().nullable().default(null),
    clientName: z.string().trim().min(2).max(160),
    paymentType: z.enum(["Advance", "Milestone", "Final"]),
    amountInr: z.number().nonnegative(),
    status: z.enum(["Expected", "Received"]),
  }),
]);

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();

  const quotedProjectValue = round2(
    db.quotations
      .filter((q) => q.approvalStatus !== "Rejected")
      .reduce((s, q) => s + q.totalInr, 0)
  );
  const confirmedProjectValue = round2(
    db.projects.reduce((s, p) => s + p.agreedBudgetInr, 0)
  );
  const advancePaymentsReceived = round2(
    db.payments
      .filter((p) => p.status === "Received" && p.paymentType === "Advance")
      .reduce((s, p) => s + p.amountInr, 0)
  );
  const totalPaymentsReceived = round2(
    db.payments
      .filter((p) => p.status === "Received")
      .reduce((s, p) => s + p.amountInr, 0)
  );
  const remainingPayments = round2(
    Math.max(0, confirmedProjectValue - totalPaymentsReceived)
  );

  const hardwareRecorded = round2(
    db.expenses
      .filter((e) => e.recordType === "Recorded" && e.category === "Hardware")
      .reduce((s, e) => s + e.amountInr, 0)
  );
  const softwareRecorded = round2(
    db.expenses
      .filter((e) => e.recordType === "Recorded" && e.category === "Software")
      .reduce((s, e) => s + e.amountInr, 0)
  );
  const otherRecorded = round2(
    db.expenses
      .filter((e) => e.recordType === "Recorded" && e.category === "Other")
      .reduce((s, e) => s + e.amountInr, 0)
  );
  const totalRecordedExpenses = round2(
    hardwareRecorded + softwareRecorded + otherRecorded
  );
  const totalEstimatedExpenses = round2(
    db.expenses
      .filter((e) => e.recordType === "Estimated")
      .reduce((s, e) => s + e.amountInr, 0)
  );

  // Clearly distinguish estimated vs actual recorded profit
  const estimatedProfit = round2(
    confirmedProjectValue - (totalRecordedExpenses + totalEstimatedExpenses)
  );
  const actualRecordedProfit = round2(totalPaymentsReceived - totalRecordedExpenses);

  return NextResponse.json({
    summary: {
      quotedProjectValue,
      confirmedProjectValue,
      advancePaymentsReceived,
      totalPaymentsReceived,
      remainingPayments,
      hardwareRecorded,
      softwareRecorded,
      otherRecorded,
      totalRecordedExpenses,
      totalEstimatedExpenses,
      estimatedProfit,
      actualRecordedProfit,
    },
    expenses: db.expenses,
    payments: db.payments,
    projects: db.projects.map((p) => ({ id: p.id, title: p.title, clientName: p.clientName })),
  });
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

  const parsed = entrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid financial entry.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const result = isSupabaseServiceConfigured()
    ? await recordFinanceEntryInSupabase(parsed.data, executive)
    : mutateDatabase((state) => {
    const now = new Date().toISOString();
    if (parsed.data.entryType === "expense") {
      const proj = state.projects.find((p) => p.id === parsed.data.projectId);
      const record = {
        id: generateId(),
        projectId: parsed.data.projectId,
        projectTitle: proj?.title || "General Operations",
        category: parsed.data.category,
        description: parsed.data.description,
        amountInr: round2(parsed.data.amountInr),
        recordType: parsed.data.recordType,
        incurredAt: parsed.data.incurredAt,
        recordedBy: `${executive.name} (${executive.role})`,
        createdAt: now,
      };
      state.expenses.unshift(record);
      if (proj && parsed.data.recordType === "Recorded") {
        proj.actualExpensesInr = round2(proj.actualExpensesInr + record.amountInr);
      }
      appendAuditLog(state, {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "finance.expense_recorded",
        entityType: "expense",
        entityId: record.id,
        summary: `Added ${record.recordType} ${record.category} expense: INR ${record.amountInr}.`,
      });
      return record;
    } else {
      const proj = state.projects.find((p) => p.id === parsed.data.projectId);
      const record = {
        id: generateId(),
        projectId: parsed.data.projectId,
        projectTitle: proj?.title || "General Engagement",
        clientName: parsed.data.clientName,
        paymentType: parsed.data.paymentType,
        amountInr: round2(parsed.data.amountInr),
        status: parsed.data.status,
        receivedAt: parsed.data.status === "Received" ? now : null,
        recordedBy: `${executive.name} (${executive.role})`,
        createdAt: now,
      };
      state.payments.unshift(record);
      appendAuditLog(state, {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "finance.payment_recorded",
        entityType: "payment",
        entityId: record.id,
        summary: `Added ${record.status} ${record.paymentType} payment: INR ${record.amountInr}.`,
      });
      return record;
    }
  });

  return NextResponse.json({ record: result }, { status: 201 });
}
