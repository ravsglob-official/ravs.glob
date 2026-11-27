"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Inbox,
  RefreshCw,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AuditLogRecord,
  AuthenticatedExecutive,
  EnquiryRecord,
  InternalProjectRecord,
  NotificationJobRecord,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

interface OverviewResponse {
  mode: string;
  executive: AuthenticatedExecutive;
  metrics: {
    totalEnquiries: number;
    newEnquiries: number;
    unreadMessages: number;
    pendingQuotations: number;
    confirmedProjects: number;
    projectsInProgress: number;
    upcomingDeadlines: number;
    completedProjects: number;
    notificationFailures: number;
  };
  enquiriesByCategory: { category: string; count: number }[];
  projectStatusDistribution: { status: string; count: number }[];
  recentEnquiries: EnquiryRecord[];
  upcomingProjects: InternalProjectRecord[];
  recentNotifications: NotificationJobRecord[];
  recentAuditLogs: AuditLogRecord[];
  integrationStatus: {
    supabase: boolean;
    whatsapp: boolean;
    email: boolean;
  };
}

export default function AdminOverviewClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const metricCards = data
    ? [
        { label: "Total Enquiries", value: data.metrics.totalEnquiries, tone: "text-white" },
        { label: "New Enquiries", value: data.metrics.newEnquiries, tone: "text-[#00E5FF]" },
        { label: "Unread Messages", value: data.metrics.unreadMessages, tone: "text-amber-300" },
        { label: "Pending Quotations", value: data.metrics.pendingQuotations, tone: "text-[#93C5FD]" },
        { label: "Confirmed Projects", value: data.metrics.confirmedProjects, tone: "text-emerald-300" },
        { label: "Projects In Progress", value: data.metrics.projectsInProgress, tone: "text-[#00E5FF]" },
        { label: "Upcoming Deadlines (30d)", value: data.metrics.upcomingDeadlines, tone: "text-amber-300" },
        { label: "Completed Projects", value: data.metrics.completedProjects, tone: "text-emerald-300" },
        {
          label: "Notification Failures",
          value: data.metrics.notificationFailures,
          tone: data.metrics.notificationFailures > 0 ? "text-rose-400" : "text-emerald-300",
        },
      ]
    : [];

  return (
    <AdminShell
      executive={executive}
      title="Executive Overview"
      subtitle="Real database-derived telemetry across enquiries, quotations, projects and notifications."
    >
      <div className="space-y-6">
        {/* Mode & Integration Readiness Banner */}
        {data ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#00E5FF]/25 bg-[#0B1220] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill label={`Mode: ${data.mode.toUpperCase()}`} tone="cyan" />
              <span className="text-[#BFC9D9]">
                Database: <strong className="text-white">{data.integrationStatus.supabase ? "Supabase PostgreSQL" : "Local Dev Store"}</strong>
              </span>
              <span className="text-[#BFC9D9]">
                WhatsApp API: <strong className="text-white">{data.integrationStatus.whatsapp ? "Configured" : "Local Test Adapter"}</strong>
              </span>
              <span className="text-[#BFC9D9]">
                Email API: <strong className="text-white">{data.integrationStatus.email ? "Configured" : "Local Test Adapter"}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded border border-[#BFC9D9]/20 px-3 py-1 font-mono text-[11px] text-[#BFC9D9] hover:border-[#00E5FF] hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        ) : null}

        {/* 9 Database-Derived Metrics */}
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {metricCards.map((m) => (
            <div key={m.label} className="ravs-panel rounded-lg p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
                {m.label}
              </div>
              <div className={`mt-2 font-display text-3xl font-bold ${m.tone}`}>
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ravs-panel rounded-xl p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Enquiries by Engineering Category
            </h2>
            <p className="text-xs text-[#BFC9D9]">
              Derived exclusively from persisted database records.
            </p>
            <div className="mt-4 h-56">
              {data && data.enquiriesByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.enquiriesByCategory}>
                    <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" />
                    <XAxis dataKey="category" stroke="#94A3B8" fontSize={10} />
                    <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={10} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0B1220",
                        borderColor: "#1E293B",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="#00E5FF" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[#BFC9D9]">
                  No enquiries recorded yet. Submit one through RAVS CONNECT to see live analytics.
                </div>
              )}
            </div>
          </div>

          <div className="ravs-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Notification Status Monitor
                </h2>
                <p className="text-xs text-[#BFC9D9]">
                  CEO WhatsApp, CTO WhatsApp & Company Email outbox jobs.
                </p>
              </div>
              <Link
                href="/admin/notifications"
                className="font-mono text-xs text-[#00E5FF] hover:underline"
              >
                Open Centre →
              </Link>
            </div>
            <div className="mt-4 space-y-2">
              {data && data.recentNotifications.length > 0 ? (
                data.recentNotifications.slice(0, 6).map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between rounded border border-[#BFC9D9]/12 bg-[#05070D] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono text-[#00E5FF]">{job.referenceId}</span>{" "}
                      <span className="text-white">{job.recipientLabel}</span>
                      <span className="ml-2 font-mono text-[10px] text-[#BFC9D9]/75">
                        ({job.provider})
                      </span>
                    </div>
                    <StatusPill
                      label={job.state}
                      tone={
                        job.state === "failed"
                          ? "rose"
                          : job.state === "delivered" || job.state === "read"
                            ? "emerald"
                            : "cyan"
                      }
                    />
                  </div>
                ))
              ) : (
                <div className="flex h-44 items-center justify-center text-xs text-[#BFC9D9]">
                  No notification jobs created yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Enquiries & Audit Activity */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ravs-panel rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-white">
                <Inbox className="h-4 w-4 text-[#00E5FF]" />
                Recent Client Enquiries
              </h2>
              <Link
                href="/admin/enquiries"
                className="inline-flex items-center gap-1 font-mono text-xs text-[#00E5FF] hover:underline"
              >
                View CRM <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {data && data.recentEnquiries.length > 0 ? (
                data.recentEnquiries.map((e) => (
                  <Link
                    key={e.id}
                    href={`/admin/enquiries/${e.id}`}
                    className="flex items-center justify-between rounded-lg border border-[#BFC9D9]/12 bg-[#05070D] p-3 transition hover:border-[#00E5FF]/45"
                  >
                    <div>
                      <div className="font-mono text-[11px] text-[#00E5FF]">
                        {e.referenceId} · {e.category}
                      </div>
                      <div className="text-sm font-medium text-white">{e.projectTitle}</div>
                      <div className="text-xs text-[#BFC9D9]">{e.clientName}</div>
                    </div>
                    <StatusPill label={e.stage} tone="blue" />
                  </Link>
                ))
              ) : (
                <div className="rounded border border-[#BFC9D9]/12 bg-[#05070D] p-6 text-center text-xs text-[#BFC9D9]">
                  No client enquiries yet.
                </div>
              )}
            </div>
          </div>

          <div className="ravs-panel rounded-xl p-5">
            <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-white">
              <Bell className="h-4 w-4 text-[#00E5FF]" />
              Recent Executive & System Audit Trail
            </h2>
            <div className="mt-4 space-y-2">
              {data && data.recentAuditLogs.length > 0 ? (
                data.recentAuditLogs.slice(0, 7).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-2.5 rounded border border-[#BFC9D9]/10 bg-[#05070D] p-2.5 text-xs"
                  >
                    {log.action.includes("fail") ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[#E2E8F0]">{log.summary}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-[#BFC9D9]/70">
                        {log.actorName} ({log.actorRole}) · {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded border border-[#BFC9D9]/12 bg-[#05070D] p-6 text-center text-xs text-[#BFC9D9]">
                  Audit trail will record executive actions and incoming submissions automatically.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
