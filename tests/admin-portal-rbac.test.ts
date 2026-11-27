import { beforeEach, describe, expect, it } from "vitest";
import {
  authenticateExecutive,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session";
import {
  changeOwnPassword,
  createAdminUser,
  deleteOrDeactivateAdminUser,
  ensureBootstrapSuperAdmin,
  getPublicLeadershipProfiles,
  resetAdminUserPassword,
  updateAdminUser,
} from "@/lib/auth/users";
import { hasPermission, isSuperAdmin } from "@/lib/auth/guard";
import { mutateDatabase, readDatabase, resetTestDatabase } from "@/lib/database/store";
import { createClientEnquiry } from "@/services/enquiries";

describe("RAVS TECH Administration Portal, RBAC & Leadership Sync", () => {
  beforeEach(() => {
    resetTestDatabase();
  });

  it("provisions bootstrap SUPER_ADMIN, enforces mandatory first-login password change, and prevents credential overwrite", async () => {
    const firstBoot = ensureBootstrapSuperAdmin();
    expect(firstBoot.bootstrapped).toBe(true);

    // Login with requested bootstrap credentials
    const admin = await authenticateExecutive("admin", "ravs.glob@gmail.com");
    expect(admin).not.toBeNull();
    expect(admin?.role).toBe("SUPER_ADMIN");
    expect(admin?.mustChangePassword).toBe(true);
    expect(isSuperAdmin(admin!)).toBe(true);

    // Wrong password rejected
    const bad = await authenticateExecutive("admin", "wrong-password");
    expect(bad).toBeNull();

    // Audit log must never contain plaintext passwords
    const logsSerialized = JSON.stringify(readDatabase().auditLogs);
    expect(logsSerialized).not.toContain("wrong-password");
    expect(logsSerialized).not.toContain("ravs.glob@gmail.com");

    // Reusing initial password during change is rejected
    const samePass = changeOwnPassword(
      admin!.id,
      "ravs.glob@gmail.com",
      "ravs.glob@gmail.com"
    );
    expect(samePass.error).toBeTruthy();

    // Valid mandatory password change succeeds and clears mustChangePassword
    const changed = changeOwnPassword(
      admin!.id,
      "ravs.glob@gmail.com",
      "RAVS-SuperAdmin#2026!"
    );
    expect(changed.error).toBeUndefined();
    expect(changed.user?.mustChangePassword).toBe(false);

    // Bootstrap re-run must detect conflict and NEVER overwrite updated password
    const secondBoot = ensureBootstrapSuperAdmin();
    expect(secondBoot.bootstrapped).toBe(false);
    expect(secondBoot.conflict).toBe(true);

    // Old password rejected, new password works
    expect(await authenticateExecutive("admin", "ravs.glob@gmail.com")).toBeNull();
    const afterChange = await authenticateExecutive("admin", "RAVS-SuperAdmin#2026!");
    expect(afterChange?.mustChangePassword).toBe(false);
  });

  it("creates co-founder users with default temp password, enforces uniqueness, edits safely without changing password, and handles RBAC", async () => {
    ensureBootstrapSuperAdmin();
    const admin = (await authenticateExecutive("admin", "ravs.glob@gmail.com"))!;

    const created = createAdminUser(
      {
        fullName: "RITHIK AR",
        username: "rithik.ar",
        email: "rithik@ravstech.in",
        executiveDesignation: "Co-Founder & Chief Strategy & Markets Officer — CSMO",
        department: "Capital Markets & Strategic Growth",
        role: "CO_FOUNDER",
        permissions: {
          viewDashboard: true,
          manageEnquiries: true,
          manageProjects: false,
          manageCoFounders: false,
          manageUsers: false,
          viewNotifications: true,
          viewActivityLogs: false,
          manageSettings: false,
        },
      },
      admin
    );

    expect(created.error).toBeUndefined();
    expect(created.user?.username).toBe("rithik.ar");
    expect(created.user?.mustChangePassword).toBe(true);
    expect(created.user?.tempPasswordExpiresAt).toBeTruthy();

    // Prevent duplicate username and email
    const dupUsername = createAdminUser(
      {
        fullName: "Another User",
        username: "rithik.ar",
        email: "other@ravstech.in",
        executiveDesignation: "Co-Founder",
        department: "R&D",
        role: "CO_FOUNDER",
      },
      admin
    );
    expect(dupUsername.statusCode).toBe(409);

    const dupEmail = createAdminUser(
      {
        fullName: "Another User",
        username: "another.user",
        email: "rithik@ravstech.in",
        executiveDesignation: "Co-Founder",
        department: "R&D",
        role: "CO_FOUNDER",
      },
      admin
    );
    expect(dupEmail.statusCode).toBe(409);

    // Co-founder can log in with server-configured default temp password
    const cfSession = await authenticateExecutive("rithik.ar", "cofounder@12345");
    expect(cfSession).not.toBeNull();
    expect(cfSession?.role).toBe("CO_FOUNDER");
    expect(cfSession?.mustChangePassword).toBe(true);
    expect(hasPermission(cfSession!, "manageEnquiries")).toBe(true);
    expect(hasPermission(cfSession!, "manageUsers")).toBe(false);
    expect(isSuperAdmin(cfSession!)).toBe(false);

    // Co-founder changes temporary password
    const cfChanged = changeOwnPassword(
      cfSession!.id,
      "cofounder@12345",
      "Rithik-Secure#2026"
    );
    expect(cfChanged.user?.mustChangePassword).toBe(false);

    // Normal profile edit does NOT alter user's current password
    const edited = updateAdminUser(
      cfSession!.id,
      {
        department: "Strategic Growth & Markets",
        permissions: { manageProjects: true },
      },
      admin
    );
    expect(edited.error).toBeUndefined();
    expect(edited.user?.permissions.manageProjects).toBe(true);

    const stillLogsIn = await authenticateExecutive("rithik.ar", "Rithik-Secure#2026");
    expect(stillLogsIn).not.toBeNull();
    expect(stillLogsIn?.permissions?.manageProjects).toBe(true);

    // Separate password reset revokes session (increments sessionVersion) and re-enables mustChangePassword
    const prevVersion = stillLogsIn!.sessionVersion!;
    const reset = resetAdminUserPassword(cfSession!.id, admin, {
      useGeneratedTempPassword: true,
    });
    expect(reset.generatedTempPassword).toBeTruthy();
    expect(reset.user?.mustChangePassword).toBe(true);
    expect(reset.user?.sessionVersion).toBeGreaterThan(prevVersion);
  });

  it("protects last SUPER_ADMIN, revokes deactivated sessions, and preserves client & enquiry records on user deletion", async () => {
    ensureBootstrapSuperAdmin();
    const admin = (await authenticateExecutive("admin", "ravs.glob@gmail.com"))!;

    // Create a client enquiry to verify zero cascade deletion
    const enquiry = await createClientEnquiry(
      {
        fullName: "Kiran Patel",
        email: "kiran@example.com",
        phone: "+91 98765 43210",
        organization: "Apex Automation",
        intent: "Start a New Project",
        category: "Industrial Automation",
        projectTitle: "PLC Telemetry Gateway",
        description: "Need an industrial telemetry gateway with real-time alerting.",
        estimatedBudgetInr: "₹1,00,000 – ₹2,50,000",
        expectedDeadline: "2026-12-25",
        hardwareRequirements: "",
        softwareRequirements: "",
        additionalInfo: "",
        consentAccepted: true,
      },
      { mode: "local" }
    );
    expect(enquiry.enquiry.id).toBeTruthy();

    // Cannot deactivate the last active SUPER_ADMIN
    const selfDeactivate = deleteOrDeactivateAdminUser(admin.id, admin);
    expect(selfDeactivate.error).toBeTruthy();

    // Create a viewer user, deactivate, and permanently delete with confirmation
    const created = createAdminUser(
      {
        fullName: "Test Viewer",
        username: "viewer.test",
        email: "viewer@ravstech.in",
        executiveDesignation: "Advisory Reviewer",
        department: "Operations",
        role: "VIEWER",
      },
      admin
    );
    const viewerId = created.user!.id;

    // Deactivate user -> login blocked
    const deactivated = deleteOrDeactivateAdminUser(viewerId, admin, {
      permanent: false,
    });
    expect(deactivated.user?.status).toBe("INACTIVE");
    expect(await authenticateExecutive("viewer.test", "cofounder@12345")).toBeNull();

    // Permanent delete without exact name fails
    const badPerm = deleteOrDeactivateAdminUser(viewerId, admin, {
      permanent: true,
      confirmName: "Wrong Name",
    });
    expect(badPerm.error).toBeTruthy();

    // Permanent delete with exact name succeeds and preserves clients, enquiries, and audit logs
    const okPerm = deleteOrDeactivateAdminUser(viewerId, admin, {
      permanent: true,
      confirmName: "Test Viewer",
    });
    expect(okPerm.deletedPermanently).toBe(true);
    expect(readDatabase().clients).toHaveLength(1);
    expect(readDatabase().enquiries).toHaveLength(1);
    expect(readDatabase().auditLogs.length).toBeGreaterThan(0);
  });

  it("includes RAMKRISHNAMOORTHY KR and all five co-founders in leadership sync without exposing private secrets", async () => {
    ensureBootstrapSuperAdmin();
    const admin = (await authenticateExecutive("admin", "ravs.glob@gmail.com"))!;

    // Verify all 5 co-founders including CEO RAMKRISHNAMOORTHY KR are present
    const initialProfiles = getPublicLeadershipProfiles();
    expect(initialProfiles).toHaveLength(5);
    const ceo = initialProfiles.find((p) => p.roleCode === "CEO");
    expect(ceo?.name).toBe("RAMKRISHNAMOORTHY KR");
    expect(ceo?.designation).toContain("Chief Executive Officer");

    // Even if CEO were missing from stored list, leadership sync recovers RAMKRISHNAMOORTHY KR
    mutateDatabase((state) => {
      state.companySettings.executives = state.companySettings.executives.filter(
        (e) => e.roleCode !== "CEO"
      );
    });
    const recoveredProfiles = getPublicLeadershipProfiles();
    expect(recoveredProfiles.some((p) => p.name === "RAMKRISHNAMOORTHY KR")).toBe(true);

    // Adding a new co-founder dynamically updates public leadership & solar angles
    createAdminUser(
      {
        fullName: "DR ANANYA SHARMA",
        username: "ananya.sharma",
        email: "ananya@ravstech.in",
        executiveDesignation: "Co-Founder & Chief Research Officer — CRO",
        department: "AI Research",
        role: "CO_FOUNDER",
        showOnPublicLeadership: true,
        showInSolarSystem: true,
        displayOrder: 6,
      },
      admin
    );

    const synced = getPublicLeadershipProfiles();
    expect(synced.some((p) => p.name === "DR ANANYA SHARMA")).toBe(true);

    // Ensure no sensitive data leaks into public profiles
    const serialized = JSON.stringify(synced);
    expect(serialized).not.toContain("passwordHash");
    expect(serialized).not.toContain("passwordSalt");
    expect(serialized).not.toContain("ananya@ravstech.in");

    // Session token still verifies cleanly for existing CEO local credentials
    const existingCeo = await authenticateExecutive("ceo@ravstech.local", "RAVS-CEO-Local#2026");
    expect(existingCeo?.role).toBe("CEO");
    const token = signSessionToken({
      sub: existingCeo!.id,
      email: existingCeo!.email,
      name: existingCeo!.name,
      role: existingCeo!.role,
      designation: existingCeo!.designation,
      authProvider: "local_session",
      mfaEnabled: false,
    });
    expect(verifySessionToken(token)?.role).toBe("CEO");
  });
});
