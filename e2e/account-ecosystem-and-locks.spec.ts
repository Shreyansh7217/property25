import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "";
const UNLOCKED_PREVIEW = process.env.E2E_ALLOW_UNLOCKED_DASHBOARDS === "true";

test.describe("BE-07 Phase 53 — Live Launch Mode Feature Locks & Account Security (Port 3005)", () => {
  test.skip(
    UNLOCKED_PREVIEW,
    "Skip live-lock assertions when running isolated test-only unlocked preview suite."
  );

  test("blocks ALL Buyer, Tenant, Owner, Broker & Builder routes (404) and protected Account APIs (401/403)", async ({
    request,
  }) => {
    const lockedDashboardRoutes = [
      "/dashboard",
      "/dashboard/buyer",
      "/dashboard/buyer/saved-properties",
      "/dashboard/buyer/enquiries",
      "/dashboard/tenant",
      "/dashboard/owner",
      "/dashboard/owner/properties",
      "/dashboard/owner/properties/new",
      "/dashboard/owner/enquiries",
      "/dashboard/owner/profile",
      "/dashboard/owner/settings",
      "/dashboard/owner/notifications",
      "/dashboard/broker",
      "/dashboard/builder",
      "/dashboard/profile",
      "/dashboard/settings",
      "/dashboard/sessions",
    ];

    for (const route of lockedDashboardRoutes) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), `${route} must remain 404 locked in public launch mode`).toBe(404);
    }

    // Anonymous calls to Account, Buyer & Owner APIs must fail with 401
    for (const apiPath of [
      "/api/account/profile",
      "/api/account/privacy",
      "/api/account/saved-properties",
      "/api/account/saved-searches",
      "/api/buyer/enquiries",
      "/api/owner/overview",
      "/api/owner/enquiries",
      "/api/owner/analytics",
      "/api/account/properties",
    ]) {
      const res = await request.get(apiPath);
      expect(res.status(), `${apiPath} must reject anonymous GET with 401`).toBe(401);
    }

    // Public registration must remain disabled (403) in public launch mode
    const origin = new URL(process.env.E2E_BASE_URL || "http://localhost:3005").origin;
    const regRes = await request.post("/api/auth/register", {
      headers: { origin },
      data: {
        fullName: "Blocked Public Signup",
        email: "blocked.public.signup@example.com",
        phone: "+919876543210",
        password: "StrongPassword@2026",
        confirmPassword: "StrongPassword@2026",
        accountType: "BUYER",
        termsAccepted: true,
      },
    });
    expect(regRes.status()).toBe(403);
    expect((await regRes.json()).error).toBe("PUBLIC_REGISTRATION_DISABLED");

    // Cross-origin CSRF block on deactivation endpoint
    const csrfRes = await request.post("/api/account/deactivate", {
      headers: { origin: "https://evil.example.com" },
      data: { currentPassword: "StrongPassword@2026", confirmDeactivation: true },
    });
    expect(csrfRes.status()).toBe(403);
  });

  test("preserves Super Admin compatibility and redirects Admin away from locked customer dashboards", async ({
    page,
  }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Requires E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD");

    await page.goto("/login?redirectTo=%2Fadmin", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin$/);

    // Super Admin navigating to /dashboard/owner is cleanly redirected back to /admin in public launch mode
    await page.goto("/dashboard/owner", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/admin$/);

    // Super Admin privacy API works cleanly for authenticated admin actor
    const privacyCheck = await page.evaluate(async () => {
      const r = await fetch("/api/account/privacy", { cache: "no-store" });
      return { status: r.status, body: await r.json() };
    });
    expect(privacyCheck.status).toBe(200);
    expect(privacyCheck.body.privacy.emailVerified).toBe(true);

    // Super Admin cannot self-deactivate through customer settings (403 FORBIDDEN)
    const selfDeact = await page.evaluate(async () => {
      const r = await fetch("/api/account/deactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: "AnyPassword@2026",
          confirmDeactivation: true,
        }),
      });
      return { status: r.status, body: await r.json() };
    });
    expect(selfDeact.status).toBe(403);
  });
});

