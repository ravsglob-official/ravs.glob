import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  getDatabase,
  isSupabaseServiceConfigured,
  mutateDatabase,
} from "@/lib/database/store";
import {
  createTaskInSupabase,
  updateTaskInSupabase,
} from "@/lib/database/supabase-repo";
import type { ProjectTask } from "@/types";

const createTaskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).default(""),
  assignee: z.string().trim().min(2),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
  dueDate: z.string().min(4),
});

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  return NextResponse.json({ tasks: db.tasks, projects: db.projects });
}

export async function POST(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task details." }, { status: 400 });
  }

  const created = isSupabaseServiceConfigured()
    ? await createTaskInSupabase(parsed.data, executive)
    : mutateDatabase((state) => {
    const project = state.projects.find((p) => p.id === parsed.data.projectId);
    const now = new Date().toISOString();
    const task: ProjectTask = {
      id: generateId(),
      projectId: parsed.data.projectId,
      projectTitle: project?.title || "General Engineering",
      title: parsed.data.title,
      description: parsed.data.description,
      assignee: parsed.data.assignee,
      status: "Backlog",
      priority: parsed.data.priority,
      dueDate: parsed.data.dueDate,
      createdAt: now,
      updatedAt: now,
    };
    state.tasks.unshift(task);
    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "task.created",
      entityType: "task",
      entityId: task.id,
      summary: `Created task "${task.title}" assigned to ${task.assignee}.`,
    });
    return task;
  });

  return NextResponse.json({ task: created }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const { executive, errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  let body: { id?: string; status?: ProjectTask["status"]; priority?: ProjectTask["priority"] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: "Task id is required." }, { status: 400 });
  }

  const updated = isSupabaseServiceConfigured()
    ? await updateTaskInSupabase(body.id, body, executive)
    : mutateDatabase((state) => {
    const task = state.tasks.find((t) => t.id === body.id);
    if (!task) return null;
    if (body.status) task.status = body.status;
    if (body.priority) task.priority = body.priority;
    task.updatedAt = new Date().toISOString();
    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "task.updated",
      entityType: "task",
      entityId: task.id,
      summary: `Moved task "${task.title}" to ${task.status}.`,
    });
    return task;
  });

  if (!updated) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  return NextResponse.json({ task: updated });
}
