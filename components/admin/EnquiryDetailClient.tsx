"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Archive, Briefcase, FileSpreadsheet, Send } from "lucide-react";
import { ENQUIRY_STAGES, OFFICIAL_EXECUTIVES } from "@/config/company";
import type {
  AuditLogRecord,
  AuthenticatedExecutive,
  EnquiryRecord,
  EnquiryStage,
  ExecutiveProfile,
  InternalNoteRecord,
  MessageRecord,
  NotificationJobRecord,
  PriorityLevel,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

export default function EnquiryDetailClient({
  executive,
  enquiryId,
}: {
  executive: AuthenticatedExecutive;
  enquiryId: string;
}) {
  const [data, setData] = useState<{
    enquiry: EnquiryRecord;
    messages: MessageRecord[];
    internalNotes: InternalNoteRecord[];
    notificationJobs: NotificationJobRecord[];
    auditLogs: AuditLogRecord[];
  } | null>(null);
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const [coFounders, setCoFounders] = useState<ExecutiveProfile[]>(OFFICIAL_EXECUTIVES);

  const load = useCallback(async () => {
    const [res, leadRes] = await Promise.all([
      fetch(`/api/admin/enquiries/${enquiryId}`),
      fetch("/api/public/leadership"),
    ]);
    if (res.ok) setData(await res.json());
    if (leadRes.ok) {
      const leadData = await leadRes.json();
      if (Array.isArray(leadData.executives) && leadData.executives.length > 0) {
        setCoFounders(leadData.executives);
      }
    }
  }, [enquiryId]);

  useEffect(() => {
    load();
  }, [load]);

  const patchEnquiry = async (body: Record<string, unknown>) => {
    await fetch(`/api/admin/enquiries/${enquiryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    await fetch(`/api/admin/enquiries/${enquiryId}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: reply.trim() }),
    });
    setReply("");
    await load();
  };

  const convertToProject = async () => {
    if (!data) return;
    const e = data.enquiry;
    const today = new Date().toISOString().slice(0, 10);
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enquiryId: e.id,
        clientName: e.clientName,
        title: e.projectTitle,
        description: e.description,
        category: e.category,
        owner: `${executive.name} (${executive.role})`,
        teamMembers: ["RAMKRISHNAMOORTHY KR", "SARVESH R"],
        startDate: today,
        deliveryDate: e.expectedDeadline || today,
        agreedBudgetInr: 0,
      }),
    });
    if (res.ok) {
      await load();
      alert("Enquiry converted into an internal project in RAVS COMMAND Projects.");
    }
  };

  return (
    <AdminShell
      executive={executive}
      title={data ? `Enquiry ${data.enquiry.referenceId}` : "Enquiry Record"}
      subtitle={data?.enquiry.projectTitle}
    >
      <div className="mb-4">
        <Link
          href="/admin/enquiries"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#00E5FF] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to CRM
        </Link>
      </div>

      {data ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="ravs-panel rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusPill label={data.enquiry.stage} tone="cyan" />
                <div className="flex gap-2">
                  <Link
                    href={`/admin/quotations?enquiryId=${data.enquiry.id}`}
                    className="inline-flex items-center gap-1.5 rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1.5 font-mono text-[11px] text-[#00E5FF]"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Create Quotation
                  </Link>
                  <button
                    type="button"
                    onClick={convertToProject}
                    className="inline-flex items-center gap-1.5 rounded bg-[#2563EB] px-3 py-1.5 font-mono text-[11px] text-white"
                  >
                    <Briefcase className="h-3.5 w-3.5" /> Convert to Project
                  </button>
                </div>
              </div>

              <h2 className="mt-4 font-display text-2xl font-semibold text-white">
                {data.enquiry.projectTitle}
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#E2E8F0]">
                {data.enquiry.description}
              </p>

              <dl className="mt-6 grid gap-3 border-t border-[#BFC9D9]/12 pt-4 text-xs sm:grid-cols-2">
                <div><dt className="text-[#BFC9D9]">Client</dt><dd className="text-white font-medium">{data.enquiry.clientName}</dd></div>
                <div><dt className="text-[#BFC9D9]">Email</dt><dd className="text-white">{data.enquiry.clientEmail}</dd></div>
                <div><dt className="text-[#BFC9D9]">Phone</dt><dd className="text-white">{data.enquiry.clientPhone || "Not provided"}</dd></div>
                <div><dt className="text-[#BFC9D9]">Organization</dt><dd className="text-white">{data.enquiry.organization || "N/A"}</dd></div>
                <div><dt className="text-[#BFC9D9]">Category</dt><dd className="text-white">{data.enquiry.category}</dd></div>
                <div><dt className="text-[#BFC9D9]">Assigned Co-Founder</dt><dd className="text-[#00E5FF] font-medium">{data.enquiry.assignedExecutiveName || "Unassigned"}</dd></div>
                <div><dt className="text-[#BFC9D9]">Estimated Budget (INR)</dt><dd className="text-white">{data.enquiry.estimatedBudgetInr}</dd></div>
                <div><dt className="text-[#BFC9D9]">Expected Deadline</dt><dd className="text-white">{data.enquiry.expectedDeadline || "Flexible"}</dd></div>
                <div><dt className="text-[#BFC9D9]">Submitted On</dt><dd className="text-white">{new Date(data.enquiry.createdAt).toLocaleString()}</dd></div>
                {data.enquiry.hardwareRequirements ? (
                  <div className="sm:col-span-2"><dt className="text-[#BFC9D9]">Hardware Requirements</dt><dd className="text-white">{data.enquiry.hardwareRequirements}</dd></div>
                ) : null}
                {data.enquiry.softwareRequirements ? (
                  <div className="sm:col-span-2"><dt className="text-[#BFC9D9]">Software Requirements</dt><dd className="text-white">{data.enquiry.softwareRequirements}</dd></div>
                ) : null}
              </dl>
            </div>

            {/* Conversation */}
            <div className="ravs-panel rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-white">
                Shared Client Conversation
              </h3>
              <div className="mt-4 space-y-2.5">
                {data.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-3 text-xs ${
                      m.senderType === "executive"
                        ? "border-[#00E5FF]/35 bg-[#00E5FF]/10 text-white"
                        : "border-[#BFC9D9]/15 bg-[#05070D] text-[#E2E8F0]"
                    }`}
                  >
                    <div className="flex justify-between font-mono text-[10px] text-[#00E5FF]">
                      <span>{m.senderName} {m.senderRole ? `(${m.senderRole})` : ""}</span>
                      <span className="text-[#BFC9D9]/70">{new Date(m.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendReply} className="mt-4 flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write executive reply..."
                  className="flex-1 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Reply
                </button>
              </form>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            {/* CRM Pipeline Controls */}
            <div className="ravs-panel rounded-xl p-5 space-y-3 text-xs">
              <h3 className="font-display text-base font-semibold text-white">
                CRM Pipeline Controls
              </h3>
              <div>
                <label className="block font-mono text-[11px] text-[#BFC9D9]">Stage</label>
                <select
                  value={data.enquiry.stage}
                  onChange={(e) =>
                    patchEnquiry({ stage: e.target.value as EnquiryStage })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                >
                  {ENQUIRY_STAGES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] text-[#BFC9D9]">Priority</label>
                <select
                  value={data.enquiry.priority}
                  onChange={(e) =>
                    patchEnquiry({ priority: e.target.value as PriorityLevel })
                  }
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                >
                  {(["Low", "Medium", "High", "Urgent"] as const).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] text-[#BFC9D9]">Assigned Co-Founder</label>
                <select
                  value={data.enquiry.assignedExecutiveId || ""}
                  onChange={(e) => {
                    const selectedExec = coFounders.find((c) => c.id === e.target.value);
                    patchEnquiry({
                      assignedExecutiveId: selectedExec ? selectedExec.id : null,
                      assignedExecutiveName: selectedExec ? selectedExec.name : null,
                    });
                  }}
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                >
                  <option value="">Unassigned</option>
                  {coFounders.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.roleCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] text-[#BFC9D9]">Follow-Up Date</label>
                <input
                  type="date"
                  value={data.enquiry.followUpDate || ""}
                  onChange={(e) => patchEnquiry({ followUpDate: e.target.value || null })}
                  className="mt-1 w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
                />
              </div>
              {data.enquiry.stage !== "Archived" ? (
                <button
                  type="button"
                  onClick={() => patchEnquiry({ stage: "Archived" })}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-[#BFC9D9]/25 bg-[#05070D] px-3 py-2 font-mono text-[11px] text-[#BFC9D9] transition hover:border-amber-400/50 hover:text-amber-300"
                >
                  <Archive className="h-3.5 w-3.5" /> Archive Enquiry
                </button>
              ) : null}
            </div>

            {/* Notification Jobs for this Enquiry */}
            <div className="ravs-panel rounded-xl p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Email Notification Dispatch
              </h3>
              <div className="mt-3 space-y-2">
                {data.notificationJobs.map((j) => (
                  <div
                    key={j.id}
                    className="flex items-center justify-between rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2.5 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">{j.recipientLabel}</div>
                      <div className="font-mono text-[10px] text-[#BFC9D9]">
                        {j.recipientMasked} · {j.provider}
                      </div>
                    </div>
                    <StatusPill
                      label={j.state}
                      tone={j.state === "failed" ? "rose" : "cyan"}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Internal Notes */}
            <div className="ravs-panel rounded-xl p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Internal Notes
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!note.trim()) return;
                  patchEnquiry({ internalNote: note.trim() });
                  setNote("");
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add private note..."
                  className="flex-1 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-2 font-mono text-xs text-[#00E5FF]"
                >
                  Add
                </button>
              </form>
              <div className="mt-3 space-y-2">
                {data.internalNotes.map((n) => (
                  <div key={n.id} className="rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2.5 text-xs">
                    <div className="font-mono text-[10px] text-amber-300">
                      {n.authorName} ({n.authorRole})
                    </div>
                    <p className="mt-1 text-[#E2E8F0]">{n.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="ravs-panel rounded-xl p-8 font-mono text-xs text-[#00E5FF]">
          Loading enquiry details...
        </div>
      )}
    </AdminShell>
  );
}
