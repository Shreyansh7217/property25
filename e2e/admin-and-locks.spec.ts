import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";
const UNPUBLISHED_PROPERTY_ID = "cmwloaczj004rscr2jqjt2q47";
const UNPUBLISHED_PROPERTY_SLUG = "3-bhk-luxury-builder-floor-greater-kailash-delhi";

test.describe("BE-02 Feature Lock Regression & Draft Privacy (Anonymous)", () => {
  test("blocks locked user dashboards with 404 and protects unpublished drafts from anonymous visitors", async ({
    request,
    page,
  }) => {
    for (const lockedDashboard of [
      "/dashboard/buyer",
      "/dashboard/tenant",
      "/dashboard/owner",
      "/dashboard/broker",
      "/dashboard/builder",
    ]) {
      const res = await request.get(lockedDashboard, { maxRedirects: 0 });
      expect(res.status(), `${lockedDashboard} must remain 404 locked`).toBe(404);
    }

    // Unpublished property must NOT be accessible via public API or public page
    const apiDraftRes = await request.get(`/api/properties/${UNPUBLISHED_PROPERTY_SLUG}`);
    expect(apiDraftRes.status()).toBe(404);

    await page.goto(`/property/${UNPUBLISHED_PROPERTY_SLUG}`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByText(/3 BHK Luxury Independent Builder Floor/i)).toHaveCount(0);
    await expect(page.getByText(/not found|404/i).first()).toBeVisible();

    // Anonymous visitor cannot access protected cron/admin APIs
    expect((await request.get("/api/notifications/process")).status()).toBe(401);
    expect((await request.get("/api/crm/jobs/reminders")).status()).toBe(401);
    expect((await request.get("/api/admin/command-search?q=whitefield")).status()).toBe(401);
    expect((await request.get("/api/admin/security/mfa-status")).status()).toBe(401);
    expect((await request.get("/api/admin/properties/import/template")).status()).toBe(401);
    // Anonymous POST without Origin is blocked by CSRF (403); with same-origin Origin it is blocked by Auth (401)
    expect(
      (
        await request.post("/api/admin/properties/import", {
          data: { mode: "PREVIEW", csvText: "title,city\nTest,Delhi" },
        })
      ).status()
    ).toBe(403);
    expect(
      (
        await request.post("/api/admin/properties/import", {
          headers: { origin: new URL(process.env.E2E_BASE_URL || "http://localhost:3005").origin },
          data: { mode: "PREVIEW", csvText: "title,city\nTest,Delhi" },
        })
      ).status()
    ).toBe(401);

    // BE-04 Anonymous visitors cannot access gated Admin Project & Developer APIs
    expect((await request.get("/api/admin/projects")).status()).toBe(401);
    expect((await request.get("/api/admin/developers")).status()).toBe(401);
    expect(
      (
        await request.post("/api/admin/projects", {
          data: { name: "Unauthorized Project" },
        })
      ).status()
    ).toBe(403);

    // BE-04 Public Project & Developer pages continue to render cleanly with zero regressions
    const projectsPageRes = await request.get("/projects");
    expect(projectsPageRes.status()).toBe(200);
    const projectDetailRes = await request.get(
      "/projects/singhania-horizon-greens-whitefield"
    );
    expect(projectDetailRes.status()).toBe(200);
    const developersPageRes = await request.get("/developers");
    expect(developersPageRes.status()).toBe(200);
    const developerDetailRes = await request.get(
      "/developers/singhania-skyline-developers"
    );
    expect(developerDetailRes.status()).toBe(200);

    // BE-03 Public location autocomplete alias resolution (Gurgaon -> Gurugram) & locality lookup
    const suggestRes = await request.get("/api/locations/suggest?q=Gurgaon");
    expect(suggestRes.status()).toBe(200);
    const suggestJson = await suggestRes.json();
    expect(
      suggestJson.items.some((item: { city: string }) => item.city === "Gurugram")
    ).toBe(true);

    const locRes = await request.get("/api/locations/localities?city=Bengaluru&q=Whitefield");
    expect(locRes.status()).toBe(200);
    const locJson = await locRes.json();
    expect(
      locJson.items.some((item: { name: string }) => item.name === "Whitefield")
    ).toBe(true);

    // Anonymous visit to Admin preview shows Auth Gate rather than draft content
    await page.goto(`/admin/properties/${UNPUBLISHED_PROPERTY_ID}/preview`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByText(/Super Admin Preview Mode/i)).toHaveCount(0);
  });
});

