import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";
const BUYER_EMAIL = process.env.E2E_BUYER_EMAIL || "";
const BUYER_PASSWORD = process.env.E2E_BUYER_PASSWORD || "";
const ISOLATED_MI = process.env.E2E_ISOLATED_MARKET_INTEL === "true";

test.describe("BE-11 Journeys D & F — Public Calculators Active + Strict Locked Launch Mode", () => {
  test.skip(
    ISOLATED_MI,
    "Runs against live locked Public Launch Mode production server (PUBLIC_LAUNCH_MODE=true)."
  );

  test("Journeys D & F: Existing Rental Yield Calculator & Locality Compare stay active while gated BE-11 routes/APIs remain locked", async ({
    page,
    request,
  }) => {
    // Existing public Rental Yield Calculator remains 100% active & zero-overflow
    await page.goto("/resources/rental-yield-calculator", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/Gross Rental Yield/i).first()).toBeVisible();
    const overflowPx = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
    );
    expect(overflowPx).toBe(0);

    // Gated BE-11 customer pages MUST return 404 in Public Launch Mode
    for (const lockedPage of [
      "/market-intelligence/valuation",
      "/market-intelligence/trends",
    ]) {
      const res = await request.get(lockedPage, { maxRedirects: 0 });
      expect(res.status(), `${lockedPage} must remain 404 locked`).toBe(404);
    }

    const baseOrigin = new URL(
      process.env.E2E_BASE_URL || "http://localhost:3005"
    ).origin;

    // Gated BE-11 public APIs fail closed (403 FEATURE_LOCKED)
    expect(
      (
        await request.post("/api/market-intelligence/valuation", {
          headers: { origin: baseOrigin },
          data: {
            citySlug: "bengaluru",
            localitySlug: "whitefield",
            propertyCategory: "RESIDENTIAL",
            propertyType: "APARTMENT",
            areaValue: 1400,
            areaBasis: "CARPET",
          },
        })
      ).status()
    ).toBe(403);

    expect(
      (
        await request.get(
          "/api/market-intelligence/trends?citySlug=bengaluru&localitySlug=whitefield"
        )
      ).status()
    ).toBe(403);

    expect(
      (
        await request.post("/api/market-intelligence/investment-analysis", {
          headers: { origin: baseOrigin },
          data: { propertyPurchasePriceInr: 10_000_000, rentAmountInr: 40_000 },
        })
      ).status()
    ).toBe(403);

    // Cron endpoint blocks unauthenticated callers (401)
    expect(
      (await request.get("/api/market-intelligence/jobs/snapshots")).status()
    ).toBe(401);

    // Super Admin BI APIs block anonymous callers (401)
    for (const adminApi of [
      "/api/admin/analytics/market-intelligence",
      "/api/admin/analytics/market-intelligence/snapshots",
      "/api/admin/analytics/market-intelligence/jobs",
    ]) {
      expect((await request.get(adminApi)).status(), `${adminApi} requires auth`).toBe(
        401
      );
    }
  });

  test("Journey F (Admin): Authenticated Super Admin sees locked BI screen & 403 FEATURE_LOCKED on Admin Analytics APIs", async ({
    page,
  }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Requires E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD");

    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "networkidle" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin$/);

    await page.goto("/admin/analytics/market-intelligence", {
      waitUntil: "domcontentloaded",
    });
    await expect(
      page.getByTestId("market-intelligence-locked-screen")
    ).toBeVisible({ timeout: 10_000 });

    const apiChecks = await page.evaluate(async () => {
      const urls = [
        "/api/admin/analytics/market-intelligence",
        "/api/admin/analytics/market-intelligence/snapshots",
        "/api/admin/analytics/market-intelligence/jobs",
      ];
      return Promise.all(
        urls.map(async (u) => {
          const r = await fetch(u, { cache: "no-store" });
          const j = await r.json();
          return { url: u, status: r.status, error: j.error };
        })
      );
    });
    for (const c of apiChecks) {
      expect(c.status).toBe(403);
      expect(c.error).toBe("FEATURE_LOCKED");
    }
  });
});