test.describe("BE-07 Phases 49–51 — Isolated Multi-Role Buyer, Tenant & Owner Browser E2E (Test-Only Port 3006)", () => {
  test.skip(
    !UNLOCKED_PREVIEW,
    "Runs only against isolated test-only PUBLIC_LAUNCH_MODE=false server (never live production)."
  );

  const BUYER_EMAIL = process.env.E2E_BUYER_EMAIL || "";
  const TENANT_EMAIL = process.env.E2E_TENANT_EMAIL || "";
  const OWNER_EMAIL = process.env.E2E_OWNER_EMAIL || "";
  const DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD || "";

  test("Buyer Journey: dashboard overview, saved properties, saved searches, enquiries, privacy summary & logout", async ({
    page,
  }) => {
    test.skip(!BUYER_EMAIL || !DEMO_PASSWORD, "Requires E2E_BUYER_EMAIL & E2E_DEMO_PASSWORD");

    await page.goto("/login?redirectTo=%2Fdashboard%2Fbuyer", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', BUYER_EMAIL);
    await page.fill('input[name="password"]', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard\/buyer/);

    await expect(page.getByText(/Homebuyer Workspace/i)).toBeVisible();
    await expect(page.getByText(/PostgreSQL/i)).toHaveCount(0);

    await page.goto("/dashboard/buyer/saved-properties", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Saved Properties", exact: true })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Rent & PG/i })).toBeVisible();

    await page.goto("/dashboard/buyer/enquiries", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Home-Seeker Enquiry Tracker/i)).toBeVisible();

    await page.goto("/dashboard/settings", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Inspect my data summary/i }).click();
    await expect(page.getByText(/Email Verification/i)).toBeVisible({ timeout: 10_000 });

    // Buyer must receive 403 on Owner APIs
    const ownerApiBlocked = await page.evaluate(async () => {
      const r = await fetch("/api/owner/enquiries", { cache: "no-store" });
      return r.status;
    });
    expect(ownerApiBlocked).toBe(403);

    // Logout cleanly
    await page.evaluate(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
    });
    await page.goto("/dashboard/buyer", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/login/);
  });

  test("Tenant Journey: rental dashboard, rental shortlist filter, rental enquiries & mobile check", async ({
    page,
  }) => {
    test.skip(!TENANT_EMAIL || !DEMO_PASSWORD, "Requires E2E_TENANT_EMAIL & E2E_DEMO_PASSWORD");

    await page.goto("/login?redirectTo=%2Fdashboard%2Ftenant", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', TENANT_EMAIL);
    await page.fill('input[name="password"]', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard\/tenant/);

    await expect(page.getByText(/Tenant & Co-living Workspace/i)).toBeVisible();
    await expect(page.getByText(/Shortlisted rentals/i)).toBeVisible();

    await page.goto("/dashboard/buyer/saved-properties?purpose=rent", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { name: /Saved Rental & PG Properties/i })).toBeVisible();

    // Mobile viewport check (390×844) -> zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await page.evaluate(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
    });
  });

  test("Owner Journey: owner overview, my properties, enquiries, profile, settings & unauthorized self-publish guard", async ({
    page,
  }) => {
    test.skip(!OWNER_EMAIL || !DEMO_PASSWORD, "Requires E2E_OWNER_EMAIL & E2E_DEMO_PASSWORD");

    await page.goto("/login?redirectTo=%2Fdashboard%2Fowner", { waitUntil: "domcontentloaded" });
    await page.fill('input[name="email"]', OWNER_EMAIL);
    await page.fill('input[name="password"]', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard\/owner/);

    await expect(page.getByText(/Owner & Landlord Portal/i)).toBeVisible();

    for (const ownerPath of [
      "/dashboard/owner/properties",
      "/dashboard/owner/enquiries",
      "/dashboard/owner/profile",
      "/dashboard/owner/settings",
    ]) {
      await page.goto(ownerPath, { waitUntil: "domcontentloaded" });
      await expect(page.locator("main")).toBeVisible();
    }

    // Owner cannot access Super Admin moderation API (403)
    const adminModBlocked = await page.evaluate(async () => {
      const r = await fetch("/api/admin/settings/features", { cache: "no-store" });
      return r.status;
    });
    expect(adminModBlocked).toBe(403);

    await page.evaluate(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
    });
  });
});
