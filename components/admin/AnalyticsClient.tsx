"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AuthenticatedExecutive } from "@/types";
import AdminShell from "@/components/admin/AdminShell";

export default function AnalyticsClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [data, setData] = useState<{
    enquiriesByStage: { stage: string; count: number }[];
    enquiriesByCategory: { category: string; count: number }[];
    projectStatusDistribution: { status: string; count: number }[];
    notificationStates: Record<string, number>;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  const notifChart = data
    ? Object.entries(data.notificationStates).map(([state, count]) => ({
        state,
        count,
      }))
    : [];

  return (
    <AdminShell
      executive={executive}
      title="Operational Analytics"
      subtitle="Database-derived pipeline, project and notification delivery distributions."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="ravs-panel rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Enquiry Funnel by Stage
          </h2>
          <div className="mt-4 h-64">
            {data && data.enquiriesByStage.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.enquiriesByStage}>
                  <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" />
                  <XAxis dataKey="stage" stroke="#94A3B8" fontSize={10} />
                  <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: "#0B1220", borderColor: "#1E293B" }} />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#BFC9D9]">
                No enquiry records available yet.
              </div>
            )}
          </div>
        </div>

        <div className="ravs-panel rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Notification Outbox States
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={notifChart}>
                <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" />
                <XAxis dataKey="state" stroke="#94A3B8" fontSize={10} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: "#0B1220", borderColor: "#1E293B" }} />
                <Bar dataKey="count" fill="#00E5FF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
