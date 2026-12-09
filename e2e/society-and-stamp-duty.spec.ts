import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";

test.describe("BE-06 Public Default-Deny Locks & Verified Stamp Duty Calculator (Chromium)", () => {
  test("enforces default-deny locks on /societies*, /api/societies*, /api/admin/societies*, and /api/admin/stamp-duty-rules*", async ({
    page,
    request,
  }) => {
    // Public Society Directory & Detail render default-deny locked screen (zero fake data)
    for (const path of ["/societies", "/societies/sample-community"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByTestId("public-society-locked-screen"),
        `${path} must show default-deny locked screen`
      ).toBeVisible({ timeout: 10_000 });
    }

    // Public Society APIs return 403 FEATURE_LOCKED
    for (const apiPath of ["/api/societies", "/api/societies/sample-community"]) {
      const res = await request.get(apiPath);
      expect(res.status()).toBe(403);
      expect((await res.json()).error).toBe("FEATURE_LOCKED");
    }

    // Admin APIs reject anonymous GET with 401 and cross-origin POST with 403
    expect((await request.get("/api/admin/societies")).status()).toBe(401);
    expect((await request.get("/api/admin/stamp-duty-rules")).status()).toBe(401);
    expect(
      (
        await request.post("/api/admin/societies", {
          data: { name: "Unauthorized Society" },
        })
      ).status()
    ).toBe(403);
    expect(
      (
        await request.post("/api/admin/stamp-duty-rules", {
          data: { ruleCode: "UNAUTH_RULE" },
        })
      ).status()
    ).toBe(403);

    // Controlled public Stamp Duty estimate endpoint verifies official rules + honest unavailable state
    const kaRes = await request.get(
      "/api/calculators/stamp-duty/estimate?stateCode=KA&subJurisdictionCode=URBAN_CORPORATION&transactionValueInr=10000000"
    );
    expect(kaRes.status()).toBe(200);
    const kaJson = await kaRes.json();
    expect(kaJson.ok).toBe(true);
    expect(kaJson.estimate.stampDuty.totalInr).toBe(560_000);
    expect(kaJson.estimate.registrationFee.totalInr).toBe(200_000);
    expect(kaJson.estimate.totalStatutoryEstimateInr).toBe(760_000);

    const hrRes = await request.get(
      "/api/calculators/stamp-duty/estimate?stateCode=HR&transactionValueInr=10000000"
    );
    expect(hrRes.status()).toBe(422);
    expect((await hrRes.json()).errorCode).toBe("UNSUPPORTED_JURISDICTION");
  });

  test("verifies public Stamp Duty Calculator across MH, KA, DL, and unsupported state Haryana (Desktop + Mobile)", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/resources/stamp-duty-calculator", {
      waitUntil: "domcontentloaded",
    });

    // 1. Default Karnataka Urban ₹1,00,00,000 -> ₹5,60,000 Stamp + ₹2,00,000 Reg = ₹7,60,000
    await expect(page.getByText("₹7,60,000").first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("₹5,60,000").first()).toBeVisible();
    await expect(page.getByText("₹2,00,000").first()).toBeVisible();
    await expect(page.locator('a[href*="igr.karnataka.gov.in"]').first()).toBeVisible();

    // 2. Switch to Maharashtra (Mumbai MCGM default) -> Male ₹6,30,000, Sole Female ₹5,30,000
    await page.selectOption("#sd-state", "MH");
    await expect(page.getByText("₹6,30,000").first()).toBeVisible();
    await expect(page.locator('a[href*="igrmaharashtra.gov.in"]').first()).toBeVisible();

    await page.getByRole("button", { name: /Sole Female/i }).click();
    await expect(page.getByText("₹5,30,000").first()).toBeVisible();

    // 3. Switch to Delhi (Sole Female stays selected) -> 4% Stamp (₹4,00,000) + Reg ₹1,00,100 = ₹5,00,100
    await page.selectOption("#sd-state", "DL");
    await expect(page.getByText("₹5,00,100").first()).toBeVisible();
    await expect(page.locator('a[href*="revenue.delhi.gov.in"]').first()).toBeVisible();

    // 4. Switch to unverified state Haryana -> displays honest unavailable state (NO false ₹0 estimate)
    await page.selectOption("#sd-state", "HR");
    await expect(
      page.getByText(/Official Rule Pending Verification for Haryana/i)
    ).toBeVisible();
    await expect(
      page.getByText(/Statutory charges are NOT assumed to be ₹0/i)
    ).toBeVisible();

    // 5. Mobile viewport check (390×844) — zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.selectOption("#sd-state", "KA");
    await expect(page.getByText("₹7,60,000").first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);
    expect(consoleErrors).toEqual([]);
  });
});

test.describe("BE-06 Authenticated Super Admin Governance Verification (Chromium)", () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run authenticated Super Admin browser E2E."
  );

  test("confirms Super Admin sees locked screens on Society & DB Stamp Duty Rule Management and verified read-only registry", async ({
    page,
  }) => {
    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin$/);

    // Module A Admin Society routes remain default-deny locked
    for (const route of ["/admin/societies", "/admin/societies/new"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByTestId("society-rollout-locked-screen"),
        `${route} must show locked governance screen`
      ).toBeVisible({ timeout: 10_000 });
    }

    // Module B existing read-only registry continues working with 8/8 parity banner
    await page.goto("/admin/settings/stamp-duty-rules", {
      waitUntil: "domcontentloaded",
    });
    await expect(
      page.getByText(/Statutory Stamp Duty Rule Registry/i).first()
    ).toBeVisible();
    await expect(page.getByText(/8\/8 Statutory Parity Verified/i)).toBeVisible();

    // Module B gated DB Rule Manager remains default-deny locked
    await page.goto("/admin/settings/stamp-duty-rules/manage", {
      waitUntil: "domcontentloaded",
    });
    await expect(
      page.getByTestId("stamp-duty-rollout-locked-screen")
    ).toBeVisible({ timeout: 10_000 });

    // Authenticated admin calls to gated APIs return 403 FEATURE_LOCKED
    const apiStatuses = await page.evaluate(async () => {
      const sRes = await fetch("/api/admin/societies", { cache: "no-store" });
      const rRes = await fetch("/api/admin/stamp-duty-rules", { cache: "no-store" });
      return {
        socStatus: sRes.status,
        socBody: await sRes.json(),
        ruleStatus: rRes.status,
        ruleBody: await rRes.json(),
      };
    });
    expect(apiStatuses.socStatus).toBe(403);
    expect(apiStatuses.socBody.error).toBe("FEATURE_LOCKED");
    expect(apiStatuses.ruleStatus).toBe(403);
    expect(apiStatuses.ruleBody.error).toBe("FEATURE_LOCKED");
  });
});
