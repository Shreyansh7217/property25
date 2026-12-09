import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";
const OWNER_A_EMAIL = process.env.E2E_OWNER_A_EMAIL || "";
const OWNER_A_PASSWORD = process.env.E2E_OWNER_A_PASSWORD || "";
const OWNER_B_EMAIL = process.env.E2E_OWNER_B_EMAIL || "";
const OWNER_B_PASSWORD = process.env.E2E_OWNER_B_PASSWORD || "";
const TENANT_A_EMAIL = process.env.E2E_TENANT_A_EMAIL || "";
const TENANT_A_PASSWORD = process.env.E2E_TENANT_A_PASSWORD || "";
const TENANT_B_EMAIL = process.env.E2E_TENANT_B_EMAIL || "";
const TENANT_B_PASSWORD = process.env.E2E_TENANT_B_PASSWORD || "";
const MANAGER_A_EMAIL = process.env.E2E_MANAGER_A_EMAIL || "";
const MANAGER_A_PASSWORD = process.env.E2E_MANAGER_A_PASSWORD || "";
const ISOLATED_RENTALS = process.env.E2E_ISOLATED_RENTALS === "true";

test.describe("BE-12 Phase 60 — Strict Feature Lock Regression (Public Launch Mode)", () => {
  test.skip(
    ISOLATED_RENTALS,
    "Runs against live locked Public Launch Mode production server (PUBLIC_LAUNCH_MODE=true)."
  );

  test("Phase 60: Locked Owner/Tenant/Rental routes return 404 and all Rental APIs fail closed while Public Site remains active", async ({
    page,
    request,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });

    // Locked Dashboards & Rental Customer Pages MUST return 404
    for (const lockedPage of [
      "/dashboard/owner",
      "/dashboard/tenant",
      "/dashboard/owner/rentals",
      "/dashboard/tenant/rentals",
    ]) {
      const res = await request.get(lockedPage, { maxRedirects: 0 });
      expect(res.status(), `${lockedPage} must remain 404 locked`).toBe(404);
    }

    // Anonymous requests to Rental APIs fail closed (401/403)
    expect((await request.get("/api/rentals/tenancies")).status()).toBe(401);
    expect((await request.get("/api/rentals/managers")).status()).toBe(401);
    expect((await request.get("/api/admin/rentals/overview")).status()).toBe(401);
    expect((await request.get("/api/admin/rentals/vendors")).status()).toBe(401);
    expect(
      (
        await request.post("/api/webhooks/rentals/razorpay", {
          data: { event: "payment.captured" },
        })
      ).status()
    ).toBe(403);
  });

  test("Phase 60 (Admin): Authenticated Super Admin sees locked screens & 403 FEATURE_LOCKED on all Rental Admin routes", async ({
    page,
  }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Requires E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD");

    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "networkidle" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin$/);

    for (const lockedAdminRoute of [
      "/admin/rentals",
      "/admin/rentals/tenancies",
      "/admin/rentals/agreements",
      "/admin/rentals/maintenance",
    ]) {
      await page.goto(lockedAdminRoute, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByTestId("rentals-locked-screen"),
        `${lockedAdminRoute} must display locked screen`
      ).toBeVisible({ timeout: 10_000 });
    }

    const checks = await page.evaluate(async () => {
      const urls = ["/api/admin/rentals/overview", "/api/admin/rentals/vendors"];
      return Promise.all(
        urls.map(async (u) => {
          const r = await fetch(u, { cache: "no-store" });
          const j = await r.json();
          return { url: u, status: r.status, error: j.error };
        })
      );
    });
    for (const c of checks) {
      expect(c.status).toBe(403);
      expect(c.error).toBe("FEATURE_LOCKED");
    }
  });
});

