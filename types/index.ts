export type OperationalMode = "local" | "integration" | "production";

export type ExecutiveRoleCode = "CEO" | "CTO" | "CSMO" | "CEMO" | "CFOO";

export type SystemRole = "SUPER_ADMIN" | "CO_FOUNDER" | "VIEWER";

export type AccountStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "DELETED";

export interface UserPermissions {
  viewDashboard: boolean;
  manageEnquiries: boolean;
  manageProjects: boolean;
  manageCoFounders: boolean;
  manageUsers: boolean;
  viewNotifications: boolean;
  viewActivityLogs: boolean;
  manageSettings: boolean;
}

export interface ExecutiveProfile {
  id: string;
  slug: string;
  name: string;
  initials: string;
  roleCode: ExecutiveRoleCode | string;
  designation: string;
  department: string;
  titleApprovalPending: boolean;
  dashboardAccess: boolean;
  responsibilities: string[];
  visualizationKey: "ceo" | "cto" | "csmo" | "cemo" | "cfoo";
  accentColor: string;
  orbitAngle: number;
  // Additive leadership & synchronization fields
  biography?: string;
  technicalSkills?: string[];
  linkedinUrl?: string;
  profilePhotoUrl?: string;
  displayOrder?: number;
  showOnPublicLeadership?: boolean;
  showInSolarSystem?: boolean;
  isActive?: boolean;
  accountUserId?: string | null;
}

