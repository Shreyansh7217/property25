import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";
const BROKER_EMAIL = process.env.E2E_BROKER_EMAIL || "";
const BROKER_PASSWORD = process.env.E2E_BROKER_PASSWORD || "";
const ISOLATED_MONETIZATION = process.env.E2E_ISOLATED_MONETIZATION === "true";

test.describe("BE-09 Phase 59 — Production Launch Mode Feature Lock Preservation", () => {
  test.skip(
    ISOLATED_MONETIZATION,
    "Runs against locked Public Launch Mode server (PUBLIC_LAUNCH_MODE=true)."
  );

  test("blocks /pricing, /checkout/*, /dashboard/billing with 404 and fails closed on all monetization & ad APIs", async ({
    request,
    page,
  }) => {
    for (const lockedPage of [
      "/pricing",
      "/checkout/pur_nonexistent_test",
      "/dashboard/billing",
      "/dashboard/broker",
      "/dashboard/builder",
    ]) {
      const res = await request.get(lockedPage, { maxRedirects: 0 });
      expect(res.status(), `${lockedPage} must remain 404 locked`).toBe(404);
    }

    const baseOrigin = new URL(
      process.env.E2E_BASE_URL || "http://localhost:3005"
    ).origin;

    // Public billing, ad & webhook endpoints must fail closed (403/401)
    expect((await request.get("/api/billing/plans")).status()).toBe(403);
    expect((await request.get("/api/billing/account")).status()).toBe(403);
    expect((await request.get("/api/ads/eligible?slotCode=TEST")).status()).toBe(403);
    expect(
      (
        await request.post("/api/webhooks/razorpay", {
          data: { event: "payment.captured" },
        })
      ).status()
    ).toBe(403);
    expect(
      (
        await request.post("/api/billing/checkout", {
          headers: { origin: baseOrigin },
          data: { planCode: "ANY", idempotencyKey: "idem_locked_e2e_01" },
        })
      ).status()
    ).toBe(403);
    expect(
      (
        await request.post("/api/billing/checkout/test-simulate", {
          headers: { origin: baseOrigin },
          data: { purchaseId: "pur_1234", outcome: "CAPTURED" },
        })
      ).status()
    ).toBe(404);

    // Admin billing & ad APIs require auth (401) for anonymous callers
    for (const adminApi of [
      "/api/admin/billing/plans",
      "/api/admin/billing/subscriptions",
      "/api/admin/billing/payments",
      "/api/admin/billing/reconciliation",
      "/api/admin/billing/settings",
      "/api/admin/advertisements/slots",
      "/api/admin/advertisements/campaigns",
    ]) {
      const res = await request.get(adminApi);
      expect(res.status(), `${adminApi} must block anonymous caller with 401`).toBe(401);
    }

    // Core public website remains healthy with zero ad/billing clutter
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("header").first()).toBeVisible();
    await expect(page.getByText(/Land Space Finder/i).first()).toBeVisible();
  });

  test("authenticated Super Admin sees locked screens & 403 FEATURE_LOCKED on all monetization admin routes", async ({
    page,
  }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Requires E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD");

    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin$/);

    for (const lockedAdminRoute of [
      "/admin/billing/plans",
      "/admin/billing/plans/new",
      "/admin/subscriptions",
      "/admin/payments",
      "/admin/advertisements",
    ]) {
      await page.goto(lockedAdminRoute, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByTestId("monetization-rollout-locked-screen"),
        `${lockedAdminRoute} must render locked screen in public launch mode`
      ).toBeVisible({ timeout: 10_000 });
    }

    const apiChecks = await page.evaluate(async () => {
      const urls = [
        "/api/admin/billing/plans",
        "/api/admin/billing/subscriptions",
        "/api/admin/billing/payments",
        "/api/admin/billing/reconciliation",
        "/api/admin/advertisements/slots",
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
      expect(check.status, `${check.url} must return 403 FEATURE_LOCKED`).toBe(403);
      expect(check.error).toBe("FEATURE_LOCKED");
    }
  });
});

