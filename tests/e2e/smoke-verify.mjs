import { spawn } from "child_process";
import fs from "fs";
import path from "path";

const PORT = 3099;
const BASE = `http://127.0.0.1:${PORT}`;
const TEST_STORE = path.join(process.cwd(), ".ravs-local-data", "smoke-test-store.json");

const server = spawn(
  process.execPath,
  [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(PORT)],
  {
    env: {
      ...process.env,
      NOTIFICATION_MODE: "local",
      RAVS_TEST_STORE_PATH: TEST_STORE,
    },
    stdio: ["ignore", "pipe", "pipe"],
  }
);

let stderr = "";
server.stderr.on("data", (d) => {
  stderr += d.toString();
});

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return true;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server failed to start within ${timeoutMs}ms. Stderr: ${stderr}`);
}

async function run() {
  try {
    await waitForServer();

    const publicRoutes = [
      "/",
      "/about",
      "/technologies",
      "/technologies/artificial-intelligence",
      "/solutions",
      "/solutions/ai-and-machine-learning",
      "/projects",
      "/projects/aura-dx",
      "/innovation-lab",
      "/leadership",
      "/contact",
      "/enquiry",
      "/track",
      "/privacy",
      "/terms",
      "/robots.txt",
      "/sitemap.xml",
      "/api/health",
      "/api/public/projects",
      "/api/public/services",
    ];

    for (const route of publicRoutes) {
      const res = await fetch(`${BASE}${route}`);
      if (res.status !== 200) {
        throw new Error(`Expected 200 for ${route}, got ${res.status}`);
      }
      const text = await res.text();
      if (text.toLowerCase().includes("project nexus")) {
        throw new Error(`Forbidden branding reference found on ${route}`);
      }
      if (route === "/" && text.includes("9003630276")) {
        throw new Error("Executive phone leaked on public homepage!");
      }
    }
    console.log(`PASS: ${publicRoutes.length} public routes returned HTTP 200 with strict RAVS TECH branding`);

    // Unauthorized private route checks
    const unauthAdminApi = await fetch(`${BASE}/api/admin/overview`);
    if (unauthAdminApi.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated /api/admin/overview, got ${unauthAdminApi.status}`);
    }
    const unauthAdminPage = await fetch(`${BASE}/admin`, { redirect: "manual" });
    if (unauthAdminPage.status !== 307 && unauthAdminPage.status !== 302) {
      throw new Error(`Expected redirect for unauthenticated /admin, got ${unauthAdminPage.status}`);
    }
    console.log("PASS: Private /admin page redirects (307) and /api/admin/overview returns 401 when unauthenticated");

    // End-to-end email-only enquiry submission + email notification job
    const enqRes = await fetch(`${BASE}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: "Smoke Test Client",
        email: "smoke@example.com",
        organization: "Coimbatore Engineering Test",
        intent: "Start a New Project",
        category: "IoT",
        projectTitle: "Smoke Verification Prototype",
        description: "End-to-end automated smoke test verifying database persistence and email notification job.",
        estimatedBudgetInr: "₹25,000 – ₹75,000",
        expectedDeadline: "2026-12-30",
        consentAccepted: true,
        idempotencyKey: "smoke-key-1",
      }),
    });
    if (enqRes.status !== 201) {
      throw new Error(`Expected 201 on enquiry creation, got ${enqRes.status}`);
    }
    const enqData = await enqRes.json();
    if (enqData.notificationJobsQueued !== 1 || !enqData.trackingToken) {
      throw new Error("Expected 1 email notification job and secure tracking token");
    }
    console.log(`PASS: Created email-only enquiry ${enqData.referenceId} with official company email notification job`);

    // Verify dual-factor tracking blocks missing/wrong token and allows valid pair
    const badTrack = await fetch(`${BASE}/api/enquiries?referenceId=${enqData.referenceId}&token=invalid`);
    if (badTrack.status !== 404) {
      throw new Error(`Expected 404 for wrong tracking token, got ${badTrack.status}`);
    }
    const goodTrack = await fetch(`${BASE}/api/enquiries?referenceId=${enqData.referenceId}&token=${enqData.trackingToken}`);
    if (goodTrack.status !== 200) {
      throw new Error(`Expected 200 for valid tracking pair, got ${goodTrack.status}`);
    }
    console.log("PASS: Dual-factor client enquiry tracking verified");

    // Executive CEO authentication + overview verification
    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "ceo@ravstech.local",
        password: process.env.DEV_CEO_PASSWORD || "RAVS-CEO-Local#2026",
      }),
    });
    if (loginRes.status !== 200) {
      throw new Error(`Expected 200 for CEO login, got ${loginRes.status}`);
    }
    const cookie = loginRes.headers.get("set-cookie")?.split(";")[0];
    if (!cookie) throw new Error("Missing session cookie on login");

    const overviewRes = await fetch(`${BASE}/api/admin/overview`, {
      headers: { Cookie: cookie },
    });
    const overview = await overviewRes.json();
    if (overview.metrics.totalEnquiries !== 1 || overview.recentNotifications.length !== 1) {
      throw new Error("Admin overview did not reflect the newly submitted enquiry & email notification job");
    }
    console.log("PASS: Authenticated CEO login & RAVS COMMAND overview verified live");
  } finally {
    server.kill("SIGTERM");
    if (fs.existsSync(TEST_STORE)) {
      fs.unlinkSync(TEST_STORE);
    }
  }
}

run().catch((err) => {
  console.error("SMOKE TEST FAILED:", err);
  process.exit(1);
});