export interface AdminUserRecord {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  executiveDesignation: string;
  department: string;
  role: SystemRole;
  status: AccountStatus;
  executiveProfileId: string | null;
  passwordHash: string;
  passwordSalt: string;
  mustChangePassword: boolean;
  tempPasswordExpiresAt: string | null;
  sessionVersion: number;
  permissions: UserPermissions;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type PublicAdminUser = Omit<AdminUserRecord, "passwordHash" | "passwordSalt">;

export interface ProcessStep {
  number: string;
  title: string;
  summary: string;
  deliverables: string[];
}

export interface TechnologyNode {
  slug: string;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  applications: string[];
  capabilities: string[];
  relatedSolutionSlugs: string[];
  relatedProjectSlugs: string[];
  color: string;
  position: [number, number, number];
}

export interface SolutionCategory {
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  detailedExplanation: string;
  offerings: string[];
  applications: string[];
  technologies: string[];
  relatedProjectSlugs: string[];
  disclaimer?: string;
  iconName: string;
  status: "draft" | "published" | "archived";
}

export type ProjectStatus =
  | "Concept"
  | "Research"
  | "Under Development"
  | "Prototype"
  | "Testing"
  | "Completed";

export type PublishStatus = "draft" | "published" | "archived";

export interface PublicProject {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  problemStatement: string;
  proposedSolution: string;
  technologyDomains: string[];
  technologyStack: string[];
  architecture: string[];
  status: ProjectStatus;
  publishStatus: PublishStatus;
  applicationAreas: string[];
  futureImprovements: string[];
  relatedProjectSlugs: string[];
  visualizationType:
    | "multi-agent"
    | "factory-guardian"
    | "smart-city"
    | "projector"
    | "brake-monitor"
    | "document-verify"
    | "voice-assistant"
    | "stock-trend"
    | "digital-twin";
  disclaimer?: string;
}

export type EnquiryCategory =
  | "Artificial Intelligence"
  | "Machine Learning"
  | "Robotics"
  | "IoT"
  | "Industrial Automation"
  | "Software Development"
  | "Website Development"
  | "Academic Project"
  | "Mechanical Engineering"
  | "Research and Development"
  | "Other";

export type EnquiryStage =
  | "New"
  | "Reviewed"
  | "Contacted"
  | "Under Discussion"
  | "Requirement Analysis"
  | "Quotation Sent"
  | "Negotiation"
  | "Confirmed"
  | "In Progress"
  | "Testing"
  | "Ready for Delivery"
  | "Resolved"
  | "Completed"
  | "Closed"
  | "Archived";

export type PriorityLevel = "Low" | "Medium" | "High" | "Urgent";

export interface ClientRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryRecord {
  id: string;
  referenceId: string; // e.g., RAVS-2026-0001
  trackingTokenHash: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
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
  consentAccepted: boolean;
  stage: EnquiryStage;
  priority: PriorityLevel;
  assignedExecutiveId: string | null;
  assignedExecutiveName: string | null;
  followUpDate: string | null;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationRecord {
  id: string;
  enquiryId: string;
  referenceId: string;
  clientName: string;
  projectTitle: string;
  status: "Open" | "Awaiting Client" | "Awaiting RAVS" | "Resolved";
  unreadByCeo: number;
  unreadByCto: number;
  lastRespondedBy: string | null;
  lastMessageAt: string;
  createdAt: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  enquiryId: string;
  senderType: "client" | "executive" | "system";
  senderId: string | null;
  senderName: string;
  senderRole?: string;
  body: string;
  createdAt: string;
}

export interface InternalNoteRecord {
  id: string;
  enquiryId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: string;
}

export type NotificationChannel = "whatsapp_ceo" | "whatsapp_cto" | "email_company";

export type NotificationState =
  | "queued"
  | "submitted"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export interface NotificationJobRecord {
  id: string;
  enquiryId: string;
  referenceId: string;
  channel: NotificationChannel;
  recipientLabel: string;
  recipientMasked: string;
  provider: "meta_whatsapp_cloud" | "resend" | "gmail_smtp" | "gmail_oauth" | "local_test";
  mode: OperationalMode;
  state: NotificationState;
  providerMessageId: string | null;
  attemptCount: number;
  maxAttempts: number;
  lastError: string | null;
  payloadPreview: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationAttemptRecord {
  id: string;
  jobId: string;
  attemptNumber: number;
  provider: string;
  status: "succeeded" | "failed" | "simulated";
  httpStatus: number | null;
  responseSummary: string;
  createdAt: string;
}

export type ServiceTier = "Basic" | "Advanced" | "Premium";

export interface QuotationItem {
  id: string;
  label: string;
  category: "Component" | "Software" | "Hardware" | "Labour" | "Other";
  quantity: number;
  unitPriceInr: number;
}

export interface QuotationMilestone {
  label: string;
  percentage: number;
  amountInr: number;
}

export interface QuotationRecord {
  id: string;
  quotationNumber: string;
  enquiryId: string;
  referenceId: string;
  clientName: string;
  clientEmail: string;
  organization: string;
  projectTitle: string;
  projectDescription: string;
  tier: ServiceTier;
  items: QuotationItem[];
  subtotalInr: number;
  discountInr: number;
  totalInr: number;
  advanceInr: number;
  remainingInr: number;
  milestones: QuotationMilestone[];
  validUntil: string;
  estimatedDeliveryDate: string;
  approvalStatus: "Draft" | "Pending Approval" | "Approved" | "Sent" | "Accepted" | "Rejected";
  approvedBy: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  weight: number;
  completed: boolean;
  dueDate: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  projectTitle: string;
  title: string;
  description: string;
  assignee: string;
  status: "Backlog" | "In Progress" | "Review" | "Done";
  priority: PriorityLevel;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface InternalProjectRecord {
  id: string;
  projectCode: string;
  enquiryId: string | null;
  clientName: string;
  title: string;
  description: string;
  category: EnquiryCategory;
  owner: string;
  teamMembers: string[];
  startDate: string;
  deliveryDate: string;
  agreedBudgetInr: number;
  actualExpensesInr: number;
  paymentStatus: "Unpaid" | "Advance Received" | "Partially Paid" | "Paid";
  status: ProjectStatus;
  milestones: ProjectMilestone[];
  procurementItems: { item: string; status: "Pending" | "Ordered" | "Received" }[];
  testingChecklist: { item: string; passed: boolean }[];
  deliveryReadiness: boolean;
  risks: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  projectId: string | null;
  projectTitle: string;
  category: "Hardware" | "Software" | "Other";
  description: string;
  amountInr: number;
  recordType: "Estimated" | "Recorded";
  incurredAt: string;
  recordedBy: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  projectId: string | null;
  projectTitle: string;
  clientName: string;
  paymentType: "Advance" | "Milestone" | "Final";
  amountInr: number;
  status: "Expected" | "Received";
  receivedAt: string | null;
  recordedBy: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  result?: "SUCCESS" | "FAILURE" | "DENIED";
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  status: PublishStatus;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  status: PublishStatus;
}

export interface CompanySettingsRecord {
  companyName: string;
  primaryTagline: string;
  secondaryTagline: string;
  philosophy: string;
  description: string;
  location: string;
  publicEmail: string;
  executives: ExecutiveProfile[];
  announcements: AnnouncementItem[];
  faqs: FaqItem[];
  updatedAt: string;
}

export interface AuthenticatedExecutive {
  id: string;
  email: string;
  username?: string;
  name: string;
  role: "CEO" | "CTO" | "SUPER_ADMIN" | "CO_FOUNDER" | "VIEWER";
  systemRole?: SystemRole;
  designation: string;
  authProvider: "supabase" | "local_session" | "admin_store";
  mfaEnabled: boolean;
  mustChangePassword?: boolean;
  permissions?: UserPermissions;
  sessionVersion?: number;
  executiveProfileId?: string | null;
}
