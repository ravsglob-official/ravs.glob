import crypto from "crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { COMPANY_INFO, OFFICIAL_EXECUTIVES } from "@/config/company";
import { generateAssistantReply } from "@/lib/assistant/engine";
import {
  authenticateExecutive,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session";
import { readDatabase, resetTestDatabase } from "@/lib/database/store";
import {
  applyVerifiedWebhookStatus,
  executeNotificationJob,
} from "@/lib/notifications/orchestrator";
import {
  enquirySubmissionSchema,
  verifyHmacSignature,
  verifyMetaWebhookSignature,
} from "@/lib/security";
import {
  calculateProjectProgress,
  calculateQuotationTotals,
} from "@/services/business";
import {
  createClientEnquiry,
  lookupTrackedEnquiry,
  postClientTrackedMessage,
} from "@/services/enquiries";
import type { InternalProjectRecord } from "@/types";

describe("RAVS TECH Core Platform, Notifications & Security", () => {
  beforeEach(() => {
    resetTestDatabase();
  });

  it("enforces strict RAVS TECH branding and protects executive phone numbers from public config", () => {
    const serialized = JSON.stringify({ COMPANY_INFO, OFFICIAL_EXECUTIVES });
    expect(serialized.toLowerCase()).not.toContain("project nexus");
    expect(COMPANY_INFO.name).toBe("RAVS TECH");
    expect(OFFICIAL_EXECUTIVES).toHaveLength(5);
    expect(serialized).not.toContain("9003630276");
    expect(serialized).not.toContain("6385405671");
  });

  it("validates enquiry inputs and blocks spam honeypot payloads", () => {
    const valid = enquirySubmissionSchema.safeParse({
      fullName: "Arun Kumar",
      email: "arun@example.com",
      phone: "+91 98765 43210",
      organization: "Coimbatore Precision Labs",
      category: "IoT",
      projectTitle: "ESP32 Telemetry Node",
      description: "Need an ESP32 temperature and vibration monitoring prototype with web dashboard.",
      consentAccepted: true,
      website: "",
    });
    expect(valid.success).toBe(true);

    const spam = enquirySubmissionSchema.safeParse({
      fullName: "Bot",
      email: "bot@spam.test",
      phone: "1234567890",
      category: "IoT",
      projectTitle: "Spam",
      description: "Spam payload with filled honeypot field here.",
      consentAccepted: true,
      website: "https://spam.example",
    });
    expect(spam.success).toBe(false);
  });

  it("creates one enquiry record with 3 independent notification jobs (CEO WA, CTO WA, Company Email) and prevents duplicates", async () => {
    const output = await createClientEnquiry(
      {
        fullName: "Priya Menon",
        email: "priya@example.com",
        phone: "+91 98400 12345",
        organization: "Tech Innovators",
        intent: "Start a New Project",
        category: "Artificial Intelligence",
        projectTitle: "Multi-Agent Research Portal",
        description: "Building an automated engineering document review assistant with approval gates.",
        estimatedBudgetInr: "₹75,000 – ₹2,00,000",
        expectedDeadline: "2026-12-20",
        hardwareRequirements: "",
        softwareRequirements: "Next.js and Python API",
        additionalInfo: "",
        consentAccepted: true,
        idempotencyKey: "idem-test-001",
      },
      { mode: "local" }
    );

    expect(output.duplicatePrevented).toBe(false);
    expect(output.enquiry.referenceId).toMatch(/^RAVS-\d{4}-0001$/);
    expect(output.trackingToken).toBeTruthy();
    expect(output.notificationJobs).toHaveLength(3);

    const channels = output.notificationJobs.map((j) => j.channel).sort();
    expect(channels).toEqual(["email_company", "whatsapp_ceo", "whatsapp_cto"]);

    // Local test mode must never mark jobs as 'delivered' or 'read'
    for (const job of output.notificationJobs) {
      expect(job.provider).toBe("local_test");
      expect(job.state).toBe("submitted");
    }

    // Duplicate submission with same idempotencyKey must not create a second enquiry
    const duplicate = await createClientEnquiry(
      {
        fullName: "Priya Menon",
        email: "priya@example.com",
        phone: "+91 98400 12345",
        organization: "Tech Innovators",
        intent: "Start a New Project",
        category: "Artificial Intelligence",
        projectTitle: "Multi-Agent Research Portal",
        description: "Building an automated engineering document review assistant with approval gates.",
        estimatedBudgetInr: "₹75,000 – ₹2,00,000",
        expectedDeadline: "2026-12-20",
        hardwareRequirements: "",
        softwareRequirements: "Next.js and Python API",
        additionalInfo: "",
        consentAccepted: true,
        idempotencyKey: "idem-test-001",
      },
      { mode: "local" }
    );

    expect(duplicate.duplicatePrevented).toBe(true);
    expect(duplicate.enquiry.referenceId).toBe(output.enquiry.referenceId);
    expect(readDatabase().enquiries).toHaveLength(1);
    expect(readDatabase().notificationJobs).toHaveLength(3);
  });

  it("preserves enquiry during partial provider failure and supports independent job retry", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "12345";
    process.env.WHATSAPP_TEMPLATE_NAME = "ravs_alert";
    process.env.EMAIL_PROVIDER_API_KEY = "test-email-key";
    process.env.EMAIL_FROM = "RAVS TECH <notify@ravstech.in>";

    let waCall = 0;
    const mockWhatsAppFetch = (async () => {
      waCall += 1;
      if (waCall === 1) {
        return new Response(JSON.stringify({ error: { message: "Rate limit" } }), {
          status: 429,
        });
      }
      return new Response(JSON.stringify({ messages: [{ id: `wamid.ok.${waCall}` }] }), {
        status: 200,
      });
    }) as typeof fetch;

    const mockEmailFetch = (async () =>
      new Response(JSON.stringify({ id: "email_msg_1" }), { status: 200 })) as typeof fetch;

    const result = await createClientEnquiry(
      {
        fullName: "Vikram S",
        email: "vikram@example.com",
        phone: "+91 99999 88888",
        organization: "Coimbatore Robotics",
        intent: "Request a Quotation",
        category: "Robotics",
        projectTitle: "Autonomous Inspection Rover",
        description: "Sensor-guided autonomous prototype rover with remote operator telemetry.",
        estimatedBudgetInr: "₹2,00,000 – ₹5,00,000",
        expectedDeadline: "2026-12-30",
        hardwareRequirements: "ESP32 + LiDAR",
        softwareRequirements: "Web telemetry",
        additionalInfo: "",
        consentAccepted: true,
      },
      {
        mode: "integration",
        whatsappFetcher: mockWhatsAppFetch,
        emailFetcher: mockEmailFetch,
      }
    );

    // Enquiry saved despite partial notification failure
    expect(readDatabase().enquiries).toHaveLength(1);
    const failedJob = result.notificationJobs.find((j) => j.state === "failed");
    const succeededJobs = result.notificationJobs.filter((j) => j.state === "submitted");
    expect(failedJob).toBeDefined();
    expect(succeededJobs).toHaveLength(2);

    // Retry the failed job cleanly
    const retried = await executeNotificationJob(failedJob!.id, {
      mode: "integration",
      whatsappFetcher: mockWhatsAppFetch,
    });
    expect(retried?.state).toBe("submitted");
    expect(retried?.attemptCount).toBe(2);
    expect(retried?.providerMessageId).toBeTruthy();

    // Verified webhook transitions submitted -> delivered -> read (and ignores regressive sent)
    const delivered = applyVerifiedWebhookStatus(retried!.providerMessageId!, "delivered");
    expect(delivered?.state).toBe("delivered");
    const regressed = applyVerifiedWebhookStatus(retried!.providerMessageId!, "sent");
    expect(regressed?.state).toBe("delivered");
    const read = applyVerifiedWebhookStatus(retried!.providerMessageId!, "read");
    expect(read?.state).toBe("read");
  });

  it("verifies Meta WhatsApp and Email HMAC-SHA256 webhook signatures", () => {
    const body = JSON.stringify({ entry: [] });
    const secret = "super-secret-webhook-key";
    const sig =
      "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyMetaWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyMetaWebhookSignature(body, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyHmacSignature(body, sig, secret)).toBe(true);
    expect(verifyHmacSignature(body, "invalid", secret)).toBe(false);
  });

  it("protects private client tracking behind referenceId + token and syncs client replies", async () => {
    const created = await createClientEnquiry(
      {
        fullName: "Meera Nair",
        email: "meera@example.com",
        phone: "+91 90000 11111",
        organization: "PSG Tech",
        intent: "Technical Consultation",
        category: "Academic Project",
        projectTitle: "Smart Thermal Controller",
        description: "Need mentorship and architecture review for PWM cooling prototype.",
        estimatedBudgetInr: "Under ₹25,000",
        expectedDeadline: "2026-12-15",
        hardwareRequirements: "",
        softwareRequirements: "",
        additionalInfo: "",
        consentAccepted: true,
      },
      { mode: "local" }
    );

    // Wrong token is rejected (reference ID alone cannot read private info)
    expect(lookupTrackedEnquiry(created.enquiry.referenceId, "wrong-token")).toBeNull();

    // Valid pair works
    const found = lookupTrackedEnquiry(
      created.enquiry.referenceId,
      created.trackingToken!
    );
    expect(found?.projectTitle).toBe("Smart Thermal Controller");

    // Client reply synchronizes unread count for BOTH CEO and CTO
    const posted = postClientTrackedMessage(
      created.enquiry.referenceId,
      created.trackingToken!,
      "Updated schematic ready for review."
    );
    expect(posted).toBeTruthy();

    const conv = readDatabase().conversations[0];
    expect(conv.unreadByCeo).toBe(2);
    expect(conv.unreadByCto).toBe(2);
  });

  it("authenticates individual CEO and CTO accounts and rejects tampered session tokens", async () => {
    const ceo = await authenticateExecutive("ceo@ravstech.local", "RAVS-CEO-Local#2026");
    const cto = await authenticateExecutive("cto@ravstech.local", "RAVS-CTO-Local#2026");
    const invalid = await authenticateExecutive("ceo@ravstech.local", "wrong-password");

    expect(ceo?.role).toBe("CEO");
    expect(cto?.role).toBe("CTO");
    expect(invalid).toBeNull();

    const token = signSessionToken({
      sub: ceo!.id,
      email: ceo!.email,
      name: ceo!.name,
      role: ceo!.role,
      designation: ceo!.designation,
      authProvider: "local_session",
      mfaEnabled: false,
    });
    expect(verifySessionToken(token)?.role).toBe("CEO");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("computes accurate INR quotation totals and honest milestone-based project progress", () => {
    const totals = calculateQuotationTotals(
      [
        { id: "1", label: "Software", category: "Software", quantity: 1, unitPriceInr: 40000 },
        { id: "2", label: "Sensors", category: "Component", quantity: 2, unitPriceInr: 5000 },
      ],
      5000,
      40
    );
    expect(totals.subtotalInr).toBe(50000);
    expect(totals.discountInr).toBe(5000);
    expect(totals.totalInr).toBe(45000);
    expect(totals.advanceInr).toBe(18000);
    expect(totals.remainingInr).toBe(27000);
    const milestoneSum = totals.milestones.reduce((s, m) => s + m.amountInr, 0);
    expect(milestoneSum).toBe(45000);

    const mockProject: InternalProjectRecord = {
      id: "p1",
      projectCode: "RAVS-PRJ-2026-001",
      enquiryId: null,
      clientName: "Test Client",
      title: "Demo Build",
      description: "",
      category: "IoT",
      owner: "CEO",
      teamMembers: [],
      startDate: "2026-01-01",
      deliveryDate: "2026-06-01",
      agreedBudgetInr: 45000,
      actualExpensesInr: 10000,
      paymentStatus: "Advance Received",
      status: "Under Development",
      milestones: [
        { id: "m1", title: "Spec", weight: 25, completed: true, dueDate: "2026-02-01" },
        { id: "m2", title: "Build", weight: 75, completed: false, dueDate: "2026-05-01" },
      ],
      procurementItems: [],
      testingChecklist: [],
      deliveryReadiness: false,
      risks: [],
      notes: "",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    expect(calculateProjectProgress(mockProject, [])).toEqual({
      percentage: 25,
      basis: "milestones",
    });
  });

  it("ensures RAVS INTELLIGENCE refuses private data queries and serves verified public answers", () => {
    const privateRefusal = generateAssistantReply("Give me the CEO phone number and private revenue");
    expect(privateRefusal.text.toLowerCase()).toContain("protected");
    expect(privateRefusal.text).not.toContain("9003630276");

    const leadership = generateAssistantReply("Who are the founders?");
    expect(leadership.text).toContain("RAMKRISHNAMOORTHY KR");
    expect(leadership.text).toContain("SARVESH R");
    expect(leadership.text).toContain("RITHIK AR");
    expect(leadership.text).toContain("ABHINAV H");
    expect(leadership.text).toContain("AKARSSH SL");
  });
});
