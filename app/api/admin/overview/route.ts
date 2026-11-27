import { NextResponse } from "next/server";
import { requireExecutive } from "@/lib/auth/guard";
import { listAdminUsers } from "@/lib/auth/users";
import { getDatabase, isSupabaseServiceConfigured } from "@/lib/database/store";
import { getOperationalMode } from "@/lib/security";
import { isEmailProviderConfigured } from "@/lib/email/client";

export async function GET() {
  const { executive, errorResponse } = await requireExecutive({
    permission: "viewDashboard",
  });
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  const adminUsers = listAdminUsers();
  const isCeo = executive.role === "CEO";

  const unreadMessages = db.conversations.reduce(
    (sum, c) => sum + (isCeo ? c.unreadByCeo : c.unreadByCto),
    0
  );

  const resolvedStages = new Set(["Resolved", "Completed"]);
  const closedOrArchivedStages = new Set(["Resolved", "Completed", "Closed", "Archived"]);

  const metrics = {
    totalEnquiries: db.enquiries.length,
    newEnquiries: db.enquiries.filter((e) => e.stage === "New").length,
    pendingEnquiries: db.enquiries.filter((e) => !closedOrArchivedStages.has(e.stage)).length,
    resolvedEnquiries: db.enquiries.filter((e) => resolvedStages.has(e.stage)).length,
    activeCoFounders: db.companySettings.executives.filter((e) => e.isActive !== false).length,
    activeUserAccounts: adminUsers.filter((u) => u.status === "ACTIVE").length,
    unreadMessages,
    pendingQuotations: db.quotations.filter(
      (q) => q.approvalStatus === "Draft" || q.approvalStatus === "Pending Approval" || q.approvalStatus === "Sent"
    ).length,
    confirmedProjects: db.enquiries.filter((e) => e.stage === "Confirmed").length + db.projects.length,
    projectsInProgress: db.projects.filter(
      (p) => p.status === "Under Development" || p.status === "Prototype" || p.status === "Testing"
    ).length,
    upcomingDeadlines: db.projects.filter((p) => {
      if (p.status === "Completed") return false;
      const diff = new Date(p.deliveryDate).getTime() - Date.now();
      return diff >= 0 && diff <= 1000 * 60 * 60 * 24 * 30;
    }).length,
    completedProjects: db.projects.filter((p) => p.status === "Completed").length,
    notificationFailures: db.notificationJobs.filter((j) => j.state === "failed").length,
  };

  // Real category distribution from database
  const categoryMap = new Map<string, number>();
  for (const e of db.enquiries) {
    categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + 1);
  }
  const enquiriesByCategory = Array.from(categoryMap.entries()).map(
    ([category, count]) => ({ category, count })
  );

  // Real stage distribution
  const stageMap = new Map<string, number>();
  for (const e of db.enquiries) {
    stageMap.set(e.stage, (stageMap.get(e.stage) || 0) + 1);
  }
  const enquiriesByStage = Array.from(stageMap.entries()).map(([stage, count]) => ({
    stage,
    count,
  }));

  // Real project status distribution
  const projectStatusMap = new Map<string, number>();
  for (const p of db.projects) {
    projectStatusMap.set(p.status, (projectStatusMap.get(p.status) || 0) + 1);
  }
  const projectStatusDistribution = Array.from(projectStatusMap.entries()).map(
    ([status, count]) => ({ status, count })
  );

  // Real notification state counts
  const notificationStates = {
    queued: db.notificationJobs.filter((j) => j.state === "queued").length,
    submitted: db.notificationJobs.filter((j) => j.state === "submitted").length,
    sent: db.notificationJobs.filter((j) => j.state === "sent").length,
    delivered: db.notificationJobs.filter((j) => j.state === "delivered").length,
    read: db.notificationJobs.filter((j) => j.state === "read").length,
    failed: db.notificationJobs.filter((j) => j.state === "failed").length,
  };

  return NextResponse.json({
    mode: getOperationalMode(),
    executive,
    metrics,
    enquiriesByCategory,
    enquiriesByStage,
    projectStatusDistribution,
    notificationStates,
    recentEnquiries: db.enquiries.slice(0, 8),
    upcomingProjects: db.projects
      .filter((p) => p.status !== "Completed")
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))
      .slice(0, 6),
    recentNotifications: db.notificationJobs.slice(0, 9),
    recentAuditLogs: db.auditLogs.slice(0, 12),
    integrationStatus: {
      supabase: isSupabaseServiceConfigured(),
      email: isEmailProviderConfigured(),
    },
  });
}
