import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_COMPANY_SETTINGS } from "@/config/company";
import { PUBLIC_PROJECTS } from "@/data/projects";
import { SOLUTION_CATEGORIES } from "@/data/solutions";
import type {
  AdminUserRecord,
  AuditLogRecord,
  ClientRecord,
  CompanySettingsRecord,
  ConversationRecord,
  EnquiryRecord,
  ExpenseRecord,
  InternalNoteRecord,
  InternalProjectRecord,
  MessageRecord,
  NotificationAttemptRecord,
  NotificationJobRecord,
  PaymentRecord,
  ProjectTask,
  PublicProject,
  QuotationRecord,
  SolutionCategory,
} from "@/types";

export interface LocalDatabaseState {
  sequenceEnquiry: number;
  sequenceQuotation: number;
  sequenceProject: number;
  adminUsers: AdminUserRecord[];
  clients: ClientRecord[];
  enquiries: EnquiryRecord[];
  conversations: ConversationRecord[];
  messages: MessageRecord[];
  internalNotes: InternalNoteRecord[];
  notificationJobs: NotificationJobRecord[];
  notificationAttempts: NotificationAttemptRecord[];
  quotations: QuotationRecord[];
  projects: InternalProjectRecord[];
  tasks: ProjectTask[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  auditLogs: AuditLogRecord[];
  publicProjects: PublicProject[];
  services: SolutionCategory[];
  companySettings: CompanySettingsRecord;
}

const DATA_DIR = path.join(process.cwd(), ".ravs-local-data");
const DB_FILE = path.join(DATA_DIR, "ravs-store.json");

function createInitialState(): LocalDatabaseState {
  return {
    sequenceEnquiry: 0,
    sequenceQuotation: 0,
    sequenceProject: 0,
    adminUsers: [],
    clients: [],
    enquiries: [],
    conversations: [],
    messages: [],
    internalNotes: [],
    notificationJobs: [],
    notificationAttempts: [],
    quotations: [],
    projects: [],
    tasks: [],
    expenses: [],
    payments: [],
    auditLogs: [],
    publicProjects: structuredClone(PUBLIC_PROJECTS),
    services: structuredClone(SOLUTION_CATEGORIES),
    companySettings: structuredClone(DEFAULT_COMPANY_SETTINGS),
  };
}

let inMemoryFallback: LocalDatabaseState | null = null;

function ensureDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

export function getStoreFilePath(): string {
  return process.env.RAVS_TEST_STORE_PATH || DB_FILE;
}

export function readDatabase(): LocalDatabaseState {
  const filePath = getStoreFilePath();
  if (process.env.VITEST && !process.env.RAVS_TEST_STORE_PATH) {
    if (!inMemoryFallback) inMemoryFallback = createInitialState();
    return inMemoryFallback;
  }

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      const defaults = createInitialState();
      return {
        ...defaults,
        ...parsed,
        adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : [],
        publicProjects: parsed.publicProjects?.length
          ? parsed.publicProjects
          : defaults.publicProjects,
        services: parsed.services?.length ? parsed.services : defaults.services,
        companySettings: parsed.companySettings ?? defaults.companySettings,
      };
    }
  } catch {
    // Fall through to initialize clean database
  }

  const initial = createInitialState();
  writeDatabase(initial);
  return initial;
}

export function writeDatabase(state: LocalDatabaseState): void {
  if (process.env.VITEST && !process.env.RAVS_TEST_STORE_PATH) {
    inMemoryFallback = state;
    return;
  }
  const filePath = getStoreFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  if (ensureDir() || fs.existsSync(dir)) {
    fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), "utf8");
    fs.renameSync(tempPath, filePath);
  }
}

export function mutateDatabase<T>(updater: (state: LocalDatabaseState) => T): T {
  const state = readDatabase();
  const result = updater(state);
  writeDatabase(state);
  return result;
}

export function resetTestDatabase(): void {
  inMemoryFallback = createInitialState();
  const testPath = process.env.RAVS_TEST_STORE_PATH;
  if (testPath && fs.existsSync(testPath)) {
    fs.unlinkSync(testPath);
  }
}

function getSupabaseServiceConfig(): { url: string; key: string } | null {
  if (process.env.VITEST) return null;
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (
    !url ||
    !key ||
    url.includes("your-project.supabase.co") ||
    key.includes("your-supabase")
  ) {
    return null;
  }
  return { url, key };
}

export function isSupabaseServiceConfigured(): boolean {
  return Boolean(getSupabaseServiceConfig());
}

/**
 * Loads the full database state from Supabase when configured, or from the local JSON store.
 */
export async function getDatabase(): Promise<LocalDatabaseState> {
  if (isSupabaseServiceConfigured()) {
    const { loadSupabaseState } = await import("./supabase-repo");
    return loadSupabaseState();
  }
  return readDatabase();
}

/**
 * Server-side Supabase client (uses service role key ONLY on the server).
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const config = getSupabaseServiceConfig();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function nextEnquiryReference(state: LocalDatabaseState): string {
  state.sequenceEnquiry += 1;
  const year = new Date().getFullYear();
  return `RAVS-${year}-${String(state.sequenceEnquiry).padStart(4, "0")}`;
}

export function nextQuotationNumber(state: LocalDatabaseState): string {
  state.sequenceQuotation += 1;
  const year = new Date().getFullYear();
  return `RAVS-QT-${year}-${String(state.sequenceQuotation).padStart(4, "0")}`;
}

export function nextProjectCode(state: LocalDatabaseState): string {
  state.sequenceProject += 1;
  const year = new Date().getFullYear();
  return `RAVS-PRJ-${year}-${String(state.sequenceProject).padStart(3, "0")}`;
}

export function appendAuditLog(
  state: LocalDatabaseState,
  entry: Omit<AuditLogRecord, "id" | "createdAt">
): void {
  state.auditLogs.unshift({
    id: generateId(),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (state.auditLogs.length > 500) {
    state.auditLogs.length = 500;
  }
}
