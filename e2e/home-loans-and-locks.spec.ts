import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";
const APPLICANT_A_EMAIL = process.env.E2E_APPLICANT_A_EMAIL || "";
const APPLICANT_A_PASSWORD = process.env.E2E_APPLICANT_A_PASSWORD || "";
const APPLICANT_B_EMAIL = process.env.E2E_APPLICANT_B_EMAIL || "";
const APPLICANT_B_PASSWORD = process.env.E2E_APPLICANT_B_PASSWORD || "";
const ISOLATED_HOME_LOANS = process.env.E2E_ISOLATED_HOME_LOANS === "true";

test.describe("BE-10 Journeys A & E — Public EMI Calculator Active + Locked Launch Mode Protection", () => {
  test.skip(
    ISOLATED_HOME_LOANS,
    "Runs against live locked Public Launch Mode server (PUBLIC_LAUNCH_MODE=true)."
  );

  test("Journey A & E: Existing public EMI calculator works cleanly while gated Home Loan routes & APIs stay locked", async ({
    request,
    page,
  }) => {
    // Journey A: Public EMI Calculator remains 100% active & computes cleanly
    await page.goto("/resources/emi-calculator", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Monthly EMI/i).first()).toBeVisible();

    const overflowPx = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
    );
    expect(overflowPx).toBe(0);

    // Journey E: All gated Home Loan customer routes MUST return 404 in Public Launch Mode
    for (const lockedPage of [
      "/home-loans",
      "/home-loans/apply",
      "/home-loans/applications/hlapp_nonexistent",
    ]) {
      const res = await request.get(lockedPage, { maxRedirects: 0 });
      expect(res.status(), `${lockedPage} must remain 404 locked`).toBe(404);
    }

    const baseOrigin = new URL(
      process.env.E2E_BASE_URL || "http://localhost:3005"
    ).origin;

    // Public/Applicant/Partner APIs fail closed (403/401)
    expect((await request.get("/api/home-loans/products")).status()).toBe(403);
    expect(
      (
        await request.post("/api/home-loans/eligibility", {
          headers: { origin: baseOrigin },
          data: { monthlyIncomeInr: 120_000 },
        })
      ).status()
    ).toBe(403);
    expect((await request.get("/api/home-loans/applications")).status()).toBe(401);
    expect(
      (
        await request.post("/api/webhooks/lenders/ANY_BANK", {
          data: { eventId: "evt_1" },
        })
      ).status()
    ).toBe(403);

    // Admin Home Loans APIs block anonymous callers with 401
    for (const adminApi of [
      "/api/admin/home-loans/partners",
      "/api/admin/home-loans/products",
      "/api/admin/home-loans/applications",
      "/api/admin/home-loans/reports",
    ]) {
      expect((await request.get(adminApi)).status(), `${adminApi} requires auth`).toBe(401);
    }
  });

  test("Journey E (Admin): Authenticated Super Admin sees locked screens & 403 FEATURE_LOCKED on all Home Loan admin routes", async ({
    page,
  }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Requires E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD");

    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin$/);

    for (const lockedAdminRoute of [
      "/admin/home-loans",
      "/admin/home-loans/partners",
      "/admin/home-loans/products",
      "/admin/home-loans/applications",
    ]) {
      await page.goto(lockedAdminRoute, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByTestId("home-loans-rollout-locked-screen"),
        `${lockedAdminRoute} must render locked screen in public launch mode`
      ).toBeVisible({ timeout: 10_000 });
    }

    const apiChecks = await page.evaluate(async () => {
      const urls = [
        "/api/admin/home-loans/partners",
        "/api/admin/home-loans/products",
        "/api/admin/home-loans/applications",
        "/api/admin/home-loans/reports",
      ];
      return Promise.all(
        urls.map(async (u) => {
          const r = await fetch(u, { cache: "no-store" });
          const j = await r.json();
          return { url: u, status: r.status, error: j.error };
        })
      );
    });
    for (const check of apiChecks) {
      expect(check.status).toBe(403);
      expect(check.error).toBe("FEATURE_LOCKED");
    }
  });
});

