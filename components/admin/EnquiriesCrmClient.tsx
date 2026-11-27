"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Kanban, Search, Table as TableIcon } from "lucide-react";
import { ENQUIRY_CATEGORIES, ENQUIRY_STAGES } from "@/config/company";
import type {
  AuthenticatedExecutive,
  EnquiryRecord,
  EnquiryStage,
  PriorityLevel,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

export default function EnquiriesCrmClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [q, setQ] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (stageFilter !== "ALL") params.set("stage", stageFilter);
    if (category !== "ALL") params.set("category", category);
    if (priority !== "ALL") params.set("priority", priority);
    const res = await fetch(`/api/admin/enquiries?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setEnquiries(data.enquiries);
    }
  }, [q, stageFilter, category, priority]);

  useEffect(() => {
    load();
  }, [load]);

  const updateEnquiry = async (
    id: string,
    patch: { stage?: EnquiryStage; priority?: PriorityLevel }
  ) => {
    await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await load();
  };

  const exportCsv = () => {
    const headers = [
      "Reference ID",
      "Client Name",
      "Email",
      "Organization",
      "Category",
      "Project Title",
      "Budget (INR)",
      "Stage",
      "Priority",
      "Assigned",
      "Created At",
    ];
    const rows = enquiries.map((e) => [
      e.referenceId,
      e.clientName,
      e.clientEmail,
      e.organization,
      e.category,
      e.projectTitle,
      e.estimatedBudgetInr,
      e.stage,
      e.priority,
      e.assignedExecutiveName || "Unassigned",
      e.createdAt,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ravs-tech-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      executive={executive}
      title="Client Relationship Management (CRM)"
      subtitle="12-stage enquiry pipeline with drag-and-drop Kanban, detailed table, filters and CSV export."
    >
      <div className="space-y-5">
        {/* Controls */}
        <div className="ravs-panel flex flex-wrap items-center gap-3 rounded-xl p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#BFC9D9]/60" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search reference, client, project..."
              className="w-full rounded border border-[#BFC9D9]/20 bg-[#05070D] py-2 pl-9 pr-3 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Statuses</option>
            {ENQUIRY_STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Categories</option>
            {ENQUIRY_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Priorities</option>
            {(["Low", "Medium", "High", "Urgent"] as const).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <div className="flex rounded border border-[#BFC9D9]/20 bg-[#05070D] p-0.5">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 font-mono text-[11px] ${
                view === "kanban" ? "bg-[#2563EB] text-white" : "text-[#BFC9D9]"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 font-mono text-[11px] ${
                view === "table" ? "bg-[#2563EB] text-white" : "text-[#BFC9D9]"
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" /> Table
            </button>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-2 font-mono text-[11px] text-[#00E5FF] hover:bg-[#00E5FF]/20"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        {/* Kanban View */}
        {view === "kanban" ? (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {ENQUIRY_STAGES.map((stage) => {
              const items = enquiries.filter((e) => e.stage === stage);
              return (
                <div
                  key={stage}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedId) {
                      updateEnquiry(draggedId, { stage });
                      setDraggedId(null);
                    }
                  }}
                  className="ravs-panel flex w-72 shrink-0 flex-col rounded-xl p-3"
                >
                  <div className="flex items-center justify-between border-b border-[#BFC9D9]/12 pb-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#00E5FF]">
                      {stage}
                    </span>
                    <span className="rounded bg-[#05070D] px-2 py-0.5 font-mono text-[10px] text-[#BFC9D9]">
                      {items.length}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 min-h-[120px]">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedId(item.id)}
                        className="cursor-grab rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-3 hover:border-[#00E5FF]/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/admin/enquiries/${item.id}`}
                            className="font-mono text-[10px] text-[#00E5FF] hover:underline"
                          >
                            {item.referenceId}
                          </Link>
                          <StatusPill
                            label={item.priority}
                            tone={
                              item.priority === "Urgent"
                                ? "rose"
                                : item.priority === "High"
                                  ? "amber"
                                  : "slate"
                            }
                          />
                        </div>
                        <Link
                          href={`/admin/enquiries/${item.id}`}
                          className="mt-1.5 block text-xs font-semibold text-white hover:text-[#00E5FF]"
                        >
                          {item.projectTitle}
                        </Link>
                        <div className="mt-1 text-[11px] text-[#BFC9D9]">
                          {item.clientName} · {item.category}
                        </div>
                        <div className="mt-2">
                          <select
                            aria-label={`Change stage for ${item.referenceId}`}
                            value={item.stage}
                            onChange={(e) =>
                              updateEnquiry(item.id, {
                                stage: e.target.value as EnquiryStage,
                              })
                            }
                            className="w-full rounded border border-[#BFC9D9]/15 bg-[#0B1220] px-2 py-1 font-mono text-[10px] text-[#BFC9D9]"
                          >
                            {ENQUIRY_STAGES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="ravs-panel overflow-x-auto rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#BFC9D9]/12 bg-[#05070D] font-mono text-[10px] uppercase tracking-wider text-[#BFC9D9]">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Budget (INR)</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#BFC9D9]/10">
                {enquiries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[#BFC9D9]">
                      No enquiries recorded yet.
                    </td>
                  </tr>
                ) : (
                  enquiries.map((e) => (
                    <tr key={e.id} className="hover:bg-[#0B1220]/70">
                      <td className="px-4 py-3 font-mono text-[#00E5FF]">{e.referenceId}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{e.clientName}</div>
                        <div className="text-[11px] text-[#BFC9D9]">{e.clientEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-white">{e.projectTitle}</td>
                      <td className="px-4 py-3 text-[#BFC9D9]">{e.category}</td>
                      <td className="px-4 py-3">
                        <select
                          value={e.stage}
                          onChange={(ev) =>
                            updateEnquiry(e.id, { stage: ev.target.value as EnquiryStage })
                          }
                          className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2 py-1 text-xs text-white"
                        >
                          {ENQUIRY_STAGES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={e.priority}
                          onChange={(ev) =>
                            updateEnquiry(e.id, { priority: ev.target.value as PriorityLevel })
                          }
                          className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2 py-1 text-xs text-white"
                        >
                          {(["Low", "Medium", "High", "Urgent"] as const).map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-[#BFC9D9]">{e.estimatedBudgetInr}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/enquiries/${e.id}`}
                          className="font-mono text-[#00E5FF] hover:underline"
                        >
                          Inspect →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
