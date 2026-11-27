import crypto from "crypto";
import { z } from "zod";
import { ENQUIRY_CATEGORIES, ENQUIRY_STAGES } from "@/config/company";
import type { OperationalMode } from "@/types";

export function getOperationalMode(): OperationalMode {
  const mode = (process.env.NOTIFICATION_MODE || "local").toLowerCase();
  if (mode === "production" || mode === "integration") return mode;
  return "local";
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateTrackingToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Strip CR/LF to prevent email header injection and sanitize control chars.
 */
export function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n\0]+/g, " ").trim().slice(0, 240);
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function maskPhoneNumber(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 6) return "******";
  return `${clean.slice(0, 4)}****${clean.slice(-2)}`;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

/**
 * Verify Meta WhatsApp Webhook X-Hub-Signature-256 header
 */
export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string | undefined
): boolean {
  if (!appSecret || !signatureHeader) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;
  const expected =
    "sha256=" +
    crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  return safeEqual(expected, signatureHeader);
}

/**
 * Verify generic HMAC-SHA256 webhook signature (e.g., email webhook)
 */
export function verifyHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined
): boolean {
  if (!secret || !signatureHeader) return false;
  const normalized = signatureHeader.replace(/^sha256=/, "");
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
  return safeEqual(expected, normalized);
}

/**
 * Simple in-memory sliding-window rate limiter per IP + bucket.
 * Suitable for single-instance & dev; swap for Upstash/Redis in multi-region prod.
 */
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit = 15,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const entry = rateLimitBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    const next = { count: 1, resetAt: now + windowMs };
    rateLimitBuckets.set(key, next);
    return { allowed: true, remaining: limit - 1, resetAt: next.resetAt };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }
  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count, resetAt: entry.resetAt };
}

export function resetRateLimitStore(): void {
  rateLimitBuckets.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

// ============================================================================
// Zod Input Validation Schemas
// ============================================================================

export const enquirySubmissionSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number")
    .max(24)
    .regex(/^[+0-9\s\-()]+$/, "Phone number contains invalid characters"),
  organization: z.string().trim().max(160).optional().default(""),
  intent: z.string().trim().min(2).max(80).optional().default("Start a New Project"),
  category: z.enum(ENQUIRY_CATEGORIES as [string, ...string[]]),
  projectTitle: z
    .string()
    .trim()
    .min(3, "Project title must be at least 3 characters")
    .max(160),
  description: z
    .string()
    .trim()
    .min(15, "Please describe your project requirements (at least 15 characters)")
    .max(4000),
  estimatedBudgetInr: z.string().trim().max(80).optional().default("To be discussed (INR)"),
  expectedDeadline: z.string().trim().max(80).optional().default("Flexible"),
  hardwareRequirements: z.string().trim().max(2000).optional().default(""),
  softwareRequirements: z.string().trim().max(2000).optional().default(""),
  additionalInfo: z.string().trim().max(2000).optional().default(""),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: "Privacy and communication consent is required" }),
  }),
  idempotencyKey: z.string().trim().max(120).optional(),
  // Spam honeypot — must remain empty
  website: z.string().max(0, "Spam check failed").optional().default(""),
});

export const clientMessageSchema = z.object({
  referenceId: z.string().trim().regex(/^RAVS-\d{4}-\d{4,}$/, "Invalid enquiry reference ID"),
  trackingToken: z.string().trim().min(12, "Valid secure access token is required"),
  body: z.string().trim().min(1, "Message cannot be empty").max(2500),
});

export const adminEnquiryUpdateSchema = z.object({
  stage: z.enum(ENQUIRY_STAGES as [string, ...string[]]).optional(),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).optional(),
  assignedExecutiveId: z.string().nullable().optional(),
  assignedExecutiveName: z.string().nullable().optional(),
  followUpDate: z.string().nullable().optional(),
  internalNote: z.string().trim().min(1).max(2000).optional(),
});

export const adminReplySchema = z.object({
  body: z.string().trim().min(1, "Reply cannot be empty").max(4000),
  conversationStatus: z.enum(["Open", "Awaiting Client", "Awaiting RAVS", "Resolved"]).optional(),
});

export const quotationCreateSchema = z.object({
  enquiryId: z.string().min(1),
  tier: z.enum(["Basic", "Advanced", "Premium"]),
  projectDescription: z.string().trim().min(5).max(3000),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().trim().min(1).max(200),
        category: z.enum(["Component", "Software", "Hardware", "Labour", "Other"]),
        quantity: z.number().positive(),
        unitPriceInr: z.number().nonnegative(),
      })
    )
    .min(1, "At least one line item is required"),
  discountInr: z.number().nonnegative().default(0),
  advancePercentage: z.number().min(0).max(100).default(40),
  validUntil: z.string().min(4),
  estimatedDeliveryDate: z.string().min(4),
  approvalStatus: z
    .enum(["Draft", "Pending Approval", "Approved", "Sent", "Accepted", "Rejected"])
    .optional(),
});

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}
