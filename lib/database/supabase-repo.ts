import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_COMPANY_SETTINGS,
  OFFICIAL_EXECUTIVES,
} from "@/config/company";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import {
  buildEnquiryEmailSubject,
  getActiveEmailProviderName,
  getCompanyNotificationEmail,
} from "@/lib/email/client";
import { maskEmail, safeEqual, sha256 } from "@/lib/security";
import { calculateQuotationTotals } from "@/services/business";
import type {
  AuditLogRecord,
  AuthenticatedExecutive,
  ClientRecord,
  CompanySettingsRecord,
  ConversationRecord,
  EnquiryCategory,
  EnquiryRecord,
  EnquiryStage,
  ExecutiveProfile,
  ExpenseRecord,
  InternalNoteRecord,
  InternalProjectRecord,
  MessageRecord,
  NotificationAttemptRecord,
  NotificationJobRecord,
  NotificationState,
  OperationalMode,
  PaymentRecord,
  PriorityLevel,
  ProjectMilestone,
  ProjectStatus,
  ProjectTask,
  PublicProject,
  PublishStatus,
  QuotationItem,
  QuotationRecord,
  SolutionCategory,
} from "@/types";
import {
  generateId,
  getSupabaseAdminClient,
  type LocalDatabaseState,
} from "./store";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GENERAL_PROJECT_CODE = "RAVS-PRJ-GENERAL";

function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

function requireClient(): SupabaseClient {
  const sb = getSupabaseAdminClient();
  if (!sb) {
    throw new Error("Supabase service client is not configured.");
  }
  return sb;
}

function assertNoError(
  error: { message: string } | null,
  context: string
): void {
  if (error) {
    throw new Error(`Supabase error (${context}): ${error.message}`);
  }
}

let seedPromise: Promise<void> | null = null;

async function runSeedCheck(sb: SupabaseClient): Promise<void> {
  const [execRes, projRes, svcRes, cfgRes] = await Promise.all([
    sb.from("executive_profiles").select("id").limit(1),
    sb.from("public_projects").select("id").limit(1),
    sb.from("services").select("id").limit(1),
    sb.from("company_settings").select("id").eq("singleton_key", "primary").limit(1),
  ]);

  assertNoError(execRes.error, "seed:executive_profiles");
  assertNoError(projRes.error, "seed:public_projects");
  assertNoError(svcRes.error, "seed:services");
  assertNoError(cfgRes.error, "seed:company_settings");

  if (!execRes.data?.length) {
    const { error } = await sb.from("executive_profiles").upsert(
      OFFICIAL_EXECUTIVES.map((e) => ({
        slug: e.slug,
        full_name: e.name,
        initials: e.initials,
        role_code: e.roleCode,
        designation: e.designation,
        department: e.department,
        title_approval_pending: e.titleApprovalPending,
        dashboard_access: e.dashboardAccess,
        responsibilities: e.responsibilities,
      })),
      { onConflict: "slug" }
    );
    assertNoError(error, "seed:insert_executives");
  }

  if (!projRes.data?.length) {
    const { error } = await sb.from("public_projects").upsert(
      PUBLIC_PROJECTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        tagline: p.tagline,
        description: p.description,
        problem_statement: p.problemStatement,
        proposed_solution: p.proposedSolution,
        technology_domains: p.technologyDomains,
        technology_stack: p.technologyStack,
        architecture: p.architecture,
        status: p.status,
        publish_status: p.publishStatus,
        application_areas: p.applicationAreas,
        future_improvements: p.futureImprovements,
        disclaimer: p.disclaimer ?? null,
      })),
      { onConflict: "slug" }
    );
    assertNoError(error, "seed:insert_public_projects");
  }

  if (!svcRes.data?.length) {
    const { error } = await sb.from("services").upsert(
      SOLUTION_CATEGORIES.map((s) => ({
        slug: s.slug,
        title: s.title,
        summary: s.summary,
        detailed_explanation: s.detailedExplanation,
        offerings: s.offerings,
        applications: s.applications,
        technologies: s.technologies,
        disclaimer: s.disclaimer ?? null,
        publish_status: s.status,
      })),
      { onConflict: "slug" }
    );
    assertNoError(error, "seed:insert_services");
  }

  if (!cfgRes.data?.length) {
    const { error } = await sb.from("company_settings").upsert(
      {
        singleton_key: "primary",
        company_name: DEFAULT_COMPANY_SETTINGS.companyName,
        primary_tagline: DEFAULT_COMPANY_SETTINGS.primaryTagline,
        secondary_tagline: DEFAULT_COMPANY_SETTINGS.secondaryTagline,
        philosophy: DEFAULT_COMPANY_SETTINGS.philosophy,
        description: DEFAULT_COMPANY_SETTINGS.description,
        location: DEFAULT_COMPANY_SETTINGS.location,
        public_email: DEFAULT_COMPANY_SETTINGS.publicEmail,
        announcements: DEFAULT_COMPANY_SETTINGS.announcements,
        faqs: DEFAULT_COMPANY_SETTINGS.faqs,
      },
      { onConflict: "singleton_key" }
    );
    assertNoError(error, "seed:insert_company_settings");
  }
}

async function ensureSeedData(sb: SupabaseClient): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedCheck(sb).catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