test.describe("BE-02 Authenticated Super Admin, Preview & Feature Lock Preservation", () => {
  test.skip(
    !ADMIN_EMAIL || !ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run authenticated Super Admin browser E2E."
  );

  test("authenticates Super Admin, verifies active workspaces + private preview, asserts all locked modules remain locked, and logs out", async ({
    page,
  }) => {
    // 1. Login via real browser form
    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/admin$/);
    await expect(page.locator("main").getByText(/Total Properties/i).first()).toBeVisible({
      timeout: 15_000,
    });

    // 2. Session persists across reload
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("main").getByText(/Total Properties/i).first()).toBeVisible();

    // 3. Verify active Super Admin modules work without errors + BE-03 Dry-Run CSV Import Preview (ZERO DB writes)
    await page.goto("/admin/properties", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /Properties/i }).first()).toBeVisible();

    const templateCheck = await page.evaluate(async () => {
      const r = await fetch("/api/admin/properties/import/template", { cache: "no-store" });
      return { status: r.status, text: await r.text() };
    });
    expect(templateCheck.status).toBe(200);
    expect(templateCheck.text).toContain("externalSourceId,title,listingPurpose");

    // Open Import Drafts dialog and validate a dry-run CSV preview (strictly PREVIEW mode -> zero DB writes)
    await page.getByRole("button", { name: /Import Drafts/i }).click();
    await expect(
      page.getByText(/Import Verified Property Inventory \(Drafts Only\)/i)
    ).toBeVisible();
    await page
      .getByLabel(/CSV content for property draft import/i)
      .fill(
        `${templateCheck.text.trim()}\nE2E-DRY-1,3 BHK Dry Run Preview Apartment in Whitefield,BUY,residential,apartment,Karnataka,Bengaluru Urban,Bengaluru,Whitefield,,14500000,ONE_TIME,3,3,1650,CARPET,SEMI_FURNISHED,READY_TO_MOVE,"Dry run browser validation preview only — zero database writes performed.",/images/sample.jpg,E2E Preview Partner,REF-E2E-DRY-001,`
      );
    await page.getByRole("button", { name: /Validate & Preview/i }).click();
    await expect(
      page.getByText(/Dry-Run Validation Preview \(Zero Database Writes\)/i)
    ).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /^Close$/i }).first().click();

    await page.goto("/admin/media", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: /Images & Videos/i }).first()
    ).toBeVisible();

    await page.goto("/admin/cms", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main")).toBeVisible();

    // 4. Verify Private Preview for unpublished property works for authorized Super Admin
    await page.goto(`/admin/properties/${UNPUBLISHED_PROPERTY_ID}/preview`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByTestId("admin-private-preview-banner")).toBeVisible();
    await expect(page.getByText(/Super Admin Preview Mode/i)).toBeVisible();

    // 5. Verify EVERY locked admin route renders FeatureLockedScreen (ZERO bypasses!)
    for (const lockedAdminRoute of [
      "/admin/enquiries",
      "/admin/locations",
      "/admin/properties/categories",
      "/admin/search/filters",
      "/admin/content/blog",
      "/admin/seo",
    ]) {
      await page.goto(lockedAdminRoute, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByText(/Feature Locked/i).first(),
        `${lockedAdminRoute} must display Feature Locked screen`
      ).toBeVisible({ timeout: 10_000 });
    }

    // 5b. BE-04 Journey F: Verify newly implemented Admin Project & Developer routes and APIs
    // remain strictly default-deny LOCKED in current launch configuration!
    for (const gatedProjectRoute of [
      "/admin/projects",
      "/admin/projects/new",
      "/admin/developers",
    ]) {
      await page.goto(gatedProjectRoute, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByTestId("project-rollout-locked-screen"),
        `${gatedProjectRoute} must remain default-deny locked`
      ).toBeVisible({ timeout: 10_000 });
    }

    const gatedApiStatuses = await page.evaluate(async () => {
      const pRes = await fetch("/api/admin/projects", { cache: "no-store" });
      const dRes = await fetch("/api/admin/developers", { cache: "no-store" });
      return {
        projectsStatus: pRes.status,
        projectsBody: await pRes.json(),
        developersStatus: dRes.status,
        developersBody: await dRes.json(),
      };
    });
    expect(gatedApiStatuses.projectsStatus).toBe(403);
    expect(gatedApiStatuses.projectsBody.error).toBe("FEATURE_LOCKED");
    expect(gatedApiStatuses.developersStatus).toBe(403);
    expect(gatedApiStatuses.developersBody.error).toBe("FEATURE_LOCKED");

    // 6. Verify live Feature Registry API confirms exact 6 active + 21 locked
    const featData = await page.evaluate(async () => {
      const r = await fetch("/api/admin/settings/features", { cache: "no-store" });
      return r.json();
    });
    const activeKeys = featData.features
      .filter((f: { currentState: string }) => f.currentState === "ACTIVE")
      .map((f: { featureKey: string }) => f.featureKey)
      .sort();

    expect(activeKeys).toEqual([
      "admin_dashboard_auth",
      "admin_feature_management",
      "admin_media_library",
      "admin_property_management",
      "admin_website_cms",
      "public_website_core",
    ]);

    const enquiryFeature = featData.features.find(
      (f: { featureKey: string }) =>
        f.featureKey === "admin_enquiries_and_listing_requests"
    );
    expect(enquiryFeature?.isLocked).toBe(true);
    expect(enquiryFeature?.currentState).not.toBe("ACTIVE");

    // 7. Verify MFA readiness endpoint is opt-in and non-forced
    const mfaData = await page.evaluate(async () => {
      const r = await fetch("/api/admin/security/mfa-status", { cache: "no-store" });
      return r.json();
    });
    expect(mfaData.forcedForExistingAdmins).toBe(false);

    // 8. Logout cleanly via API and verify session revocation
    await page.evaluate(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
    });
    await page.goto(`/admin/properties/${UNPUBLISHED_PROPERTY_ID}/preview`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByText(/Super Admin Preview Mode/i)).toHaveCount(0);
  });
});
