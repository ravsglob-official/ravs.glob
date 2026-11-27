import { NextRequest, NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { getDatabase } from "@/lib/database/store";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireExecutive({
    requireSuperAdmin: true,
    permission: "viewActivityLogs",
  });
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const action = (searchParams.get("action") || "").trim();

  const db = await getDatabase();
  const filtered = db.auditLogs.filter((log) => {
    const matchQ =
      !q ||
      log.action.toLowerCase().includes(q) ||
      log.actorName.toLowerCase().includes(q) ||
      log.summary.toLowerCase().includes(q) ||
      log.entityType.toLowerCase().includes(q) ||
      log.entityId.toLowerCase().includes(q);
    const matchAction = !action || action === "ALL" || log.action.startsWith(action);
    return matchQ && matchAction;
  });

  return NextResponse.json({
    count: filtered.length,
    logs: filtered.slice(0, 200),
  });
}