test.describe("BE-10 Journeys B, C, D & E — Isolated Home Loan Catalog, Consent Application, Referral & Signed Callback", () => {
  test.skip(
    !ISOLATED_HOME_LOANS,
    "Runs only against isolated non-production test server (E2E_ISOLATED_HOME_LOANS=true)."
  );

  test("Journeys B–E: Super Admin publishes verified & unavailable-rate fixtures, Applicant submits consent request, cross-user access denied, Admin refers & signed partner callback updates tracker", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    test.skip(
      !ADMIN_EMAIL ||
        !ADMIN_PASSWORD ||
        !APPLICANT_A_EMAIL ||
        !APPLICANT_A_PASSWORD ||
        !APPLICANT_B_EMAIL ||
        !APPLICANT_B_PASSWORD,
      "Requires isolated test Super Admin + Applicant A + Applicant B credentials."
    );

    // --- 1. Super Admin configures Fixture Partner & Two Products (Verified + Unavailable Rate) ---
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminCtx.newPage();

    await adminPage.goto("/login?redirectTo=%2Fadmin", { waitUntil: "networkidle" });
    await adminPage.fill('input[name="email"]', ADMIN_EMAIL);
    await adminPage.fill('input[name="password"]', ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForURL(/\/admin$/);

    await adminPage.goto("/admin/home-loans/partners", { waitUntil: "networkidle" });
    await adminPage.fill("#lp-code", "FIXTURE_MOCK_BANK");
    await adminPage.fill("#lp-legal", "Fixture Housing Finance Limited");
    await adminPage.fill("#lp-public", "Fixture Mock Bank");
    await adminPage.selectOption("#lp-status", "ACTIVE_FOR_AUTHORIZED_REFERRALS");
    await adminPage.selectOption("#lp-adapter", "TEST_MOCK_ADAPTER");
    await adminPage.fill("#lp-cities", "Bengaluru, Mumbai");
    await adminPage.click('button:has-text("Save Partner Record")');
    await expect(adminPage.getByText(/Registered lending partner/i)).toBeVisible({
      timeout: 15_000,
    });

    // Product 1: Verified current rate
    await adminPage.goto("/admin/home-loans/products", { waitUntil: "networkidle" });
    await adminPage.fill("#hlp-code", "FIXTURE_HL_PRIME");
    await adminPage.fill("#hlp-name", "Fixture Prime Home Loan");
    await adminPage.fill("#hlp-minr", "8.65");
    await adminPage.fill("#hlp-maxr", "9.40");
    await adminPage.click('button:has-text("Save Draft Product")');
    await expect(adminPage.getByText(/Draft product.*saved/i)).toBeVisible({ timeout: 15_000 });
    await adminPage.click('button:has-text("Approve & Publish")');
    await expect(adminPage.getByText(/Published product/i)).toBeVisible({ timeout: 15_000 });

    // Product 2: Unavailable rate (left blank -> tests honest RATE_UNAVAILABLE state!)
    await adminPage.fill("#hlp-code", "FIXTURE_HL_NO_RATE");
    await adminPage.fill("#hlp-name", "Fixture Unverified Rate Product");
    await adminPage.fill("#hlp-minr", "");
    await adminPage.fill("#hlp-maxr", "");
    await adminPage.click('button:has-text("Save Draft Product")');
    await expect(adminPage.getByText(/Draft product.*Fixture Unverified Rate Product/i)).toBeVisible({
      timeout: 15_000,
    });
    await adminPage.click('button:has-text("Approve & Publish")');
    await expect(adminPage.getByText(/Published product.*Fixture Unverified Rate Product/i)).toBeVisible({
      timeout: 15_000,
    });

    // --- 2. Journey B & C: Applicant A discovers catalog, estimates eligibility & submits consent-based application ---
    const appACtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const appAPage = await appACtx.newPage();

    await appAPage.goto("/login?redirectTo=%2Fhome-loans", { waitUntil: "networkidle" });
    await appAPage.fill('input[name="email"]', APPLICANT_A_EMAIL);
    await appAPage.fill('input[name="password"]', APPLICANT_A_PASSWORD);
    await appAPage.click('button[type="submit"]');
    await appAPage.waitForURL(/\/home-loans$/);

    await expect(appAPage.getByText("Fixture Prime Home Loan")).toBeVisible({ timeout: 15_000 });
    await expect(appAPage.getByText("Fixture Unverified Rate Product")).toBeVisible();
    await expect(appAPage.getByText(/RATE UNAVAILABLE/i)).toBeVisible();

    // Run stateless preliminary eligibility estimator
    await appAPage.click('button:has-text("Calculate Illustrative Estimate")');
    await expect(appAPage.getByTestId("eligibility-estimate-card")).toBeVisible({
      timeout: 15_000,
    });

    // Navigate to Apply page & submit with explicit unbundled consents
    await appAPage.goto("/home-loans/apply", { waitUntil: "networkidle" });
    await appAPage.fill("#hla-name", "BE10 Test Applicant A");
    await appAPage.fill("#hla-city", "Bengaluru");
    await appAPage.check("#consent-processing");
    await appAPage.check("#consent-partner");
    await appAPage.check("#consent-updates");
    await appAPage.click('button:has-text("Submit Consent-Based Loan Request")');
    await appAPage.waitForURL(/\/home-loans\/applications\/hlapp_/);

    await expect(appAPage.getByTestId("applicant-loan-status")).toHaveText("SUBMITTED");
    await expect(appAPage.getByText(/Uploads Disabled \(Private Vault Pending\)/i)).toBeVisible();

    const appUrl = appAPage.url();
    const appId = appUrl.split("/").pop()!;

    // --- 3. Journey E: Applicant B attempts cross-account access -> MUST BE DENIED (403) ---
    const appBCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const appBPage = await appBCtx.newPage();
    await appBPage.goto("/login?redirectTo=%2Fhome-loans", { waitUntil: "networkidle" });
    await appBPage.fill('input[name="email"]', APPLICANT_B_EMAIL);
    await appBPage.fill('input[name="password"]', APPLICANT_B_PASSWORD);
    await appBPage.click('button[type="submit"]');
    await appBPage.waitForURL(/\/home-loans$/);

    const crossAccessStatus = await appBPage.evaluate(async (id) => {
      const r = await fetch(`/api/home-loans/applications/${id}`, { cache: "no-store" });
      return r.status;
    }, appId);
    expect(crossAccessStatus).toBe(403);

    // Unsigned partner callback MUST fail with 401
    const unsignedCallbackStatus = await appBPage.evaluate(async () => {
      const r = await fetch("/api/webhooks/lenders/FIXTURE_MOCK_BANK", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: "evt_forged_1" }),
      });
      return r.status;
    });
    expect(unsignedCallbackStatus).toBe(401);
    await appBCtx.close();

    // --- 4. Journey D: Super Admin reviews consent, refers to Test Mock Adapter & signed callback updates status ---
    await adminPage.goto(`/admin/home-loans/applications/${appId}`, {
      waitUntil: "networkidle",
    });
    await expect(adminPage.getByText(/PARTNER_SHARING/i)).toBeVisible();
    await adminPage.click('button:has-text("Refer to Partner")');
    await expect(adminPage.getByText(/Referred via TEST_MOCK_ADAPTER/i)).toBeVisible({
      timeout: 15_000,
    });

    const detailJson = await adminPage.evaluate(async (id) => {
      const r = await fetch(`/api/admin/home-loans/applications/${id}`, { cache: "no-store" });
      return r.json();
    }, appId);
    const applicationRef: string = detailJson.application.applicationRef;
    const partnerRefId: string = detailJson.referrals[0].partnerReferenceId;
    expect(partnerRefId).toMatch(/^MOCKREF_FIXTURE_MOCK_BANK_/);

    // Send authentic HMAC-SHA256 signed partner callback (ACKNOWLEDGED)
    const cbPayload = JSON.stringify({
      eventId: "mock_cb_evt_001",
      applicationRef,
      partnerReferenceId: partnerRefId,
      reportedStatus: "ACKNOWLEDGED",
      applicantSafeMessage:
        "Fixture Mock Bank test desk acknowledged receipt of your referred loan inquiry.",
    });
    const cbSig = createHmac("sha256", "lsf_isolated_test_lender_callback_secret_2026")
      .update(cbPayload)
      .digest("hex");

    const cbResult = await adminPage.evaluate(
      async ({ body, sig }) => {
        const r1 = await fetch("/api/webhooks/lenders/FIXTURE_MOCK_BANK", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-lsf-partner-signature": sig,
          },
          body,
        });
        const j1 = await r1.json();
        const r2 = await fetch("/api/webhooks/lenders/FIXTURE_MOCK_BANK", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-lsf-partner-signature": sig,
          },
          body,
        });
        const j2 = await r2.json();
        return { s1: r1.status, j1, s2: r2.status, j2 };
      },
      { body: cbPayload, sig: cbSig }
    );
    expect(cbResult.s1).toBe(200);
    expect(cbResult.j1.outcome).toBe("PROCESSED");
    expect(cbResult.j1.applicationStatus).toBe("PARTNER_ACKNOWLEDGED");
    expect(cbResult.s2).toBe(200);
    expect(cbResult.j2.outcome).toBe("IGNORED_DUPLICATE");

    // Applicant A refreshes tracking page and sees confirmed PARTNER_ACKNOWLEDGED status!
    await appAPage.reload({ waitUntil: "networkidle" });
    await expect(appAPage.getByTestId("applicant-loan-status")).toHaveText(
      "PARTNER_ACKNOWLEDGED"
    );
    await expect(
      appAPage.getByText(/Fixture Mock Bank test desk acknowledged receipt/i)
    ).toBeVisible();

    await appACtx.close();
    await adminCtx.close();
  });
});