test.describe("BE-12 Phases 54–59 — Isolated End-to-End Owner, Agreement PDF, Payment Webhook, Tenant, Maintenance & NRI Manager Journeys", () => {
  test.skip(
    !ISOLATED_RENTALS,
    "Runs only against isolated non-production test server (E2E_ISOLATED_RENTALS=true)."
  );

  test("Phases 54–59: Complete Rental Lifecycle, Versioned Agreement PDF, Simulator Payment Webhook Replay, Cross-Account 403s, Maintenance & NRI Manager Delegation/Revocation", async ({
    browser,
  }) => {
    test.setTimeout(150_000);
    test.skip(
      !ADMIN_EMAIL ||
        !OWNER_A_EMAIL ||
        !OWNER_B_EMAIL ||
        !TENANT_A_EMAIL ||
        !TENANT_B_EMAIL ||
        !MANAGER_A_EMAIL,
      "Requires isolated BE-12 test credentials."
    );

    // --- 1. Phase 54 & 56: Owner A creates Tenancy Draft (NRI mode), Agreement Draft v1 -> v2, PDF, Schedule & Invitation ---
    const ownerACtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const ownerAPage = await ownerACtx.newPage();
    await ownerAPage.goto("/login?redirectTo=%2Fdashboard%2Fowner%2Frentals", {
      waitUntil: "networkidle",
    });
    await ownerAPage.fill('input[name="email"]', OWNER_A_EMAIL);
    await ownerAPage.fill('input[name="password"]', OWNER_A_PASSWORD);
    await ownerAPage.click('button[type="submit"]');
    await ownerAPage.waitForURL(/\/dashboard\/owner\/rentals$/);

    await ownerAPage.check("#rt-nri");
    await ownerAPage.click('button:has-text("Save Tenancy Draft")');
    await expect(ownerAPage.getByText(/Tenancy draft rten_.*saved/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(ownerAPage.getByText(/Section 55.*Maharashtra/i)).toBeVisible();

    // Generate Agreement Draft v1 -> Revise Clause v2 -> Verify real %PDF-1.4 download
    await ownerAPage.click('button:has-text("Create Agreement Draft")');
    await expect(ownerAPage.getByText(/Agreement draft ragr_.*created/i)).toBeVisible({
      timeout: 15_000,
    });
    await ownerAPage.click('button:has-text("Revise Clause (New Version)")');
    await expect(ownerAPage.getByText(/revised agreement draft v2/i)).toBeVisible({
      timeout: 15_000,
    });

    // Generate Rent Schedule
    await ownerAPage.click('button:has-text("Generate Rent Schedule")');
    await expect(ownerAPage.getByText(/Generated \d+ scheduled monthly rent periods/i)).toBeVisible({
      timeout: 15_000,
    });

    // Issue single-use Tenant Invitation + verify real PDF header via Owner API session
    const ownerSetup = await ownerAPage.evaluate(async () => {
      const listRes = await fetch("/api/rentals/tenancies", { cache: "no-store" });
      const { tenancies } = await listRes.json();
      const tenancyId = tenancies[0].tenancyId;
      const propId = tenancies[0].propertyId;

      const pdfRes = await fetch(`/api/rentals/tenancies/${tenancyId}/agreements/pdf`);
      const pdfText = await pdfRes.text();

      const invRes = await fetch(`/api/rentals/tenancies/${tenancyId}/invitations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          recipientName: "BE12 Test Tenant A",
          recipientEmail: "be12.tenant.a@example.test",
        }),
      });
      const invJson = await invRes.json();

      const ledgerRes = await fetch(`/api/rentals/tenancies/${tenancyId}/ledger`);
      const ledgerJson = await ledgerRes.json();
      const firstScheduleId = ledgerJson.schedule[0].scheduleItemId;
      const firstExpectedAmount = ledgerJson.schedule[0].expectedAmountInr;

      return {
        tenancyId,
        propId,
        pdfStatus: pdfRes.status,
        pdfStartsHeader: pdfText.startsWith("%PDF-1.4"),
        pdfHasDraftBanner: pdfText.includes("DRAFT DOCUMENT ONLY"),
        invitationToken: invJson.invitationTokenOnce,
        firstScheduleId,
        firstExpectedAmount,
      };
    });
    expect(ownerSetup.pdfStatus).toBe(200);
    expect(ownerSetup.pdfStartsHeader).toBe(true);
    expect(ownerSetup.pdfHasDraftBanner).toBe(true);
    expect(ownerSetup.invitationToken).toBeTruthy();

    // --- 2. Phase 55 & 58: Tenant A accepts single-use invitation, submits maintenance ticket & initiates test payment ---
    const tenantACtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const tenantAPage = await tenantACtx.newPage();
    await tenantAPage.goto("/login?redirectTo=%2Fdashboard%2Ftenant%2Frentals", {
      waitUntil: "networkidle",
    });
    await tenantAPage.fill('input[name="email"]', TENANT_A_EMAIL);
    await tenantAPage.fill('input[name="password"]', TENANT_A_PASSWORD);
    await tenantAPage.click('button[type="submit"]');
    await tenantAPage.waitForURL(/\/dashboard\/tenant\/rentals$/);

    await tenantAPage.fill("#inv-token", ownerSetup.invitationToken);
    await tenantAPage.check("#inv-consent");
    await tenantAPage.click('button:has-text("Accept Tenancy Invitation")');
    await expect(
      tenantAPage.getByText(/Tenant onboarding consent recorded/i)
    ).toBeVisible({ timeout: 15_000 });

    // Tenant A cannot revise agreement clauses (403) & cannot alter official rent (403)
    const tenantForbiddenChecks = await tenantAPage.evaluate(async (tid) => {
      const rAgr = await fetch(`/api/rentals/tenancies/${tid}/agreements`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_FOR_EXECUTION" }),
      });
      const rRent = await fetch(`/api/rentals/tenancies/${tid}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ monthlyRentInr: 1000 }),
      });
      return { agrStatus: rAgr.status, rentStatus: rRent.status };
    }, ownerSetup.tenancyId);
    expect(tenantForbiddenChecks.agrStatus).toBe(403);
    expect(tenantForbiddenChecks.rentStatus).toBe(403);

    // Tenant A creates maintenance ticket
    await tenantAPage.fill("#mt-title", "Bathroom shower valve leak");
    await tenantAPage.fill(
      "#mt-desc",
      "Continuous slow dripping from master bathroom diverter valve."
    );
    await tenantAPage.click('button:has-text("Submit Maintenance Ticket")');
    await expect(
      tenantAPage.getByText(/Maintenance ticket rmnt_.*created/i)
    ).toBeVisible({ timeout: 15_000 });

    // --- 3. Phase 57: Razorpay Test Simulator Payment Intent + Signed Webhook + Duplicate Replay Idempotency ---
    const payIntentRes = await tenantAPage.evaluate(
      async ({ tid, sid }) => {
        const r = await fetch(`/api/rentals/tenancies/${tid}/payments/intent`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ scheduleItemId: sid }),
        });
        return { status: r.status, body: await r.json() };
      },
      { tid: ownerSetup.tenancyId, sid: ownerSetup.firstScheduleId }
    );
    expect(payIntentRes.status).toBe(201);
    expect(payIntentRes.body.testMode).toBe(true);

    const webhookPayload = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_be12_sim_001",
            order_id: payIntentRes.body.orderId,
            amount: ownerSetup.firstExpectedAmount * 100,
            status: "captured",
            method: "upi",
            notes: {
              tenancyId: ownerSetup.tenancyId,
              scheduleItemId: ownerSetup.firstScheduleId,
              payerUserId: "be12_tenant_a",
            },
          },
        },
      },
    });
    const webhookSecret = "lsf_isolated_test_razorpay_webhook_secret_2026";
    const webhookSig = createHmac("sha256", webhookSecret)
      .update(webhookPayload)
      .digest("hex");

    const webhookCheck = await tenantAPage.evaluate(
      async ({ body, sig }) => {
        const rBad = await fetch("/api/webhooks/rentals/razorpay", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
        });
        const r1 = await fetch("/api/webhooks/rentals/razorpay", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-razorpay-signature": sig,
          },
          body,
        });
        const j1 = await r1.json();
        const r2 = await fetch("/api/webhooks/rentals/razorpay", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-razorpay-signature": sig,
          },
          body,
        });
        const j2 = await r2.json();
        return { badStatus: rBad.status, s1: r1.status, j1, s2: r2.status, j2 };
      },
      { body: webhookPayload, sig: webhookSig }
    );
    expect(webhookCheck.badStatus).toBe(401);
    expect(webhookCheck.s1).toBe(200);
    expect(webhookCheck.j1.outcome).toBe("PROCESSED");
    expect(webhookCheck.j1.receiptNumber).toMatch(/^LSF-GW-/);
    expect(webhookCheck.s2).toBe(200);
    expect(webhookCheck.j2.outcome).toBe("IGNORED_DUPLICATE");
    await tenantACtx.close();

    // --- 4. Phase 46 & 55: Tenant B & Owner B Cross-Account Rejection (403) ---
    const tenantBCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const tenantBPage = await tenantBCtx.newPage();
    await tenantBPage.goto("/login?redirectTo=%2Fdashboard%2Ftenant%2Frentals", {
      waitUntil: "networkidle",
    });
    await tenantBPage.fill('input[name="email"]', TENANT_B_EMAIL);
    await tenantBPage.fill('input[name="password"]', TENANT_B_PASSWORD);
    await tenantBPage.click('button[type="submit"]');
    await tenantBPage.waitForURL(/\/dashboard\/tenant\/rentals$/);
    const tenantBCrossStatus = await tenantBPage.evaluate(async (tid) => {
      const r1 = await fetch(`/api/rentals/tenancies/${tid}`);
      const r2 = await fetch(`/api/rentals/tenancies/${tid}/agreements/pdf`);
      return { detail: r1.status, pdf: r2.status };
    }, ownerSetup.tenancyId);
    expect(tenantBCrossStatus.detail).toBe(403);
    expect(tenantBCrossStatus.pdf).toBe(403);
    await tenantBCtx.close();

    const ownerBCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const ownerBPage = await ownerBCtx.newPage();
    await ownerBPage.goto("/login?redirectTo=%2Fdashboard%2Fowner%2Frentals", {
      waitUntil: "networkidle",
    });
    await ownerBPage.fill('input[name="email"]', OWNER_B_EMAIL);
    await ownerBPage.fill('input[name="password"]', OWNER_B_PASSWORD);
    await ownerBPage.click('button[type="submit"]');
    await ownerBPage.waitForURL(/\/dashboard\/owner\/rentals$/);
    const ownerBCross = await ownerBPage.evaluate(async (tid) => {
      const r = await fetch(`/api/rentals/tenancies/${tid}/ledger`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "GENERATE_SCHEDULE" }),
      });
      return r.status;
    }, ownerSetup.tenancyId);
    expect(ownerBCross).toBe(403);
    await ownerBCtx.close();

    // --- 5. Phase 59: NRI Owner delegates Manager A -> Manager A reads tenancy -> Owner revokes -> Manager A immediately gets 403! ---
    await ownerAPage.fill("#mgr-user-id", "be12_manager_a");
    await ownerAPage.click('button:has-text("Assign Manager")');
    await expect(ownerAPage.getByText(/Assigned manager \(rmgr_/i)).toBeVisible({
      timeout: 15_000,
    });

    const mgrCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const mgrPage = await mgrCtx.newPage();
    await mgrPage.goto("/login?redirectTo=%2Fdashboard%2Fowner%2Frentals", {
      waitUntil: "networkidle",
    });
    await mgrPage.fill('input[name="email"]', MANAGER_A_EMAIL);
    await mgrPage.fill('input[name="password"]', MANAGER_A_PASSWORD);
    await mgrPage.click('button[type="submit"]');
    await mgrPage.waitForURL(/\/dashboard\/owner\/rentals$/);

    const mgrAllowed = await mgrPage.evaluate(async (tid) => {
      const r = await fetch(`/api/rentals/tenancies/${tid}`, { cache: "no-store" });
      return r.status;
    }, ownerSetup.tenancyId);
    expect(mgrAllowed).toBe(200);

    // Owner revokes Manager A -> immediate access loss (403)!
    await ownerAPage.click('button:has-text("Revoke Access")');
    await expect(ownerAPage.getByText(/Revoked manager assignment/i)).toBeVisible({
      timeout: 15_000,
    });

    const mgrRevoked = await mgrPage.evaluate(async (tid) => {
      const r = await fetch(`/api/rentals/tenancies/${tid}`, { cache: "no-store" });
      return r.status;
    }, ownerSetup.tenancyId);
    expect(mgrRevoked).toBe(403);

    await mgrCtx.close();
    await ownerACtx.close();

    // --- 6. Super Admin Rental Operations Overview ---
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminCtx.newPage();
    await adminPage.goto("/login?redirectTo=%2Fadmin", { waitUntil: "networkidle" });
    await adminPage.fill('input[name="email"]', ADMIN_EMAIL);
    await adminPage.fill('input[name="password"]', ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForURL(/\/admin$/);

    await adminPage.goto("/admin/rentals", { waitUntil: "networkidle" });
    await expect(adminPage.getByTestId("admin-rentals-console")).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      adminPage.getByText("Confirmed Rent Received", { exact: true })
    ).toBeVisible();
    await expect(adminPage.getByText(/WAITING_FOR_REAL_PROVIDER/i).first()).toBeVisible();
    await adminCtx.close();
  });
});
