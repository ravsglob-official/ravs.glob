"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckSquare, Plus } from "lucide-react";
import { ENQUIRY_CATEGORIES } from "@/config/company";
import { formatInr } from "@/lib/security";
import { calculateProjectProgress } from "@/services/business";
import type {
  AuthenticatedExecutive,
  EnquiryCategory,
  InternalProjectRecord,
  ProjectStatus,
  ProjectTask,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

export default function ProjectsAdminClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [projects, setProjects] = useState<InternalProjectRecord[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    clientName: "",
    title: "",
    category: ENQUIRY_CATEGORIES[0] as EnquiryCategory,
    startDate: new Date().toISOString().slice(0, 10),
    deliveryDate: "2026-12-31",
    agreedBudgetInr: 50000,
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/projects");
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects);
      setTasks(data.tasks);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        owner: `${executive.name} (${executive.role})`,
        teamMembers: ["RAMKRISHNAMOORTHY KR", "SARVESH R"],
      }),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm({
        clientName: "",
        title: "",
        category: ENQUIRY_CATEGORIES[0],
        startDate: new Date().toISOString().slice(0, 10),
        deliveryDate: "2026-12-31",
        agreedBudgetInr: 50000,
      });
      await load();
    }
  };

  const toggleMilestone = async (project: InternalProjectRecord, milestoneId: string) => {
    const updatedMilestones = project.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestones: updatedMilestones }),
    });
    await load();
  };

  const updateStatus = async (projectId: string, status: ProjectStatus) => {
    await fetch(`/api/admin/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  return (
    <AdminShell
      executive={executive}
      title="Internal Project Management"
      subtitle="Progress is calculated strictly from actual completed milestone weights or tasks — never invented."
    >
      <div className="space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" /> New Internal Project
          </button>
        </div>

        {showCreate ? (
          <form
            onSubmit={createProject}
            className="ravs-panel grid gap-3 rounded-xl p-5 sm:grid-cols-3 text-xs"
          >
            <input
              required
              placeholder="Client Name *"
              value={form.clientName}
              onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <input
              required
              placeholder="Project Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as EnquiryCategory })
              }
              className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            >
              {ENQUIRY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <input
              type="date"
              value={form.deliveryDate}
              onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
              className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
            />
            <input
              type="number"
              min={0}
              value={form.agreedBudgetInr}
              onChange={(e) =>
                setForm({ ...form, agreedBudgetInr: Number(e.target.value) || 0 })
              }
              placeholder="Agreed Budget (INR)"
              className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 font-mono text-white"
            />
            <button
              type="submit"
              className="sm:col-span-3 rounded bg-[#2563EB] py-2 font-semibold text-white"
            >
              Create Internal Project
            </button>
          </form>
        ) : null}

        {projects.length === 0 ? (
          <div className="ravs-panel rounded-xl p-10 text-center text-xs text-[#BFC9D9]">
            No internal projects recorded yet. Convert a confirmed enquiry or create a project above.
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {projects.map((project) => {
              const progress = calculateProjectProgress(project, tasks);
              return (
                <div key={project.id} className="ravs-panel rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[11px] text-[#00E5FF]">
                        {project.projectCode} · {project.category}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-white">
                        {project.title}
                      </h3>
                      <div className="text-xs text-[#BFC9D9]">
                        Client: {project.clientName} · Delivery: {project.deliveryDate}
                      </div>
                    </div>
                    <select
                      value={project.status}
                      onChange={(e) =>
                        updateStatus(project.id, e.target.value as ProjectStatus)
                      }
                      className="rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-1 text-xs text-white"
                    >
                      {(["Concept", "Research", "Under Development", "Prototype", "Testing", "Completed"] as const).map(
                        (s) => (
                          <option key={s} value={s}>{s}</option>
                        )
                      )}
                    </select>
                  </div>

                  {/* Honest Calculated Progress */}
                  <div>
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-[#BFC9D9]">
                        Progress (Basis: {progress.basis})
                      </span>
                      <span className="text-[#00E5FF]">{progress.percentage}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#05070D]">
                      <div
                        className="h-full bg-gradient-to-r from-[#2563EB] to-[#00E5FF]"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2.5">
                      <span className="text-[#BFC9D9]">Agreed Budget: </span>
                      <strong className="font-mono text-white">
                        {formatInr(project.agreedBudgetInr)}
                      </strong>
                    </div>
                    <div className="rounded border border-[#BFC9D9]/12 bg-[#05070D] p-2.5">
                      <span className="text-[#BFC9D9]">Recorded Expenses: </span>
                      <strong className="font-mono text-white">
                        {formatInr(project.actualExpensesInr)}
                      </strong>
                    </div>
                  </div>

                  {/* Interactive Weighted Milestones */}
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#00E5FF]">
                      <CheckSquare className="h-3.5 w-3.5" /> Weighted Milestones
                    </div>
                    <div className="space-y-1.5">
                      {project.milestones.map((m) => (
                        <label
                          key={m.id}
                          className="flex cursor-pointer items-center justify-between rounded border border-[#BFC9D9]/12 bg-[#05070D] px-3 py-2 text-xs"
                        >
                          <span className="flex items-center gap-2 text-white">
                            <input
                              type="checkbox"
                              checked={m.completed}
                              onChange={() => toggleMilestone(project, m.id)}
                              className="accent-[#00E5FF]"
                            />
                            <span className={m.completed ? "line-through text-[#BFC9D9]" : ""}>
                              {m.title}
                            </span>
                          </span>
                          <StatusPill label={`${m.weight}%`} tone={m.completed ? "emerald" : "slate"} />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
