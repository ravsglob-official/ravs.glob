import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireExecutive } from "@/lib/auth/guard";
import {
  appendAuditLog,
  generateId,
  getDatabase,
  isSupabaseServiceConfigured,
  mutateDatabase,
  nextProjectCode,
} from "@/lib/database/store";
import { createProjectInSupabase } from "@/lib/database/supabase-repo";
import { ENQUIRY_CATEGORIES } from "@/config/company";
import type { EnquiryCategory, InternalProjectRecord } from "@/types";

const createProjectSchema = z.object({
  enquiryId: z.string().nullable().optional(),
  clientName: z.string().trim().min(2),
  title: z.string().trim().min(3),
  description: z.string().trim().default(""),
  category: z.enum(ENQUIRY_CATEGORIES as [string, ...string[]]),
  owner: z.string().trim().min(2),
  teamMembers: z.array(z.string()).default([]),
  startDate: z.string().min(4),
  deliveryDate: z.string().min(4),
  agreedBudgetInr: z.number().nonnegative(),
  milestones: z
    .array(
      z.object({
        title: z.string().min(1),
        weight: z.number().min(0).max(100),
        dueDate: z.string().min(4),
      })
    )
    .optional(),
});

export async function GET() {
  const { errorResponse } = await requireExecutive();
  if (errorResponse) return errorResponse;

  const db = await getDatabase();
  return NextResponse.json({ projects: db.projects, tasks: db.tasks });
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

  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid project payload.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const project = isSupabaseServiceConfigured()
    ? await createProjectInSupabase(parsed.data, executive)
    : mutateDatabase((state) => {
    const now = new Date().toISOString();
    const projectCode = nextProjectCode(state);
    const defaultMilestones = parsed.data.milestones?.length
      ? parsed.data.milestones.map((m) => ({
          id: generateId(),
          title: m.title,
          weight: m.weight,
          completed: false,
          dueDate: m.dueDate,
        }))
      : [
          { id: generateId(), title: "Architecture & Component Spec", weight: 20, completed: false, dueDate: parsed.data.startDate },
          { id: generateId(), title: "Core Engineering & Hardware Build", weight: 40, completed: false, dueDate: parsed.data.deliveryDate },
          { id: generateId(), title: "Integration & Validation Testing", weight: 25, completed: false, dueDate: parsed.data.deliveryDate },
          { id: generateId(), title: "Handover & Documentation", weight: 15, completed: false, dueDate: parsed.data.deliveryDate },
        ];

    const record: InternalProjectRecord = {
      id: generateId(),
      projectCode,
      enquiryId: parsed.data.enquiryId ?? null,
      clientName: parsed.data.clientName,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category as EnquiryCategory,
      owner: parsed.data.owner,
      teamMembers: parsed.data.teamMembers,
      startDate: parsed.data.startDate,
      deliveryDate: parsed.data.deliveryDate,
      agreedBudgetInr: parsed.data.agreedBudgetInr,
      actualExpensesInr: 0,
      paymentStatus: "Unpaid",
      status: "Under Development",
      milestones: defaultMilestones,
      procurementItems: [],
      testingChecklist: [
        { item: "Functional requirements verified", passed: false },
        { item: "Security and edge-case checks passed", passed: false },
        { item: "Client handover documentation prepared", passed: false },
      ],
      deliveryReadiness: false,
      risks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    };

    state.projects.unshift(record);

    if (parsed.data.enquiryId) {
      const enquiry = state.enquiries.find((e) => e.id === parsed.data.enquiryId);
      if (enquiry) {
        enquiry.stage = "In Progress";
        enquiry.updatedAt = now;
      }
    }

    appendAuditLog(state, {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "project.created",
      entityType: "project",
      entityId: record.id,
      summary: `Converted/created internal project ${projectCode}: ${record.title}.`,
    });

    return record;
  });

  return NextResponse.json({ project }, { status: 201 });
}
