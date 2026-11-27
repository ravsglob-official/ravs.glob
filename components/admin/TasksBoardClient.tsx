"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import type {
  AuthenticatedExecutive,
  InternalProjectRecord,
  PriorityLevel,
  ProjectTask,
} from "@/types";
import AdminShell from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui/Primitives";

const TASK_COLS: ProjectTask["status"][] = ["Backlog", "In Progress", "Review", "Done"];

export default function TasksBoardClient({
  executive,
}: {
  executive: AuthenticatedExecutive;
}) {
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [projects, setProjects] = useState<InternalProjectRecord[]>([]);
  const [form, setForm] = useState({
    projectId: "general",
    title: "",
    assignee: executive.name,
    priority: "Medium" as PriorityLevel,
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/tasks");
    if (res.ok) {
      const data = await res.json();
      setTasks(data.tasks);
      setProjects(data.projects);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await fetch("/api/admin/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ ...form, title: "" });
    await load();
  };

  const moveTask = async (id: string, status: ProjectTask["status"]) => {
    await fetch("/api/admin/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  };

  return (
    <AdminShell
      executive={executive}
      title="Task Management Board"
      subtitle="Kanban execution board linked to internal engineering projects."
    >
      <div className="space-y-5">
        <form
          onSubmit={addTask}
          className="ravs-panel grid gap-2.5 rounded-xl p-4 sm:grid-cols-12 text-xs"
        >
          <input
            required
            placeholder="New engineering task title..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="sm:col-span-4 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-3 py-2 text-white"
          />
          <select
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            className="sm:col-span-3 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-2 text-white"
          >
            <option value="general">General Engineering</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
          <input
            value={form.assignee}
            onChange={(e) => setForm({ ...form, assignee: e.target.value })}
            placeholder="Assignee"
            className="sm:col-span-2 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-2 text-white"
          />
          <input
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            className="sm:col-span-2 rounded border border-[#BFC9D9]/20 bg-[#05070D] px-2.5 py-2 text-white"
          />
          <button
            type="submit"
            className="sm:col-span-1 inline-flex items-center justify-center gap-1 rounded bg-[#2563EB] py-2 font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TASK_COLS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="ravs-panel rounded-xl p-3">
                <div className="flex items-center justify-between border-b border-[#BFC9D9]/12 pb-2 font-mono text-xs text-[#00E5FF]">
                  <span>{col}</span>
                  <span>{colTasks.length}</span>
                </div>
                <div className="mt-3 space-y-2.5 min-h-[140px]">
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-lg border border-[#BFC9D9]/15 bg-[#05070D] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-[#00E5FF]">
                          {t.projectTitle}
                        </span>
                        <StatusPill label={t.priority} tone="slate" />
                      </div>
                      <div className="mt-1.5 font-medium text-white">{t.title}</div>
                      <div className="mt-1 text-[11px] text-[#BFC9D9]">
                        {t.assignee} · Due {t.dueDate}
                      </div>
                      <select
                        value={t.status}
                        onChange={(e) =>
                          moveTask(t.id, e.target.value as ProjectTask["status"])
                        }
                        className="mt-2 w-full rounded border border-[#BFC9D9]/15 bg-[#0B1220] px-2 py-1 font-mono text-[10px] text-[#BFC9D9]"
                      >
                        {TASK_COLS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
