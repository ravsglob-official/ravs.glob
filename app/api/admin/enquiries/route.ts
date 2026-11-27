import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { getDatabase } from "@/lib/database/store";

export async function GET(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const stage = (searchParams.get("stage") || "").trim();
  const category = (searchParams.get("category") || "").trim();
  const priority = (searchParams.get("priority") || "").trim();

  const db = await getDatabase();
  const filtered = db.enquiries.filter((e) => {
    const matchQ =
      !q ||
      e.referenceId.toLowerCase().includes(q) ||
      e.clientName.toLowerCase().includes(q) ||
      e.projectTitle.toLowerCase().includes(q) ||
      e.clientEmail.toLowerCase().includes(q) ||
      e.organization.toLowerCase().includes(q);
    const matchStage = !stage || stage === "ALL" || e.stage === stage;
    const matchCat = !category || category === "ALL" || e.category === category;
    const matchPri = !priority || priority === "ALL" || e.priority === priority;
    return matchQ && matchStage && matchCat && matchPri;
  });

  const enriched = filtered.map((enquiry) => {
    const conversation = db.conversations.find((c) => c.enquiryId === enquiry.id);
    const jobs = db.notificationJobs.filter((j) => j.enquiryId === enquiry.id);
    return {
      ...enquiry,
      conversation: conversation || null,
      unreadCount: conversation
        ? executive.role === "CEO"
          ? conversation.unreadByCeo
          : executive.role === "CTO"
            ? conversation.unreadByCto
            : conversation.unreadByCeo + conversation.unreadByCto
        : 0,
      notificationSummary: {
        total: jobs.length,
        failed: jobs.filter((j) => j.state === "failed").length,
      },
    };
  });

  return NextResponse.json({
    count: enriched.length,
    enquiries: enriched,
  });
}
