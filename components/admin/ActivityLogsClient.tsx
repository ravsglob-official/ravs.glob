"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, ShieldCheck } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";
import type { AuditLogRecord, AuthenticatedExecutive } from "@/types";

export default function ActivityLogsClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [q, setQ] = useState("");
  const [actionPrefix, setActionPrefix] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (actionPrefix !== "ALL") params.set("action", actionPrefix);
      const res = await fetch(`/api/admin/activity-logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, [q, actionPrefix]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell
      executive={executive}
      title="Administrative Activity Logs"
      subtitle="Tamper-protected audit trail across authentication, user management, enquiries and leadership updates."
    >
      <div className="space-y-5">
        <div className="ravs-panel flex flex-wrap items-center gap-3 rounded-xl p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BFC9D9]/60" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search actor, action, entity or summary..."
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] py-2 pl-9 pr-3 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <select
            value={actionPrefix}
            onChange={(e) => setActionPrefix(e.target.value)}
            className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Event Categories</option>
            <option value="auth.">Authentication Events</option>
            <option value="user.">User Management</option>
            <option value="enquiry.">Enquiry Operations</option>
            <option value="leadership.">Leadership Synchronization</option>
            <option value="settings.">Settings</option>
          </select>

          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-2 font-mono text-[11px] text-[#00E5FF]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#BFC9D9]">
          <ShieldCheck className="h-4 w-4 text-[#00E5FF]" />
          Audit logs are read-only and never store plaintext passwords, session tokens, or secrets.
        </div>

        <div className="ravs-panel overflow-x-auto rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#BFC9D9]/12 bg-[#05070D] font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Authorized User</th>
                <th className="px-4 py-3">Affected Record</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#BFC9D9]/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center font-mono text-[#00E5FF]">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#BFC9D9]">
                    No audit log entries match the current filters.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#0B1220]/70">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#BFC9D9]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#00E5FF]">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{log.actorName}</div>
                      <div className="font-mono text-[10px] text-[#BFC9D9]">
                        {log.actorRole}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#BFC9D9]">
                      {log.entityType}:{log.entityId.slice(0, 14)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        label={log.result || "SUCCESS"}
                        tone={
                          log.result === "FAILURE" || log.result === "DENIED"
                            ? "rose"
                            : "emerald"
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-[#E2E8F0]">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