// ---------------------------------------------------------------------------
// Row Mappers (PostgreSQL snake_case -> Application camelCase)
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPublicProjectRow(row: any): PublicProject {
  const fallback = PUBLIC_PROJECTS.find((p) => p.slug === row.slug);
  return {
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    problemStatement: row.problem_statement,
    proposedSolution: row.proposed_solution,
    technologyDomains: Array.isArray(row.technology_domains) ? row.technology_domains : [],
    technologyStack: Array.isArray(row.technology_stack) ? row.technology_stack : [],
    architecture: Array.isArray(row.architecture) ? row.architecture : [],
    status: row.status as ProjectStatus,
    publishStatus: row.publish_status as PublishStatus,
    applicationAreas: Array.isArray(row.application_areas) ? row.application_areas : [],
    futureImprovements: Array.isArray(row.future_improvements) ? row.future_improvements : [],
    relatedProjectSlugs: fallback?.relatedProjectSlugs ?? [],
    visualizationType: fallback?.visualizationType ?? "multi-agent",
    disclaimer: row.disclaimer ?? undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapServiceRow(row: any): SolutionCategory {
  const fallback = SOLUTION_CATEGORIES.find((s) => s.slug === row.slug);
  return {
    slug: row.slug,
    title: row.title,
    shortTitle: fallback?.shortTitle ?? row.title,
    summary: row.summary,
    detailedExplanation: row.detailed_explanation,
    offerings: Array.isArray(row.offerings) ? row.offerings : [],
    applications: Array.isArray(row.applications) ? row.applications : [],
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    relatedProjectSlugs: fallback?.relatedProjectSlugs ?? [],
    disclaimer: row.disclaimer ?? undefined,
    iconName: fallback?.iconName ?? "Cpu",
    status: row.publish_status as PublishStatus,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapExecutiveRow(row: any): ExecutiveProfile {
  const fallback = OFFICIAL_EXECUTIVES.find(
    (e) => e.slug === row.slug || e.roleCode === row.role_code
  );
  return {
    id: row.id,
    slug: row.slug,
    name: row.full_name,
    initials: row.initials,
    roleCode: row.role_code,
    designation: row.designation,
    department: row.department,
    titleApprovalPending: Boolean(row.title_approval_pending),
    dashboardAccess: Boolean(row.dashboard_access),
    responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : [],
    visualizationKey: fallback?.visualizationKey ?? "ceo",
    accentColor: fallback?.accentColor ?? "#00E5FF",
    orbitAngle: fallback?.orbitAngle ?? 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapClientRow(row: any): ClientRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    organization: row.organization || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEnquiryRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  clientsById: Map<string, ClientRecord>,
  execsById: Map<string, ExecutiveProfile>
): EnquiryRecord {
  const client = clientsById.get(row.client_id);
  const exec = row.assigned_executive_id
    ? execsById.get(row.assigned_executive_id)
    : undefined;
  return {
    id: row.id,
    referenceId: row.reference_id,
    trackingTokenHash: row.tracking_token_hash,
    clientId: row.client_id,
    clientName: client?.fullName || "Client",
    clientEmail: client?.email || "",
    clientPhone: client?.phone || "",
    organization: client?.organization || "",
    intent: row.intent,
    category: row.category as EnquiryCategory,
    projectTitle: row.project_title,
    description: row.description,
    estimatedBudgetInr: row.estimated_budget_inr || "",
    expectedDeadline: row.expected_deadline || "",
    hardwareRequirements: row.hardware_requirements || "",
    softwareRequirements: row.software_requirements || "",
    additionalInfo: row.additional_info || "",
    consentAccepted: Boolean(row.consent_accepted),
    stage: row.stage as EnquiryStage,
    priority: row.priority as PriorityLevel,
    assignedExecutiveId: row.assigned_executive_id ?? null,
    assignedExecutiveName: exec ? exec.name : null,
    followUpDate: row.follow_up_date ?? null,
    idempotencyKey: row.idempotency_key ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapNotificationJobRow(row: any): NotificationJobRecord {
  return {
    id: row.id,
    enquiryId: row.enquiry_id,
    referenceId: row.reference_id,
    channel: row.channel,
    recipientLabel: row.recipient_label,
    recipientMasked: row.recipient_masked,
    provider: row.provider,
    mode: row.mode,
    state: row.state,
    providerMessageId: row.provider_message_id ?? null,
    attemptCount: Number(row.attempt_count ?? 0),
    maxAttempts: Number(row.max_attempts ?? 5),
    lastError: row.last_error ?? null,
    payloadPreview: row.payload_preview || "",
    idempotencyKey: row.idempotency_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMessageRow(row: any): MessageRecord {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    enquiryId: row.enquiry_id,
    senderType: row.sender_type,
    senderId: row.sender_id ?? null,
    senderName: row.sender_name,
    senderRole: row.sender_role ?? undefined,
    body: row.body,
    createdAt: row.created_at,
  };
}

function mapConversationRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  enquiriesById: Map<string, EnquiryRecord>
): ConversationRecord {
  const enq = enquiriesById.get(row.enquiry_id);
  return {
    id: row.id,
    enquiryId: row.enquiry_id,
    referenceId: enq?.referenceId || "",
    clientName: enq?.clientName || "Client",
    projectTitle: enq?.projectTitle || "",
    status: row.status,
    unreadByCeo: Number(row.unread_by_ceo ?? 0),
    unreadByCto: Number(row.unread_by_cto ?? 0),
    lastRespondedBy: row.last_responded_by ?? null,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAuditLogRow(row: any): AuditLogRecord {
  return {
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    summary: row.summary,
    createdAt: row.created_at,
  };
}

function mapQuotationRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  itemsByQuotationId: Map<string, QuotationItem[]>,
  enquiriesById: Map<string, EnquiryRecord>
): QuotationRecord {
  const enq = enquiriesById.get(row.enquiry_id);
  return {
    id: row.id,
    quotationNumber: row.quotation_number,
    enquiryId: row.enquiry_id,
    referenceId: enq?.referenceId || "",
    clientName: enq?.clientName || "Client",
    clientEmail: enq?.clientEmail || "",
    organization: enq?.organization || "",
    projectTitle: enq?.projectTitle || "",
    projectDescription: row.project_description || "",
    tier: row.tier,
    items: itemsByQuotationId.get(row.id) || [],
    subtotalInr: Number(row.subtotal_inr ?? 0),
    discountInr: Number(row.discount_inr ?? 0),
    totalInr: Number(row.total_inr ?? 0),
    advanceInr: Number(row.advance_inr ?? 0),
    remainingInr: Number(row.remaining_inr ?? 0),
    milestones: Array.isArray(row.milestones) ? row.milestones : [],
    validUntil: row.valid_until,
    estimatedDeliveryDate: row.estimated_delivery_date,
    approvalStatus: row.approval_status,
    approvedBy: row.approved_by ?? null,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProjectRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  row: any,
  milestonesByProjectId: Map<string, ProjectMilestone[]>
): InternalProjectRecord {
  return {
    id: row.id,
    projectCode: row.project_code,
    enquiryId: row.enquiry_id ?? null,
    clientName: row.client_name,
    title: row.title,
    description: row.description || "",
    category: row.category as EnquiryCategory,
    owner: row.owner,
    teamMembers: Array.isArray(row.team_members) ? row.team_members : [],
    startDate: row.start_date,
    deliveryDate: row.delivery_date,
    agreedBudgetInr: Number(row.agreed_budget_inr ?? 0),
    actualExpensesInr: Number(row.actual_expenses_inr ?? 0),
    paymentStatus: row.payment_status,
    status: row.status,
    milestones: milestonesByProjectId.get(row.id) || [],
    procurementItems: Array.isArray(row.procurement_items) ? row.procurement_items : [],
    testingChecklist: Array.isArray(row.testing_checklist) ? row.testing_checklist : [],
    deliveryReadiness: Boolean(row.delivery_readiness),
    risks: Array.isArray(row.risks) ? row.risks : [],
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

async function nextCodeFromDb(
  sb: SupabaseClient,
  table: string,
  column: string,
  prefix: string,
  pad: number
): Promise<string> {
  const { data, error } = await sb
    .from(table)
    .select(column)
    .like(column, `${prefix}%`);
  assertNoError(error, `nextCode:${table}`);

  let maxNum = 0;
  for (const row of data || []) {
    const value = (row as unknown as Record<string, string | null>)[column];
    if (!value) continue;
    const suffix = value.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(pad, "0")}`;
}

async function resolveExecutiveProfileId(
  sb: SupabaseClient,
  executiveIdOrRole: string | null | undefined
): Promise<string | null> {
  if (!executiveIdOrRole) return null;
  if (isUuid(executiveIdOrRole)) {
    const { data } = await sb
      .from("executive_profiles")
      .select("id")
      .or(`id.eq.${executiveIdOrRole},auth_user_id.eq.${executiveIdOrRole}`)
      .limit(1);
    if (data?.[0]?.id) return data[0].id;
  }
  const upper = executiveIdOrRole.toUpperCase();
  if (upper === "CEO" || upper === "CTO" || upper.includes("CEO") || upper.includes("CTO")) {
    const role = upper.includes("CTO") ? "CTO" : "CEO";
    const { data } = await sb
      .from("executive_profiles")
      .select("id")
      .eq("role_code", role)
      .limit(1);
    if (data?.[0]?.id) return data[0].id;
  }
  return null;
}

async function ensureGeneralProjectId(sb: SupabaseClient): Promise<string> {
  const { data, error } = await sb
    .from("projects")
    .select("id")
    .eq("project_code", GENERAL_PROJECT_CODE)
    .limit(1);
  assertNoError(error, "ensureGeneralProjectId:select");
  if (data?.[0]?.id) return data[0].id;

  const today = new Date().toISOString().slice(0, 10);
  const { data: created, error: insertError } = await sb
    .from("projects")
    .insert({
      project_code: GENERAL_PROJECT_CODE,
      client_name: "RAVS TECH Internal",
      title: "General Engineering",
      description: "Internal engineering tasks not tied to a specific client project.",
      category: "Other",
      owner: "RAVS TECH",
      start_date: today,
      delivery_date: today,
      status: "Under Development",
    })
    .select("id")
    .single();
  assertNoError(insertError, "ensureGeneralProjectId:insert");
  return created!.id;
}

export async function appendAuditLogInSupabase(
  entry: Omit<AuditLogRecord, "id" | "createdAt">,
  clientOverride?: SupabaseClient
): Promise<void> {
  const sb = clientOverride ?? requireClient();
  const { error } = await sb.from("audit_logs").insert({
    actor_id: entry.actorId,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    summary: entry.summary,
  });
  assertNoError(error, "audit_logs:insert");
}

// ---------------------------------------------------------------------------
// Public Reads
// ---------------------------------------------------------------------------

export async function getPublicProjectsFromDb(): Promise<PublicProject[]> {
  const sb = requireClient();
  await ensureSeedData(sb);
  const { data, error } = await sb
    .from("public_projects")
    .select("*")
    .order("created_at", { ascending: true });
  assertNoError(error, "getPublicProjectsFromDb");
  return (data || []).map(mapPublicProjectRow);
}

export async function getServicesFromDb(): Promise<SolutionCategory[]> {
  const sb = requireClient();
  await ensureSeedData(sb);
  const { data, error } = await sb
    .from("services")
    .select("*")
    .order("created_at", { ascending: true });
  assertNoError(error, "getServicesFromDb");
  return (data || []).map(mapServiceRow);
}

// ---------------------------------------------------------------------------
// Full Database Loader (for Admin Overview & List Endpoints)
// ---------------------------------------------------------------------------

export async function loadSupabaseState(): Promise<LocalDatabaseState> {
  const sb = requireClient();
  await ensureSeedData(sb);

  const [
    clientsRes,
    enquiriesRes,
    conversationsRes,
    messagesRes,
    notesRes,
    jobsRes,
    attemptsRes,
    quotationsRes,
    qItemsRes,
    projectsRes,
    milestonesRes,
    tasksRes,
    expensesRes,
    paymentsRes,
    auditRes,
    pubProjRes,
    servicesRes,
    execRes,
    settingsRes,
  ] = await Promise.all([
    sb.from("clients").select("*").order("created_at", { ascending: false }),
    sb.from("enquiries").select("*").order("created_at", { ascending: false }),
    sb.from("conversations").select("*").order("last_message_at", { ascending: false }),
    sb.from("messages").select("*").order("created_at", { ascending: true }),
    sb.from("internal_notes").select("*").order("created_at", { ascending: false }),
    sb.from("notification_jobs").select("*").order("created_at", { ascending: false }),
    sb.from("notification_attempts").select("*").order("created_at", { ascending: false }),
    sb.from("quotations").select("*").order("created_at", { ascending: false }),
    sb.from("quotation_items").select("*").order("created_at", { ascending: true }),
    sb.from("projects").select("*").order("created_at", { ascending: false }),
    sb.from("project_milestones").select("*").order("created_at", { ascending: true }),
    sb.from("project_tasks").select("*").order("created_at", { ascending: false }),
    sb.from("expenses").select("*").order("created_at", { ascending: false }),
    sb.from("payments").select("*").order("created_at", { ascending: false }),
    sb.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(500),
    sb.from("public_projects").select("*").order("created_at", { ascending: true }),
    sb.from("services").select("*").order("created_at", { ascending: true }),
    sb.from("executive_profiles").select("*").order("created_at", { ascending: true }),
    sb.from("company_settings").select("*").eq("singleton_key", "primary").limit(1),
  ]);

  assertNoError(clientsRes.error, "load:clients");
  assertNoError(enquiriesRes.error, "load:enquiries");
  assertNoError(conversationsRes.error, "load:conversations");
  assertNoError(messagesRes.error, "load:messages");
  assertNoError(notesRes.error, "load:internal_notes");
  assertNoError(jobsRes.error, "load:notification_jobs");
  assertNoError(attemptsRes.error, "load:notification_attempts");
  assertNoError(quotationsRes.error, "load:quotations");
  assertNoError(qItemsRes.error, "load:quotation_items");
  assertNoError(projectsRes.error, "load:projects");
  assertNoError(milestonesRes.error, "load:project_milestones");
  assertNoError(tasksRes.error, "load:project_tasks");
  assertNoError(expensesRes.error, "load:expenses");
  assertNoError(paymentsRes.error, "load:payments");
  assertNoError(auditRes.error, "load:audit_logs");
  assertNoError(pubProjRes.error, "load:public_projects");
  assertNoError(servicesRes.error, "load:services");
  assertNoError(execRes.error, "load:executive_profiles");
  assertNoError(settingsRes.error, "load:company_settings");

  const clients = (clientsRes.data || []).map(mapClientRow);
  const clientsById = new Map(clients.map((c) => [c.id, c]));

  const executives = (execRes.data || []).map(mapExecutiveRow);
  const execsById = new Map(executives.map((e) => [e.id, e]));

  const enquiries = (enquiriesRes.data || []).map((row) =>
    mapEnquiryRow(row, clientsById, execsById)
  );
  const enquiriesById = new Map(enquiries.map((e) => [e.id, e]));

  const conversations = (conversationsRes.data || []).map((row) =>
    mapConversationRow(row, enquiriesById)
  );

  const itemsByQuotationId = new Map<string, QuotationItem[]>();
  for (const row of qItemsRes.data || []) {
    const list = itemsByQuotationId.get(row.quotation_id) || [];
    list.push({
      id: row.id,
      label: row.label,
      category: row.category,
      quantity: Number(row.quantity ?? 1),
      unitPriceInr: Number(row.unit_price_inr ?? 0),
    });
    itemsByQuotationId.set(row.quotation_id, list);
  }
  const quotations = (quotationsRes.data || []).map((row) =>
    mapQuotationRow(row, itemsByQuotationId, enquiriesById)
  );

  const milestonesByProjectId = new Map<string, ProjectMilestone[]>();
  for (const row of milestonesRes.data || []) {
    const list = milestonesByProjectId.get(row.project_id) || [];
    list.push({
      id: row.id,
      title: row.title,
      weight: Number(row.weight ?? 0),
      completed: Boolean(row.completed),
      dueDate: row.due_date,
    });
    milestonesByProjectId.set(row.project_id, list);
  }

  const allProjects = (projectsRes.data || []).map((row) =>
    mapProjectRow(row, milestonesByProjectId)
  );
  const projectTitlesById = new Map(allProjects.map((p) => [p.id, p.title]));
  const projects = allProjects.filter(
    (p) => p.projectCode !== GENERAL_PROJECT_CODE
  );

  const tasks: ProjectTask[] = (tasksRes.data || []).map((row) => ({
    id: row.id,
    projectId: row.project_id,
    projectTitle: projectTitlesById.get(row.project_id) || "General Engineering",
    title: row.title,
    description: row.description || "",
    assignee: row.assignee,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  const expenses: ExpenseRecord[] = (expensesRes.data || []).map((row) => ({
    id: row.id,
    projectId: row.project_id ?? null,
    projectTitle:
      (row.project_id && projectTitlesById.get(row.project_id)) ||
      "General Operations",
    category: row.category,
    description: row.description,
    amountInr: Number(row.amount_inr ?? 0),
    recordType: row.record_type,
    incurredAt: row.incurred_at,
    recordedBy: row.recorded_by,
    createdAt: row.created_at,
  }));

  const payments: PaymentRecord[] = (paymentsRes.data || []).map((row) => ({
    id: row.id,
    projectId: row.project_id ?? null,
    projectTitle:
      (row.project_id && projectTitlesById.get(row.project_id)) ||
      "General Engagement",
    clientName: row.client_name,
    paymentType: row.payment_type,
    amountInr: Number(row.amount_inr ?? 0),
    status: row.status,
    receivedAt: row.received_at ?? null,
    recordedBy: row.recorded_by,
    createdAt: row.created_at,
  }));

  const internalNotes: InternalNoteRecord[] = (notesRes.data || []).map((row) => ({
    id: row.id,
    enquiryId: row.enquiry_id,
    authorId: row.author_id || "",
    authorName: row.author_name,
    authorRole: row.author_role,
    content: row.content,
    createdAt: row.created_at,
  }));

  const notificationAttempts: NotificationAttemptRecord[] = (
    attemptsRes.data || []
  ).map((row) => ({
    id: row.id,
    jobId: row.job_id,
    attemptNumber: Number(row.attempt_number ?? 1),
    provider: row.provider,
    status: row.status,
    httpStatus: row.http_status ?? null,
    responseSummary: row.response_summary || "",
    createdAt: row.created_at,
  }));

  const settingsRow = settingsRes.data?.[0];
  const companySettings: CompanySettingsRecord = settingsRow
    ? {
        companyName: settingsRow.company_name,
        primaryTagline: settingsRow.primary_tagline,
        secondaryTagline: settingsRow.secondary_tagline,
        philosophy: settingsRow.philosophy,
        description: settingsRow.description,
        location: settingsRow.location,
        publicEmail: settingsRow.public_email,
        executives: executives.length ? executives : OFFICIAL_EXECUTIVES,
        announcements: Array.isArray(settingsRow.announcements)
          ? settingsRow.announcements
          : DEFAULT_COMPANY_SETTINGS.announcements,
        faqs: Array.isArray(settingsRow.faqs)
          ? settingsRow.faqs
          : DEFAULT_COMPANY_SETTINGS.faqs,
        updatedAt: settingsRow.updated_at,
      }
    : DEFAULT_COMPANY_SETTINGS;

  return {
    sequenceEnquiry: enquiries.length,
    sequenceQuotation: quotations.length,
    sequenceProject: projects.length,
    clients,
    enquiries,
    conversations,
    messages: (messagesRes.data || []).map(mapMessageRow),
    internalNotes,
    notificationJobs: (jobsRes.data || []).map(mapNotificationJobRow),
    notificationAttempts,
    quotations,
    projects,
    tasks,
    expenses,
    payments,
    auditLogs: (auditRes.data || []).map(mapAuditLogRow),
    publicProjects: (pubProjRes.data || []).map(mapPublicProjectRow),
    services: (servicesRes.data || []).map(mapServiceRow),
    companySettings,
  };
}

// ---------------------------------------------------------------------------
// Enquiries & Tracking Operations
// ---------------------------------------------------------------------------

export async function createEnquiryInSupabase(
  input: {
    fullName: string;
    email: string;
    phone: string;
    organization: string;
    intent: string;
    category: EnquiryCategory;
    projectTitle: string;
    description: string;
    estimatedBudgetInr: string;
    expectedDeadline: string;
    hardwareRequirements: string;
    softwareRequirements: string;
    additionalInfo: string;
    idempotencyKey?: string;
  },
  trackingTokenHash: string,
  mode: OperationalMode
): Promise<
  | { duplicate: true; enquiry: EnquiryRecord; jobs: NotificationJobRecord[] }
  | { duplicate: false; enquiry: EnquiryRecord; jobIds: string[] }
> {
  const sb = requireClient();

  if (input.idempotencyKey) {
    const { data: existingRow, error: existingErr } = await sb
      .from("enquiries")
      .select("*")
      .eq("idempotency_key", input.idempotencyKey)
      .limit(1);
    assertNoError(existingErr, "createEnquiry:idempotency");

    if (existingRow?.[0]) {
      const row = existingRow[0];
      const [clientRes, jobsRes] = await Promise.all([
        sb.from("clients").select("*").eq("id", row.client_id).single(),
        sb.from("notification_jobs").select("*").eq("enquiry_id", row.id),
      ]);
      const clientMap = new Map<string, ClientRecord>();
      if (clientRes.data) clientMap.set(clientRes.data.id, mapClientRow(clientRes.data));
      return {
        duplicate: true,
        enquiry: mapEnquiryRow(row, clientMap, new Map()),
        jobs: (jobsRes.data || []).map(mapNotificationJobRow),
      };
    }
  }

  // Upsert client by email (case-insensitive)
  const { data: foundClients, error: clientLookupErr } = await sb
    .from("clients")
    .select("*")
    .ilike("email", input.email.trim())
    .limit(1);
  assertNoError(clientLookupErr, "createEnquiry:clientLookup");

  let client: ClientRecord;
  if (foundClients?.[0]) {
    const { data: updatedClient, error: updateClientErr } = await sb
      .from("clients")
      .update({
        full_name: input.fullName,
        phone: input.phone,
        organization: input.organization || foundClients[0].organization || "",
      })
      .eq("id", foundClients[0].id)
      .select("*")
      .single();
    assertNoError(updateClientErr, "createEnquiry:clientUpdate");
    client = mapClientRow(updatedClient);
  } else {
    const { data: insertedClient, error: insertClientErr } = await sb
      .from("clients")
      .insert({
        full_name: input.fullName,
        email: input.email.trim(),
        phone: input.phone,
        organization: input.organization,
      })
      .select("*")
      .single();
    assertNoError(insertClientErr, "createEnquiry:clientInsert");
    client = mapClientRow(insertedClient);
  }

  const year = new Date().getFullYear();
  const referenceId = await nextCodeFromDb(
    sb,
    "enquiries",
    "reference_id",
    `RAVS-${year}-`,
    4
  );

  const { data: enquiryRow, error: enquiryErr } = await sb
    .from("enquiries")
    .insert({
      reference_id: referenceId,
      tracking_token_hash: trackingTokenHash,
      client_id: client.id,
      intent: input.intent,
      category: input.category,
      project_title: input.projectTitle,
      description: input.description,
      estimated_budget_inr: input.estimatedBudgetInr,
      expected_deadline: input.expectedDeadline,
      hardware_requirements: input.hardwareRequirements,
      software_requirements: input.softwareRequirements,
      additional_info: input.additionalInfo,
      consent_accepted: true,
      stage: "New",
      priority: "Medium",
      idempotency_key: input.idempotencyKey || null,
    })
    .select("*")
    .single();
  assertNoError(enquiryErr, "createEnquiry:insertEnquiry");

  const clientsById = new Map([[client.id, client]]);
  const enquiry = mapEnquiryRow(enquiryRow, clientsById, new Map());

  const now = new Date().toISOString();
  const { data: convRow, error: convErr } = await sb
    .from("conversations")
    .insert({
      enquiry_id: enquiry.id,
      status: "Awaiting RAVS",
      unread_by_ceo: 1,
      unread_by_cto: 1,
      last_message_at: now,
    })
    .select("*")
    .single();
  assertNoError(convErr, "createEnquiry:insertConversation");

  const { error: msgErr } = await sb.from("messages").insert({
    conversation_id: convRow!.id,
    enquiry_id: enquiry.id,
    sender_type: "client",
    sender_id: client.id,
    sender_name: input.fullName,
    body: `[${input.intent} — ${input.category}]\nProject: ${input.projectTitle}\nBudget: ${input.estimatedBudgetInr}\nDeadline: ${input.expectedDeadline}\n\n${input.description}`,
  });
  assertNoError(msgErr, "createEnquiry:insertMessage");

  const emailSubject = buildEnquiryEmailSubject(referenceId);
  const provider: NotificationJobRecord["provider"] =
    mode === "local"
      ? "local_test"
      : getActiveEmailProviderName() === "resend"
        ? "resend"
        : "gmail_smtp";

  const { data: jobRow, error: jobErr } = await sb
    .from("notification_jobs")
    .insert({
      enquiry_id: enquiry.id,
      reference_id: referenceId,
      channel: "email_company",
      recipient_label: "RAVS TECH Official Email",
      recipient_masked: maskEmail(getCompanyNotificationEmail()),
      provider,
      mode,
      state: "queued",
      attempt_count: 0,
      max_attempts: 5,
      payload_preview: `${emailSubject} | Client: ${enquiry.clientName} (${enquiry.clientEmail}) | Project: ${enquiry.projectTitle}`,
      idempotency_key: `${referenceId}:email_company`,
    })
    .select("*")
    .single();
  assertNoError(jobErr, "createEnquiry:insertNotificationJob");

  await appendAuditLogInSupabase(
    {
      actorId: client.id,
      actorName: input.fullName,
      actorRole: "Client",
      action: "enquiry.created",
      entityType: "enquiry",
      entityId: enquiry.id,
      summary: `Created enquiry ${referenceId} (${input.category}) with email notification job.`,
    },
    sb
  );

  return { duplicate: false, enquiry, jobIds: [jobRow!.id] };
}

export async function lookupTrackedEnquiryInSupabase(
  referenceId: string,
  trackingToken: string
) {
  const sb = requireClient();
  const { data: enqRow, error: enqErr } = await sb
    .from("enquiries")
    .select("*")
    .ilike("reference_id", referenceId.trim())
    .limit(1);
  assertNoError(enqErr, "lookupTrackedEnquiry");
  const enquiry = enqRow?.[0];
  if (!enquiry) return null;

  const candidateHash = sha256(trackingToken.trim());
  if (!safeEqual(candidateHash, enquiry.tracking_token_hash)) {
    return null;
  }

  const [convRes, msgsRes] = await Promise.all([
    sb.from("conversations").select("*").eq("enquiry_id", enquiry.id).limit(1),
    sb
      .from("messages")
      .select("*")
      .eq("enquiry_id", enquiry.id)
      .order("created_at", { ascending: true }),
  ]);
  assertNoError(convRes.error, "lookupTrackedEnquiry:conv");
  assertNoError(msgsRes.error, "lookupTrackedEnquiry:msgs");

  return {
    referenceId: enquiry.reference_id,
    projectTitle: enquiry.project_title,
    category: enquiry.category,
    stage: enquiry.stage,
    createdAt: enquiry.created_at,
    updatedAt: enquiry.updated_at,
    conversationStatus: convRes.data?.[0]?.status || "Open",
    messages: (msgsRes.data || []).map((m) => ({
      id: m.id,
      senderType: m.sender_type,
      senderName:
        m.sender_type === "executive"
          ? `RAVS TECH (${m.sender_role || "Leadership"})`
          : m.sender_name,
      body: m.body,
      createdAt: m.created_at,
    })),
  };
}

export async function postClientTrackedMessageInSupabase(
  referenceId: string,
  trackingToken: string,
  body: string
): Promise<MessageRecord | null> {
  const sb = requireClient();
  const { data: enqRows, error: enqErr } = await sb
    .from("enquiries")
    .select("*")
    .ilike("reference_id", referenceId.trim())
    .limit(1);
  assertNoError(enqErr, "postClientMessage:enq");
  const enquiry = enqRows?.[0];
  if (!enquiry) return null;

  if (!safeEqual(sha256(trackingToken.trim()), enquiry.tracking_token_hash)) {
    return null;
  }

  const [convRes, clientRes] = await Promise.all([
    sb.from("conversations").select("*").eq("enquiry_id", enquiry.id).limit(1),
    sb.from("clients").select("full_name").eq("id", enquiry.client_id).limit(1),
  ]);
  assertNoError(convRes.error, "postClientMessage:conv");
  const conv = convRes.data?.[0];
  if (!conv) return null;

  const clientName = clientRes.data?.[0]?.full_name || "Client";
  const now = new Date().toISOString();

  const { data: msgRow, error: msgErr } = await sb
    .from("messages")
    .insert({
      conversation_id: conv.id,
      enquiry_id: enquiry.id,
      sender_type: "client",
      sender_id: enquiry.client_id,
      sender_name: clientName,
      body,
    })
    .select("*")
    .single();
  assertNoError(msgErr, "postClientMessage:insertMsg");

  await Promise.all([
    sb
      .from("conversations")
      .update({
        status: "Awaiting RAVS",
        unread_by_ceo: Number(conv.unread_by_ceo ?? 0) + 1,
        unread_by_cto: Number(conv.unread_by_cto ?? 0) + 1,
        last_message_at: now,
      })
      .eq("id", conv.id),
    sb.from("enquiries").update({ updated_at: now }).eq("id", enquiry.id),
  ]);

  return mapMessageRow(msgRow);
}

// ---------------------------------------------------------------------------
// Notification Orchestrator Operations
// ---------------------------------------------------------------------------

export async function getNotificationJobAndEnquiryInSupabase(jobId: string): Promise<{
  job: NotificationJobRecord;
  enquiry: EnquiryRecord;
} | null> {
  const sb = requireClient();
  const { data: jobRow, error: jobErr } = await sb
    .from("notification_jobs")
    .select("*")
    .eq("id", jobId)
    .limit(1);
  assertNoError(jobErr, "getNotificationJob");
  if (!jobRow?.[0]) return null;

  const { data: enqRow, error: enqErr } = await sb
    .from("enquiries")
    .select("*")
    .eq("id", jobRow[0].enquiry_id)
    .limit(1);
  assertNoError(enqErr, "getNotificationEnquiry");
  if (!enqRow?.[0]) return null;

  const { data: clientRow } = await sb
    .from("clients")
    .select("*")
    .eq("id", enqRow[0].client_id)
    .limit(1);
  const clientsById = new Map<string, ClientRecord>();
  if (clientRow?.[0]) clientsById.set(clientRow[0].id, mapClientRow(clientRow[0]));

  return {
    job: mapNotificationJobRow(jobRow[0]),
    enquiry: mapEnquiryRow(enqRow[0], clientsById, new Map()),
  };
}

export async function recordNotificationAttemptInSupabase(
  jobId: string,
  update: {
    attemptCount: number;
    provider: NotificationJobRecord["provider"];
    providerMessageId: string | null;
    state: NotificationState;
    lastError: string | null;
    attemptStatus: "succeeded" | "failed" | "simulated";
    httpStatus: number | null;
    responseSummary: string;
  }
): Promise<NotificationJobRecord | null> {
  const sb = requireClient();
  const { data: updatedJob, error: updateErr } = await sb
    .from("notification_jobs")
    .update({
      attempt_count: update.attemptCount,
      provider: update.provider,
      provider_message_id: update.providerMessageId,
      state: update.state,
      last_error: update.lastError,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId)
    .select("*")
    .single();
  assertNoError(updateErr, "recordNotificationAttempt:updateJob");

  const { error: attemptErr } = await sb.from("notification_attempts").insert({
    job_id: jobId,
    attempt_number: update.attemptCount,
    provider: update.provider,
    status: update.attemptStatus,
    http_status: update.httpStatus,
    response_summary: update.responseSummary,
  });
  assertNoError(attemptErr, "recordNotificationAttempt:insertAttempt");

  return updatedJob ? mapNotificationJobRow(updatedJob) : null;
}

const STATE_RANK: Record<NotificationState, number> = {
  queued: 0,
  submitted: 1,
  sent: 2,
  delivered: 3,
  read: 4,
  failed: 5,
};

export async function applyVerifiedWebhookStatusInSupabase(
  providerMessageId: string,
  nextState: NotificationState,
  detail?: string
): Promise<NotificationJobRecord | null> {
  const sb = requireClient();
  const { data: rows, error } = await sb
    .from("notification_jobs")
    .select("*")
    .eq("provider_message_id", providerMessageId)
    .limit(1);
  assertNoError(error, "webhookStatus:findJob");
  const row = rows?.[0];
  if (!row) return null;

  const job = mapNotificationJobRow(row);
  if (nextState !== "failed" && STATE_RANK[nextState] <= STATE_RANK[job.state]) {
    return job;
  }

  const { data: updatedRow, error: updErr } = await sb
    .from("notification_jobs")
    .update({
      state: nextState,
      last_error: nextState === "failed" && detail ? detail : job.lastError,
      updated_at: new Date().toISOString(),
    })
    .eq("id", job.id)
    .select("*")
    .single();
  assertNoError(updErr, "webhookStatus:updateJob");

  const { error: attErr } = await sb.from("notification_attempts").insert({
    job_id: job.id,
    attempt_number: job.attemptCount,
    provider: `${job.provider}:webhook`,
    status: nextState === "failed" ? "failed" : "succeeded",
    http_status: 200,
    response_summary:
      detail || `Verified webhook transitioned notification to "${nextState}".`,
  });
  assertNoError(attErr, "webhookStatus:insertAttempt");

  return mapNotificationJobRow(updatedRow);
}

// ---------------------------------------------------------------------------
// Admin Enquiry Detail, Update & Reply
// ---------------------------------------------------------------------------

async function findEnquiryRow(sb: SupabaseClient, idOrRef: string) {
  const query = isUuid(idOrRef)
    ? sb.from("enquiries").select("*").or(`id.eq.${idOrRef},reference_id.eq.${idOrRef}`)
    : sb.from("enquiries").select("*").eq("reference_id", idOrRef);
  const { data, error } = await query.limit(1);
  assertNoError(error, "findEnquiryRow");
  return data?.[0] ?? null;
}

export async function getAdminEnquiryDetailInSupabase(
  idOrRef: string,
  viewerRole: "CEO" | "CTO" | "ADMIN"
) {
  const sb = requireClient();
  const enqRow = await findEnquiryRow(sb, idOrRef);
  if (!enqRow) return null;

  const unreadUpdate =
    viewerRole === "ADMIN"
      ? { unread_by_ceo: 0, unread_by_cto: 0 }
      : viewerRole === "CEO"
        ? { unread_by_ceo: 0 }
        : { unread_by_cto: 0 };

  await sb
    .from("conversations")
    .update(unreadUpdate)
    .eq("enquiry_id", enqRow.id);

  const [
    clientRes,
    execRes,
    convRes,
    msgsRes,
    notesRes,
    jobsRes,
    quotationsRes,
    auditRes,
  ] = await Promise.all([
    sb.from("clients").select("*").eq("id", enqRow.client_id).limit(1),
    sb.from("executive_profiles").select("*"),
    sb.from("conversations").select("*").eq("enquiry_id", enqRow.id).limit(1),
    sb
      .from("messages")
      .select("*")
      .eq("enquiry_id", enqRow.id)
      .order("created_at", { ascending: true }),
    sb
      .from("internal_notes")
      .select("*")
      .eq("enquiry_id", enqRow.id)
      .order("created_at", { ascending: false }),
    sb.from("notification_jobs").select("*").eq("enquiry_id", enqRow.id),
    sb.from("quotations").select("*").eq("enquiry_id", enqRow.id),
    sb
      .from("audit_logs")
      .select("*")
      .eq("entity_id", enqRow.id)
      .order("created_at", { ascending: false }),
  ]);

  const clientsById = new Map<string, ClientRecord>();
  if (clientRes.data?.[0]) clientsById.set(clientRes.data[0].id, mapClientRow(clientRes.data[0]));
  const execsById = new Map<string, ExecutiveProfile>(
    (execRes.data || []).map((e) => {
      const mapped = mapExecutiveRow(e);
      return [mapped.id, mapped];
    })
  );

  const enquiry = mapEnquiryRow(enqRow, clientsById, execsById);
  const enquiriesById = new Map([[enquiry.id, enquiry]]);

  const qIds = (quotationsRes.data || []).map((q) => q.id);
  const itemsByQuotationId = new Map<string, QuotationItem[]>();
  if (qIds.length > 0) {
    const { data: qItems } = await sb
      .from("quotation_items")
      .select("*")
      .in("quotation_id", qIds);
    for (const row of qItems || []) {
      const list = itemsByQuotationId.get(row.quotation_id) || [];
      list.push({
        id: row.id,
        label: row.label,
        category: row.category,
        quantity: Number(row.quantity ?? 1),
        unitPriceInr: Number(row.unit_price_inr ?? 0),
      });
      itemsByQuotationId.set(row.quotation_id, list);
    }
  }

  return {
    enquiry,
    conversation: convRes.data?.[0]
      ? mapConversationRow(convRes.data[0], enquiriesById)
      : null,
    messages: (msgsRes.data || []).map(mapMessageRow),
    internalNotes: (notesRes.data || []).map((n) => ({
      id: n.id,
      enquiryId: n.enquiry_id,
      authorId: n.author_id || "",
      authorName: n.author_name,
      authorRole: n.author_role,
      content: n.content,
      createdAt: n.created_at,
    })),
    notificationJobs: (jobsRes.data || []).map(mapNotificationJobRow),
    quotations: (quotationsRes.data || []).map((q) =>
      mapQuotationRow(q, itemsByQuotationId, enquiriesById)
    ),
    auditLogs: (auditRes.data || []).map(mapAuditLogRow),
  };
}

export async function updateAdminEnquiryInSupabase(
  idOrRef: string,
  patch: {
    stage?: EnquiryStage;
    priority?: PriorityLevel;
    assignedExecutiveId?: string | null;
    assignedExecutiveName?: string | null;
    followUpDate?: string | null;
    internalNote?: string;
  },
  executive: AuthenticatedExecutive
): Promise<EnquiryRecord | null> {
  const sb = requireClient();
  const enqRow = await findEnquiryRow(sb, idOrRef);
  if (!enqRow) return null;

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  const changes: string[] = [];

  if (patch.stage && patch.stage !== enqRow.stage) {
    updates.stage = patch.stage;
    changes.push(`stage ${enqRow.stage} -> ${patch.stage}`);
  }
  if (patch.priority && patch.priority !== enqRow.priority) {
    updates.priority = patch.priority;
    changes.push(`priority -> ${patch.priority}`);
  }
  if (patch.assignedExecutiveId !== undefined) {
    const resolvedId = await resolveExecutiveProfileId(
      sb,
      patch.assignedExecutiveId || patch.assignedExecutiveName
    );
    updates.assigned_executive_id = resolvedId;
    changes.push(`assignee -> ${patch.assignedExecutiveName || "Unassigned"}`);
  }
  if (patch.followUpDate !== undefined) {
    updates.follow_up_date = patch.followUpDate;
    changes.push(`follow-up -> ${patch.followUpDate || "cleared"}`);
  }

  const { data: updatedRow, error: updErr } = await sb
    .from("enquiries")
    .update(updates)
    .eq("id", enqRow.id)
    .select("*")
    .single();
  assertNoError(updErr, "updateAdminEnquiry:update");

  if (patch.internalNote) {
    const { error: noteErr } = await sb.from("internal_notes").insert({
      enquiry_id: enqRow.id,
      author_id: isUuid(executive.id) ? executive.id : null,
      author_name: executive.name,
      author_role: executive.role,
      content: patch.internalNote,
    });
    assertNoError(noteErr, "updateAdminEnquiry:insertNote");
    changes.push("added internal note");
  }

  if (changes.length > 0) {
    await appendAuditLogInSupabase(
      {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "enquiry.updated",
        entityType: "enquiry",
        entityId: enqRow.id,
        summary: `${executive.role} (${executive.name}) updated ${enqRow.reference_id}: ${changes.join(", ")}.`,
      },
      sb
    );
  }

  const [clientRes, execRes] = await Promise.all([
    sb.from("clients").select("*").eq("id", updatedRow!.client_id).limit(1),
    sb.from("executive_profiles").select("*"),
  ]);
  const clientsById = new Map<string, ClientRecord>();
  if (clientRes.data?.[0]) clientsById.set(clientRes.data[0].id, mapClientRow(clientRes.data[0]));
  const execsById = new Map<string, ExecutiveProfile>(
    (execRes.data || []).map((e) => {
      const m = mapExecutiveRow(e);
      return [m.id, m];
    })
  );

  return mapEnquiryRow(updatedRow, clientsById, execsById);
}

export async function replyToEnquiryInSupabase(
  idOrRef: string,
  body: string,
  conversationStatus: ConversationRecord["status"] | undefined,
  executive: AuthenticatedExecutive
): Promise<{ message: MessageRecord; conversation: ConversationRecord } | null> {
  const sb = requireClient();
  const enqRow = await findEnquiryRow(sb, idOrRef);
  if (!enqRow) return null;

  const [convRes, clientRes] = await Promise.all([
    sb.from("conversations").select("*").eq("enquiry_id", enqRow.id).limit(1),
    sb.from("clients").select("*").eq("id", enqRow.client_id).limit(1),
  ]);
  assertNoError(convRes.error, "replyToEnquiry:conv");
  const conv = convRes.data?.[0];
  if (!conv) return null;

  const now = new Date().toISOString();
  const { data: msgRow, error: msgErr } = await sb
    .from("messages")
    .insert({
      conversation_id: conv.id,
      enquiry_id: enqRow.id,
      sender_type: "executive",
      sender_id: isUuid(executive.id) ? executive.id : null,
      sender_name: executive.name,
      sender_role: executive.role,
      body,
    })
    .select("*")
    .single();
  assertNoError(msgErr, "replyToEnquiry:insertMsg");

  const nextUnreadCeo =
    executive.role === "CEO" ? 0 : Number(conv.unread_by_ceo ?? 0) + 1;
  const nextUnreadCto =
    executive.role === "CTO" ? 0 : Number(conv.unread_by_cto ?? 0) + 1;

  const { data: updatedConv, error: convUpdErr } = await sb
    .from("conversations")
    .update({
      status: conversationStatus || "Awaiting Client",
      last_responded_by: `${executive.name} (${executive.role})`,
      last_message_at: now,
      unread_by_ceo: nextUnreadCeo,
      unread_by_cto: nextUnreadCto,
    })
    .eq("id", conv.id)
    .select("*")
    .single();
  assertNoError(convUpdErr, "replyToEnquiry:updateConv");

  const nextStage =
    enqRow.stage === "New" || enqRow.stage === "Reviewed"
      ? "Contacted"
      : enqRow.stage;
  await sb
    .from("enquiries")
    .update({ stage: nextStage, updated_at: now })
    .eq("id", enqRow.id);

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "enquiry.replied",
      entityType: "enquiry",
      entityId: enqRow.id,
      summary: `${executive.role} replied to ${enqRow.reference_id}.`,
    },
    sb
  );

  const clientsById = new Map<string, ClientRecord>();
  if (clientRes.data?.[0]) clientsById.set(clientRes.data[0].id, mapClientRow(clientRes.data[0]));
  const enquiry = mapEnquiryRow(enqRow, clientsById, new Map());

  return {
    message: mapMessageRow(msgRow),
    conversation: mapConversationRow(updatedConv, new Map([[enquiry.id, enquiry]])),
  };
}

// ---------------------------------------------------------------------------
// Quotations
// ---------------------------------------------------------------------------

export async function createQuotationInSupabase(
  payload: {
    enquiryId: string;
    tier: QuotationRecord["tier"];
    projectDescription: string;
    items: QuotationItem[];
    discountInr: number;
    advancePercentage: number;
    validUntil: string;
    estimatedDeliveryDate: string;
    approvalStatus?: QuotationRecord["approvalStatus"];
  },
  executive: AuthenticatedExecutive
): Promise<QuotationRecord | null> {
  const sb = requireClient();
  const enqRow = await findEnquiryRow(sb, payload.enquiryId);
  if (!enqRow) return null;

  const totals = calculateQuotationTotals(
    payload.items,
    payload.discountInr,
    payload.advancePercentage
  );
  const year = new Date().getFullYear();
  const quotationNumber = await nextCodeFromDb(
    sb,
    "quotations",
    "quotation_number",
    `RAVS-QT-${year}-`,
    4
  );

  const { data: qRow, error: qErr } = await sb
    .from("quotations")
    .insert({
      quotation_number: quotationNumber,
      enquiry_id: enqRow.id,
      tier: payload.tier,
      project_description: payload.projectDescription,
      subtotal_inr: totals.subtotalInr,
      discount_inr: totals.discountInr,
      total_inr: totals.totalInr,
      advance_inr: totals.advanceInr,
      remaining_inr: totals.remainingInr,
      milestones: totals.milestones,
      valid_until: payload.validUntil,
      estimated_delivery_date: payload.estimatedDeliveryDate,
      approval_status: payload.approvalStatus || "Draft",
      created_by: `${executive.name} (${executive.role})`,
    })
    .select("*")
    .single();
  assertNoError(qErr, "createQuotation:insert");

  const insertedItems: QuotationItem[] = [];
  if (payload.items.length > 0) {
    const { data: itemRows, error: itemErr } = await sb
      .from("quotation_items")
      .insert(
        payload.items.map((item) => ({
          quotation_id: qRow!.id,
          label: item.label,
          category: item.category,
          quantity: item.quantity,
          unit_price_inr: item.unitPriceInr,
        }))
      )
      .select("*");
    assertNoError(itemErr, "createQuotation:insertItems");
    for (const r of itemRows || []) {
      insertedItems.push({
        id: r.id,
        label: r.label,
        category: r.category,
        quantity: Number(r.quantity),
        unitPriceInr: Number(r.unit_price_inr),
      });
    }
  }

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "quotation.created",
      entityType: "quotation",
      entityId: qRow!.id,
      summary: `Created quotation ${quotationNumber} (${payload.tier}) totaling INR ${totals.totalInr}.`,
    },
    sb
  );

  const { data: clientRow } = await sb
    .from("clients")
    .select("*")
    .eq("id", enqRow.client_id)
    .limit(1);
  const clientsById = new Map<string, ClientRecord>();
  if (clientRow?.[0]) clientsById.set(clientRow[0].id, mapClientRow(clientRow[0]));
  const enquiry = mapEnquiryRow(enqRow, clientsById, new Map());

  return mapQuotationRow(
    qRow,
    new Map([[qRow!.id, insertedItems]]),
    new Map([[enquiry.id, enquiry]])
  );
}

export async function updateQuotationStatusInSupabase(
  id: string,
  approvalStatus: QuotationRecord["approvalStatus"],
  executive: AuthenticatedExecutive
): Promise<{ quotation: QuotationRecord } | { error: string } | null> {
  const sb = requireClient();
  const { data: rows, error } = await sb
    .from("quotations")
    .select("*")
    .eq("id", id)
    .limit(1);
  assertNoError(error, "updateQuotation:find");
  const existing = rows?.[0];
  if (!existing) return null;

  if (
    approvalStatus === "Sent" &&
    existing.approval_status !== "Approved" &&
    existing.approval_status !== "Sent"
  ) {
    return { error: "Quotation must be Approved before marking as Sent." };
  }

  const now = new Date().toISOString();
  const { data: updatedRow, error: updErr } = await sb
    .from("quotations")
    .update({
      approval_status: approvalStatus,
      approved_by:
        approvalStatus === "Approved"
          ? `${executive.name} (${executive.role})`
          : existing.approved_by,
      updated_at: now,
    })
    .eq("id", id)
    .select("*")
    .single();
  assertNoError(updErr, "updateQuotation:update");

  if (approvalStatus === "Sent") {
    await sb
      .from("enquiries")
      .update({ stage: "Quotation Sent", updated_at: now })
      .eq("id", existing.enquiry_id);
  }

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "quotation.status_updated",
      entityType: "quotation",
      entityId: existing.id,
      summary: `${executive.role} updated ${existing.quotation_number} status to ${approvalStatus}.`,
    },
    sb
  );

  const [itemsRes, enqRes] = await Promise.all([
    sb.from("quotation_items").select("*").eq("quotation_id", id),
    sb.from("enquiries").select("*").eq("id", existing.enquiry_id).limit(1),
  ]);
  const enqRow = enqRes.data?.[0];
  const enquiriesById = new Map<string, EnquiryRecord>();
  if (enqRow) {
    const { data: clientRow } = await sb
      .from("clients")
      .select("*")
      .eq("id", enqRow.client_id)
      .limit(1);
    const clientsById = new Map<string, ClientRecord>();
    if (clientRow?.[0]) clientsById.set(clientRow[0].id, mapClientRow(clientRow[0]));
    const enq = mapEnquiryRow(enqRow, clientsById, new Map());
    enquiriesById.set(enq.id, enq);
  }

  const items: QuotationItem[] = (itemsRes.data || []).map((r) => ({
    id: r.id,
    label: r.label,
    category: r.category,
    quantity: Number(r.quantity),
    unitPriceInr: Number(r.unit_price_inr),
  }));

  return {
    quotation: mapQuotationRow(
      updatedRow,
      new Map([[id, items]]),
      enquiriesById
    ),
  };
}

// ---------------------------------------------------------------------------
// Projects & Tasks
// ---------------------------------------------------------------------------

export async function createProjectInSupabase(
  payload: {
    enquiryId?: string | null;
    clientName: string;
    title: string;
    description: string;
    category: string;
    owner: string;
    teamMembers: string[];
    startDate: string;
    deliveryDate: string;
    agreedBudgetInr: number;
    milestones?: { title: string; weight: number; dueDate: string }[];
  },
  executive: AuthenticatedExecutive
): Promise<InternalProjectRecord> {
  const sb = requireClient();
  const year = new Date().getFullYear();
  const projectCode = await nextCodeFromDb(
    sb,
    "projects",
    "project_code",
    `RAVS-PRJ-${year}-`,
    3
  );

  const resolvedEnquiryId = isUuid(payload.enquiryId) ? payload.enquiryId : null;
  const testingChecklist = [
    { item: "Functional requirements verified", passed: false },
    { item: "Security and edge-case checks passed", passed: false },
    { item: "Client handover documentation prepared", passed: false },
  ];

  const { data: projRow, error: projErr } = await sb
    .from("projects")
    .insert({
      project_code: projectCode,
      enquiry_id: resolvedEnquiryId,
      client_name: payload.clientName,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      owner: payload.owner,
      team_members: payload.teamMembers,
      start_date: payload.startDate,
      delivery_date: payload.deliveryDate,
      agreed_budget_inr: payload.agreedBudgetInr,
      actual_expenses_inr: 0,
      payment_status: "Unpaid",
      status: "Under Development",
      procurement_items: [],
      testing_checklist: testingChecklist,
      delivery_readiness: false,
      risks: [],
      notes: "",
    })
    .select("*")
    .single();
  assertNoError(projErr, "createProject:insert");

  const milestoneSpecs = payload.milestones?.length
    ? payload.milestones
    : [
        { title: "Architecture & Component Spec", weight: 20, dueDate: payload.startDate },
        { title: "Core Engineering & Hardware Build", weight: 40, dueDate: payload.deliveryDate },
        { title: "Integration & Validation Testing", weight: 25, dueDate: payload.deliveryDate },
        { title: "Handover & Documentation", weight: 15, dueDate: payload.deliveryDate },
      ];

  const { data: msRows, error: msErr } = await sb
    .from("project_milestones")
    .insert(
      milestoneSpecs.map((m) => ({
        project_id: projRow!.id,
        title: m.title,
        weight: m.weight,
        completed: false,
        due_date: m.dueDate,
      }))
    )
    .select("*");
  assertNoError(msErr, "createProject:insertMilestones");

  if (resolvedEnquiryId) {
    await sb
      .from("enquiries")
      .update({ stage: "In Progress", updated_at: new Date().toISOString() })
      .eq("id", resolvedEnquiryId);
  }

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "project.created",
      entityType: "project",
      entityId: projRow!.id,
      summary: `Converted/created internal project ${projectCode}: ${payload.title}.`,
    },
    sb
  );

  const milestones: ProjectMilestone[] = (msRows || []).map((m) => ({
    id: m.id,
    title: m.title,
    weight: Number(m.weight),
    completed: Boolean(m.completed),
    dueDate: m.due_date,
  }));

  return mapProjectRow(projRow, new Map([[projRow!.id, milestones]]));
}

export async function updateProjectInSupabase(
  idOrCode: string,
  body: Partial<InternalProjectRecord>,
  executive: AuthenticatedExecutive
): Promise<InternalProjectRecord | null> {
  const sb = requireClient();
  const query = isUuid(idOrCode)
    ? sb.from("projects").select("*").or(`id.eq.${idOrCode},project_code.eq.${idOrCode}`)
    : sb.from("projects").select("*").eq("project_code", idOrCode);
  const { data: rows, error } = await query.limit(1);
  assertNoError(error, "updateProject:find");
  const existing = rows?.[0];
  if (!existing) return null;

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (body.status) updates.status = body.status;
  if (body.paymentStatus) updates.payment_status = body.paymentStatus;
  if (typeof body.actualExpensesInr === "number") {
    updates.actual_expenses_inr = Math.max(0, body.actualExpensesInr);
  }
  if (Array.isArray(body.procurementItems)) updates.procurement_items = body.procurementItems;
  if (Array.isArray(body.testingChecklist)) updates.testing_checklist = body.testingChecklist;
  if (typeof body.deliveryReadiness === "boolean") updates.delivery_readiness = body.deliveryReadiness;
  if (Array.isArray(body.risks)) updates.risks = body.risks;
  if (typeof body.notes === "string") updates.notes = body.notes;

  const { data: updatedRow, error: updErr } = await sb
    .from("projects")
    .update(updates)
    .eq("id", existing.id)
    .select("*")
    .single();
  assertNoError(updErr, "updateProject:update");

  let milestones: ProjectMilestone[] = [];
  if (Array.isArray(body.milestones)) {
    await sb.from("project_milestones").delete().eq("project_id", existing.id);
    if (body.milestones.length > 0) {
      const { data: msRows, error: msErr } = await sb
        .from("project_milestones")
        .insert(
          body.milestones.map((m) => ({
            ...(isUuid(m.id) ? { id: m.id } : {}),
            project_id: existing.id,
            title: m.title,
            weight: m.weight,
            completed: m.completed,
            due_date: m.dueDate,
          }))
        )
        .select("*");
      assertNoError(msErr, "updateProject:milestones");
      milestones = (msRows || []).map((m) => ({
        id: m.id,
        title: m.title,
        weight: Number(m.weight),
        completed: Boolean(m.completed),
        dueDate: m.due_date,
      }));
    }
  } else {
    const { data: msRows } = await sb
      .from("project_milestones")
      .select("*")
      .eq("project_id", existing.id)
      .order("created_at", { ascending: true });
    milestones = (msRows || []).map((m) => ({
      id: m.id,
      title: m.title,
      weight: Number(m.weight),
      completed: Boolean(m.completed),
      dueDate: m.due_date,
    }));
  }

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "project.updated",
      entityType: "project",
      entityId: existing.id,
      summary: `${executive.role} updated project ${existing.project_code} (${updatedRow!.status}).`,
    },
    sb
  );

  return mapProjectRow(updatedRow, new Map([[existing.id, milestones]]));
}

export async function createTaskInSupabase(
  payload: {
    projectId: string;
    title: string;
    description: string;
    assignee: string;
    priority: ProjectTask["priority"];
    dueDate: string;
  },
  executive: AuthenticatedExecutive
): Promise<ProjectTask> {
  const sb = requireClient();
  const resolvedProjectId = isUuid(payload.projectId)
    ? payload.projectId
    : await ensureGeneralProjectId(sb);

  const { data: projRow } = await sb
    .from("projects")
    .select("title")
    .eq("id", resolvedProjectId)
    .limit(1);

  const { data: taskRow, error } = await sb
    .from("project_tasks")
    .insert({
      project_id: resolvedProjectId,
      title: payload.title,
      description: payload.description,
      assignee: payload.assignee,
      status: "Backlog",
      priority: payload.priority,
      due_date: payload.dueDate,
    })
    .select("*")
    .single();
  assertNoError(error, "createTask:insert");

  const task: ProjectTask = {
    id: taskRow!.id,
    projectId: taskRow!.project_id,
    projectTitle: projRow?.[0]?.title || "General Engineering",
    title: taskRow!.title,
    description: taskRow!.description || "",
    assignee: taskRow!.assignee,
    status: taskRow!.status,
    priority: taskRow!.priority,
    dueDate: taskRow!.due_date,
    createdAt: taskRow!.created_at,
    updatedAt: taskRow!.updated_at,
  };

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "task.created",
      entityType: "task",
      entityId: task.id,
      summary: `Created task "${task.title}" assigned to ${task.assignee}.`,
    },
    sb
  );

  return task;
}

export async function updateTaskInSupabase(
  id: string,
  patch: { status?: ProjectTask["status"]; priority?: ProjectTask["priority"] },
  executive: AuthenticatedExecutive
): Promise<ProjectTask | null> {
  const sb = requireClient();
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.status) updates.status = patch.status;
  if (patch.priority) updates.priority = patch.priority;

  const { data: taskRow, error } = await sb
    .from("project_tasks")
    .update(updates)
    .eq("id", id)
    .select("*")
    .limit(1);
  assertNoError(error, "updateTask");
  const row = taskRow?.[0];
  if (!row) return null;

  const { data: projRow } = await sb
    .from("projects")
    .select("title")
    .eq("id", row.project_id)
    .limit(1);

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "task.updated",
      entityType: "task",
      entityId: row.id,
      summary: `Moved task "${row.title}" to ${row.status}.`,
    },
    sb
  );

  return {
    id: row.id,
    projectId: row.project_id,
    projectTitle: projRow?.[0]?.title || "General Engineering",
    title: row.title,
    description: row.description || "",
    assignee: row.assignee,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Finance, Content & Settings
// ---------------------------------------------------------------------------

export async function recordFinanceEntryInSupabase(
  entry:
    | {
        entryType: "expense";
        projectId: string | null;
        category: "Hardware" | "Software" | "Other";
        description: string;
        amountInr: number;
        recordType: "Estimated" | "Recorded";
        incurredAt: string;
      }
    | {
        entryType: "payment";
        projectId: string | null;
        clientName: string;
        paymentType: "Advance" | "Milestone" | "Final";
        amountInr: number;
        status: "Expected" | "Received";
      },
  executive: AuthenticatedExecutive
) {
  const sb = requireClient();
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const resolvedProjectId = isUuid(entry.projectId) ? entry.projectId : null;

  let projectRow: { id: string; title: string; actual_expenses_inr: number } | null =
    null;
  if (resolvedProjectId) {
    const { data } = await sb
      .from("projects")
      .select("id, title, actual_expenses_inr")
      .eq("id", resolvedProjectId)
      .limit(1);
    projectRow = data?.[0] ?? null;
  }

  if (entry.entryType === "expense") {
    const amount = round2(entry.amountInr);
    const { data: row, error } = await sb
      .from("expenses")
      .insert({
        project_id: resolvedProjectId,
        category: entry.category,
        description: entry.description,
        amount_inr: amount,
        record_type: entry.recordType,
        incurred_at: entry.incurredAt,
        recorded_by: `${executive.name} (${executive.role})`,
      })
      .select("*")
      .single();
    assertNoError(error, "finance:insertExpense");

    if (projectRow && entry.recordType === "Recorded") {
      await sb
        .from("projects")
        .update({
          actual_expenses_inr: round2(Number(projectRow.actual_expenses_inr) + amount),
          updated_at: new Date().toISOString(),
        })
        .eq("id", projectRow.id);
    }

    await appendAuditLogInSupabase(
      {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "finance.expense_recorded",
        entityType: "expense",
        entityId: row!.id,
        summary: `Added ${entry.recordType} ${entry.category} expense: INR ${amount}.`,
      },
      sb
    );

    return {
      id: row!.id,
      projectId: row!.project_id,
      projectTitle: projectRow?.title || "General Operations",
      category: row!.category,
      description: row!.description,
      amountInr: Number(row!.amount_inr),
      recordType: row!.record_type,
      incurredAt: row!.incurred_at,
      recordedBy: row!.recorded_by,
      createdAt: row!.created_at,
    };
  }

  const amount = round2(entry.amountInr);
  const now = new Date().toISOString();
  const { data: row, error } = await sb
    .from("payments")
    .insert({
      project_id: resolvedProjectId,
      client_name: entry.clientName,
      payment_type: entry.paymentType,
      amount_inr: amount,
      status: entry.status,
      received_at: entry.status === "Received" ? now : null,
      recorded_by: `${executive.name} (${executive.role})`,
    })
    .select("*")
    .single();
  assertNoError(error, "finance:insertPayment");

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "finance.payment_recorded",
      entityType: "payment",
      entityId: row!.id,
      summary: `Added ${entry.status} ${entry.paymentType} payment: INR ${amount}.`,
    },
    sb
  );

  return {
    id: row!.id,
    projectId: row!.project_id,
    projectTitle: projectRow?.title || "General Engagement",
    clientName: row!.client_name,
    paymentType: row!.payment_type,
    amountInr: Number(row!.amount_inr),
    status: row!.status,
    receivedAt: row!.received_at,
    recordedBy: row!.recorded_by,
    createdAt: row!.created_at,
  };
}

export async function updateContentInSupabase(
  body: {
    target?: "project" | "service" | "announcement";
    slug?: string;
    id?: string;
    status?: string;
    publishStatus?: PublishStatus;
    title?: string;
    bodyText?: string;
  },
  executive: AuthenticatedExecutive
) {
  const sb = requireClient();
  await ensureSeedData(sb);

  if (body.target === "project" && body.slug) {
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.publishStatus) updates.publish_status = body.publishStatus;
    if (body.status) updates.status = body.status;

    const { data, error } = await sb
      .from("public_projects")
      .update(updates)
      .eq("slug", body.slug)
      .select("*")
      .limit(1);
    assertNoError(error, "content:updateProject");
    if (!data?.[0]) return null;
    const mapped = mapPublicProjectRow(data[0]);

    await appendAuditLogInSupabase(
      {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "cms.project_updated",
        entityType: "public_project",
        entityId: mapped.slug,
        summary: `Updated public project "${mapped.name}" (status: ${mapped.status}, visibility: ${mapped.publishStatus}).`,
      },
      sb
    );
    return mapped;
  }

  if (body.target === "service" && body.slug) {
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.publishStatus) updates.publish_status = body.publishStatus;

    const { data, error } = await sb
      .from("services")
      .update(updates)
      .eq("slug", body.slug)
      .select("*")
      .limit(1);
    assertNoError(error, "content:updateService");
    if (!data?.[0]) return null;
    const mapped = mapServiceRow(data[0]);

    await appendAuditLogInSupabase(
      {
        actorId: executive.id,
        actorName: executive.name,
        actorRole: executive.role,
        action: "cms.service_updated",
        entityType: "service",
        entityId: mapped.slug,
        summary: `Updated service "${mapped.title}" visibility to ${mapped.status}.`,
      },
      sb
    );
    return mapped;
  }

  if (body.target === "announcement") {
    const { data: settingsRows, error: fetchErr } = await sb
      .from("company_settings")
      .select("*")
      .eq("singleton_key", "primary")
      .limit(1);
    assertNoError(fetchErr, "content:fetchSettings");
    const row = settingsRows?.[0];
    if (!row) return null;

    const announcements = Array.isArray(row.announcements)
      ? [...row.announcements]
      : [];

    if (body.id) {
      const target = announcements.find((a) => a.id === body.id);
      if (!target) return null;
      if (body.publishStatus) target.status = body.publishStatus;
      await sb
        .from("company_settings")
        .update({ announcements, updated_at: new Date().toISOString() })
        .eq("singleton_key", "primary");
      return target;
    }

    if (body.title && body.bodyText) {
      const ann = {
        id: generateId(),
        title: body.title.trim(),
        body: body.bodyText.trim(),
        status: (body.publishStatus || "draft") as PublishStatus,
        createdAt: new Date().toISOString(),
      };
      announcements.unshift(ann);
      await sb
        .from("company_settings")
        .update({ announcements, updated_at: new Date().toISOString() })
        .eq("singleton_key", "primary");

      await appendAuditLogInSupabase(
        {
          actorId: executive.id,
          actorName: executive.name,
          actorRole: executive.role,
          action: "cms.announcement_created",
          entityType: "announcement",
          entityId: ann.id,
          summary: `Created announcement "${ann.title}" (${ann.status}).`,
        },
        sb
      );
      return ann;
    }
  }

  return null;
}

export async function updateSettingsInSupabase(
  body: Partial<CompanySettingsRecord>,
  executive: AuthenticatedExecutive
): Promise<CompanySettingsRecord> {
  const sb = requireClient();
  await ensureSeedData(sb);

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (typeof body.description === "string" && body.description.trim().length >= 20) {
    updates.description = body.description.trim();
  }
  if (typeof body.primaryTagline === "string" && body.primaryTagline.trim()) {
    updates.primary_tagline = body.primaryTagline.trim();
  }
  if (typeof body.secondaryTagline === "string" && body.secondaryTagline.trim()) {
    updates.secondary_tagline = body.secondaryTagline.trim();
  }

  const { error } = await sb
    .from("company_settings")
    .update(updates)
    .eq("singleton_key", "primary");
  assertNoError(error, "settings:update");

  if (Array.isArray(body.executives) && body.executives.length === 5) {
    for (const exec of body.executives) {
      await sb
        .from("executive_profiles")
        .update({
          full_name: exec.name,
          designation: exec.designation,
          department: exec.department,
          title_approval_pending: exec.titleApprovalPending,
          dashboard_access: exec.dashboardAccess,
          responsibilities: exec.responsibilities,
        })
        .eq("slug", exec.slug);
    }
  }

  await appendAuditLogInSupabase(
    {
      actorId: executive.id,
      actorName: executive.name,
      actorRole: executive.role,
      action: "settings.updated",
      entityType: "company_settings",
      entityId: "primary",
      summary: `${executive.role} updated RAVS TECH company & leadership configuration.`,
    },
    sb
  );

  const state = await loadSupabaseState();
  return state.companySettings;
}