test.describe("BE-11 Journeys A–E — Isolated Valuation, Historical Trends, Investment & Super Admin BI", () => {
  test.skip(
    !ISOLATED_MI,
    "Runs only against isolated non-production test server (E2E_ISOLATED_MARKET_INTEL=true)."
  );

  test("Journeys A–E: Property Insights, Multi-Period Trends, Explainable Valuation (Available + Insufficient), Investment Cash Flow & Super Admin BI RBAC", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    test.skip(
      !ADMIN_EMAIL || !ADMIN_PASSWORD || !BUYER_EMAIL || !BUYER_PASSWORD,
      "Requires isolated test Super Admin and Buyer credentials."
    );

    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();

    // --- Journey A: Property Price Insights (Active allowed, Unpublished 404) ---
    await page.goto("/market-intelligence/valuation", { waitUntil: "networkidle" });
    const propInsightCheck = await page.evaluate(async () => {
      const rActive = await fetch("/api/market-intelligence/properties/be11-wf-apt-1", {
        cache: "no-store",
      });
      const activeJson = await rActive.json();
      const rDraft = await fetch("/api/market-intelligence/properties/be11-draft-private", {
        cache: "no-store",
      });
      return {
        activeStatus: rActive.status,
        activeJson,
        draftStatus: rDraft.status,
      };
    });
    expect(propInsightCheck.activeStatus).toBe(200);
    expect(propInsightCheck.activeJson.dataCategory).toBe("LISTING_ASKING_PRICE");
    expect(propInsightCheck.activeJson.areaMeasurements[0].observedPricePerSqftInr).toBe(
      10_000
    );
    expect(propInsightCheck.draftStatus).toBe(404);

    // --- Journey C: Valuation Estimator — AVAILABLE on Whitefield (6 seeded comparables) ---
    await page.fill("#val-city", "bengaluru");
    await page.fill("#val-loc", "whitefield");
    await page.fill("#val-area", "1500");
    await page.click('button:has-text("Estimate Property Value")');
    await expect(page.getByTestId("valuation-available-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("valuation-estimated-value")).toContainText("₹");
    await expect(page.getByText(/Uncalibrated IQR Band/i)).toBeVisible();

    // --- Journey C (Negative): Sparse Locality -> INSUFFICIENT_VERIFIED_DATA (NEVER ₹0!) ---
    await page.fill("#val-loc", "indiranagar");
    await page.click('button:has-text("Estimate Property Value")');
    await expect(page.getByTestId("valuation-insufficient-data-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/INSUFFICIENT_VERIFIED_DATA/i).first()).toBeVisible();

    // --- Journey B: Locality Historical Price Trends (Truthful Missing-Period Gap) ---
    await page.click('button[role="tab"]:has-text("Locality Price Trends")');
    await page.fill("#tr-city", "bengaluru");
    await page.fill("#tr-loc", "whitefield");
    await page.click('button:has-text("Load Observed Price Trends")');
    await expect(page.getByTestId("trends-result-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/Empty Periods Shown Uninterpolated/i)).toBeVisible();

    // --- Journey D: Rental Yield & Levered Cash Flow ---
    await page.click('button[role="tab"]:has-text("Rental Yield & Cash Flow")');
    await page.click('button:has-text("Calculate Yield & Cash Flow")');
    await expect(page.getByTestId("investment-result-card")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("gross-yield-value")).toContainText("4%");

    // --- Journey E (Unauthorized Buyer): Buyer gets 403 on Super Admin BI API ---
    await page.goto("/login?redirectTo=%2F", { waitUntil: "networkidle" });
    await page.fill('input[name="email"]', BUYER_EMAIL);
    await page.fill('input[name="password"]', BUYER_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1200);
    const buyerBiStatus = await page.evaluate(async () => {
      const r = await fetch("/api/admin/analytics/market-intelligence", {
        cache: "no-store",
      });
      return r.status;
    });
    expect(buyerBiStatus).toBe(403);
    await ctx.close();

    // --- Journey E (Authorized Super Admin): BI Console, Snapshot Sweep & Diagnostics ---
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminCtx.newPage();
    await adminPage.goto("/login?redirectTo=%2Fadmin", { waitUntil: "networkidle" });
    await adminPage.fill('input[name="email"]', ADMIN_EMAIL);
    await adminPage.fill('input[name="password"]', ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForURL(/\/admin$/);

    await adminPage.goto("/admin/analytics/market-intelligence", {
      waitUntil: "networkidle",
    });
    await expect(adminPage.getByTestId("admin-market-intelligence-console")).toBeVisible({
      timeout: 15_000,
    });
    await expect(adminPage.getByText(/Data Quality Diagnostics/i)).toBeVisible();
    await expect(adminPage.getByText(/BLOCKED/i).first()).toBeVisible();

    // Run Dry-Run Preview & Apply Snapshot Sweep
    await adminPage.click('button:has-text("Dry-Run Sweep")');
    await expect(adminPage.getByText(/Dry-run preview/i)).toBeVisible({ timeout: 15_000 });

    await adminPage.click('button:has-text("Capture Snapshots")');
    await expect(adminPage.getByText(/Applied snapshot sweep/i)).toBeVisible({
      timeout: 15_000,
    });

    await adminCtx.close();
  });
});
