"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import type {
  AuthenticatedExecutive,
  NotificationAttemptRecord,
  NotificationJobRecord,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

interface NotificationsPayload {
  mode: string;
  providers: {
    whatsappCloudApi: { configured: boolean; status: string };
    companyEmail: { configured: boolean; status: string };
  };
  jobs: NotificationJobRecord[];
  attempts: NotificationAttemptRecord[];
}

export default function NotificationsClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [data, setData] = useState<NotificationsPayload | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/notifications");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const retryJob = async (id: string) => {
    setRetryingId(id);
    try {
      await fetch(`/api/admin/notifications/${id}/retry`, { method: "POST" });
      await load();
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <AdminShell
      executive={executive}
      title="Notification Centre"
      subtitle="Independent durable outbox tracking for CEO WhatsApp, CTO WhatsApp and Official Company Email."
    >
      <div className="space-y-6">
        {data ? (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="ravs-panel rounded-lg p-4 text-xs">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
                Operational Mode
              </div>
              <div className="mt-1 font-display text-lg font-bold text-[#00E5FF]">
                {data.mode.toUpperCase()}
              </div>
              <p className="mt-1 text-[11px] text-[#BFC9D9]">
                Local mode simulates dispatches safely and never claims live WhatsApp/email delivery.
              </p>
            </div>
            <div className="ravs-panel rounded-lg p-4 text-xs">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
                Meta WhatsApp Business Cloud API
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-medium text-white">
                {data.providers.whatsappCloudApi.configured ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                )}
                {data.providers.whatsappCloudApi.status}
              </div>
            </div>
            <div className="ravs-panel rounded-lg p-4 text-xs">
              <div className="font-mono text-[10px] uppercase text-[#BFC9D9]">
                Official Company Email Provider
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-medium text-white">
                {data.providers.companyEmail.configured ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                )}
                {data.providers.companyEmail.status}
              </div>
            </div>
          </div>
        ) : null}

        <div className="ravs-panel overflow-x-auto rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#BFC9D9]/12 bg-[#05070D] font-mono text-[10px] uppercase text-[#BFC9D9]">
              <tr>
                <th className="px-4 py-3">Enquiry Ref</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Provider / Mode</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Attempts</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#BFC9D9]/10">
              {!data || data.jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#BFC9D9]">
                    No notification jobs in outbox yet.
                  </td>
                </tr>
              ) : (
                data.jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-[#0B1220]/70">
                    <td className="px-4 py-3 font-mono text-[#00E5FF]">{job.referenceId}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{job.recipientLabel}</div>
                      <div className="font-mono text-[10px] text-[#BFC9D9]">{job.recipientMasked}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#BFC9D9]">
                      {job.provider} ({job.mode})
                    </td>
                    <td className="px-4 py-3">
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
                      {job.lastError ? (
                        <div className="mt-1 max-w-xs text-[10px] text-rose-300">
                          {job.lastError}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-white">
                      {job.attemptCount}/{job.maxAttempts}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={retryingId === job.id}
                        onClick={() => retryJob(job.id)}
                        className="inline-flex items-center gap-1 rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-2.5 py-1 font-mono text-[11px] text-[#00E5FF] hover:bg-[#00E5FF]/20 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${retryingId === job.id ? "animate-spin" : ""}`}
                        />
                        Retry
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Attempt Log */}
        {data && data.attempts.length > 0 ? (
          <div className="ravs-panel rounded-xl p-5">
            <h2 className="font-display text-sm font-semibold text-white">
              Recent Dispatch Attempts & Verified Webhooks
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              {data.attempts.slice(0, 12).map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#BFC9D9]/10 bg-[#05070D] px-3 py-2"
                >
                  <div>
                    <span className="font-mono text-[#00E5FF]">Attempt #{a.attemptNumber}</span>{" "}
                    <span className="text-white">{a.provider}</span> —{" "}
                    <span className="text-[#BFC9D9]">{a.responseSummary}</span>
                  </div>
                  <StatusPill
                    label={a.status}
                    tone={a.status === "failed" ? "rose" : a.status === "simulated" ? "amber" : "emerald"}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