test.describe("BE-09 Phases 57 & 58 — Isolated Test-Mode Admin Billing, Checkout & Ad E2E", () => {
  test.skip(
    !ISOLATED_MONETIZATION,
    "Runs only against isolated non-production test server (E2E_ISOLATED_MONETIZATION=true)."
  );

  test("Phase 58 & 57: Super Admin creates & approves test plan + ad campaign, Broker completes verified test checkout & downloads invoice PDF", async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    test.skip(
      !ADMIN_EMAIL || !ADMIN_PASSWORD || !BROKER_EMAIL || !BROKER_PASSWORD,
      "Requires isolated test Super Admin & Broker credentials."
    );

    // --- PART 1: Super Admin Billing & Ad Manager (Phase 58) ---
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminCtx.newPage();

    await adminPage.goto("/login?redirectTo=%2Fadmin", { waitUntil: "domcontentloaded" });
    await adminPage.fill('input[name="email"]', ADMIN_EMAIL);
    await adminPage.fill('input[name="password"]', ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForURL(/\/admin$/);

    // 1. Open Plan Management & Create Draft Plan Fixture
    await adminPage.goto("/admin/billing/plans/new", { waitUntil: "domcontentloaded" });
    await expect(adminPage.getByText(/Create Draft Commercial Plan/i)).toBeVisible();

    const fixtureCode = "E2E_AGENCY_SUB_FIXTURE";
    await adminPage.fill("#plan-code", fixtureCode);
    await adminPage.fill("#plan-name", "Agency Listing Test Fixture");
    await adminPage.selectOption("#plan-model", "SUBSCRIPTION");
    await adminPage.selectOption("#plan-account", "BROKER_AGENCY");
    await adminPage.selectOption("#plan-interval", "MONTHLY");
    await adminPage.fill("#plan-price", "2499");
    await adminPage.fill("#plan-days", "30");
    await adminPage.fill("#plan-slots", "15");
    await adminPage.fill("#plan-featured", "3");
    await adminPage.fill("#plan-desc", "Isolated automated QA test fixture plan.");
    await adminPage.click('button:has-text("Save Draft Plan")');

    await expect(adminPage.getByText(/created in DRAFT status/i)).toBeVisible({
      timeout: 15_000,
    });

    // 2. Inspect Plan Detail, Create Immutable v2, Approve for Test Catalog
    await adminPage.getByRole("link", { name: /Inspect & Version/i }).first().click();
    await adminPage.waitForURL(/\/admin\/billing\/plans\/plan_/);
    await adminPage.fill("#ver-price", "2999");
    await adminPage.fill("#ver-reason", "Isolated E2E price versioning verification");
    await adminPage.click('button:has-text("Create Version v2")');
    await expect(adminPage.getByText(/Created immutable version v2/i)).toBeVisible({
      timeout: 15_000,
    });

    await adminPage.click('button:has-text("Approve for Catalog")');
    await expect(adminPage.getByText(/APPROVED_FOR_PUBLIC/i).first()).toBeVisible({
      timeout: 15_000,
    });

    // 3. Open Ad Manager -> Create Ad Slot & Draft Campaign -> Approve
    await adminPage.goto("/admin/advertisements", { waitUntil: "domcontentloaded" });
    await adminPage.fill("#ad-slot-code", "E2E_SEARCH_SPOTLIGHT");
    await adminPage.fill("#ad-slot-name", "E2E Search Feed Spotlight");
    await adminPage.click('button:has-text("Create Ad Slot")');
    await expect(adminPage.getByText(/Created ad slot/i)).toBeVisible({ timeout: 10_000 });

    await adminPage.fill("#camp-name", "E2E Verified Developer Showcase");
    await adminPage.selectOption("#camp-slot", "E2E_SEARCH_SPOTLIGHT");
    await adminPage.fill("#camp-headline", "Explore RERA Registered Homes");
    await adminPage.fill("#camp-city", "bengaluru");
    await adminPage.click('button:has-text("Save Draft Campaign")');
    await expect(adminPage.getByText(/Draft campaign.*created/i)).toBeVisible({
      timeout: 10_000,
    });

    await adminPage.click('button:has-text("Approve for Activation")');
    await expect(adminPage.getByText(/APPROVED_FOR_FUTURE_ACTIVATION/i)).toBeVisible({
      timeout: 10_000,
    });

    // --- PART 2: Authorized Agency Customer Test Checkout E2E (Phase 57) ---
    const buyerCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const buyerPage = await buyerCtx.newPage();

    await buyerPage.goto("/login?redirectTo=%2Fpricing", { waitUntil: "domcontentloaded" });
    await buyerPage.fill('input[name="email"]', BROKER_EMAIL);
    await buyerPage.fill('input[name="password"]', BROKER_PASSWORD);
    await buyerPage.click('button[type="submit"]');
    await buyerPage.waitForURL(/\/pricing/);

    await expect(buyerPage.getByText("Agency Listing Test Fixture")).toBeVisible({
      timeout: 15_000,
    });
    await expect(buyerPage.getByText("₹2,999.00")).toBeVisible();

    await buyerPage.click('button:has-text("Proceed to Test Checkout")');
    await buyerPage.waitForURL(/\/checkout\/pur_/);

    await expect(buyerPage.getByTestId("checkout-total-payable")).toContainText("2,999.00");

    // Complete server-side HMAC-verified test payment
    await buyerPage.click('button:has-text("Complete Verified Test Payment")');
    await expect(buyerPage.getByText(/Payment Verified Server-Side/i)).toBeVisible({
      timeout: 15_000,
    });

    // Reload checkout page and confirm state persists from MongoDB!
    await buyerPage.reload({ waitUntil: "domcontentloaded" });
    await expect(buyerPage.getByText(/Payment Verified Server-Side/i)).toBeVisible();

    // Open Account Billing page and verify subscription, entitlements & downloadable PDF
    await buyerPage.goto("/dashboard/billing", { waitUntil: "domcontentloaded" });
    await expect(buyerPage.getByText("Agency Listing Test Fixture").first()).toBeVisible();
    await expect(buyerPage.getByText("ACTIVE_LISTING_SLOTS")).toBeVisible();

    const pdfHref = await buyerPage
      .locator('a[href*="/api/billing/invoices/"][href*="/pdf"]')
      .first()
      .getAttribute("href");
    expect(pdfHref).toBeTruthy();

    const pdfCheck = await buyerPage.evaluate(async (href) => {
      const r = await fetch(href!);
      const buf = new Uint8Array(await r.arrayBuffer());
      const header = String.fromCharCode(...buf.slice(0, 8));
      return { status: r.status, contentType: r.headers.get("content-type"), header };
    }, pdfHref);
    expect(pdfCheck.status).toBe(200);
    expect(pdfCheck.contentType).toContain("application/pdf");
    expect(pdfCheck.header).toContain("%PDF-1.4");

    // Negative test: forged webhook signature rejected with 401!
    const forgedWh = await buyerPage.evaluate(async () => {
      const r = await fetch("/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-razorpay-signature": "forged_bad_signature",
        },
        body: JSON.stringify({ event: "payment.captured" }),
      });
      return r.status;
    });
    expect(forgedWh).toBe(401);

    // --- PART 3: Super Admin inspects recorded Subscription, Payment & Reconciliation ---
    await adminPage.goto("/admin/subscriptions", { waitUntil: "domcontentloaded" });
    await expect(adminPage.getByText("Agency Listing Test Fixture").first()).toBeVisible();

    await adminPage.goto("/admin/payments", { waitUntil: "domcontentloaded" });
    await expect(adminPage.getByText("Agency Listing Test Fixture").first()).toBeVisible();
    await adminPage.getByRole("tab", { name: /Reconciliation/i }).click();
    await expect(adminPage.getByText(/Zero financial discrepancies/i)).toBeVisible();

    await buyerCtx.close();
    await adminCtx.close();
  });
});
