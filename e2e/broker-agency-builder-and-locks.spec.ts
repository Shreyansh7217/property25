import { expect, test } from "@playwright/test";

const ISOLATED_ENABLED = process.env.E2E_ISOLATED_PORTALS === "1";

test.describe("BE-08 Locked Production Launch Mode — Broker, Agency & Builder Lock Regression", () => {
  test.skip(ISOLATED_ENABLED, "Locked-mode assertions run against locked PUBLIC_LAUNCH_MODE=true server");

  test("All Broker, Agency, CRM, and Builder dashboard routes remain strictly LOCKED (404)", async ({
    request,
  }) => {
    const lockedRoutes = [
      "/dashboard/broker",
      "/dashboard/broker/properties",
      "/dashboard/broker/leads",
      "/dashboard/broker/agency",
      "/dashboard/broker/agency/team",
      "/dashboard/broker/agency/invitations",
      "/dashboard/broker/agency/assignments",
      "/dashboard/broker/analytics",
      "/dashboard/broker/profile",
      "/dashboard/broker/settings",
      "/dashboard/builder",
      "/dashboard/builder/projects",
      "/dashboard/builder/properties",
      "/dashboard/builder/leads",
      "/dashboard/builder/team",
      "/dashboard/builder/profile",
    ];

    for (const route of lockedRoutes) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), `${route} must return 404 under PUBLIC_LAUNCH_MODE=true`).toBe(404);
    }
  });

  test("All Broker & Builder API endpoints reject unauthenticated/locked direct calls and CSRF attacks", async ({
    request,
  }) => {
    const protectedGetApis = [
      "/api/broker/overview",
      "/api/broker/leads",
      "/api/broker/agency",
      "/api/broker/agency/team",
      "/api/broker/agency/assignments",
      "/api/broker/follow-ups",
      "/api/builder/overview",
      "/api/builder/projects",
      "/api/builder/leads",
      "/api/builder/team",
      "/api/builder/profile",
    ];

    for (const api of protectedGetApis) {
      const res = await request.get(api);
      expect([401, 403], `${api} must reject direct unauthenticated/locked access`).toContain(
        res.status()
      );
    }

    const csrfRes = await request.post("/api/builder/projects", {
      headers: {
        origin: "https://untrusted-origin.example",
        "content-type": "application/json",
      },
      data: { name: "Blocked CSRF" },
    });
    expect(csrfRes.status()).toBe(403);
  });

  test("Public website and projects discovery remain healthy with zero regression", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Land Space Finder/i);

    await page.goto("/projects", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Singhania Horizon Greens|Projects/i);
  });
});

test.describe("BE-08 Isolated Multi-Role Chromium Verification (Test-Only PUBLIC_LAUNCH_MODE=false)", () => {
  test.skip(!ISOLATED_ENABLED, "Isolated portal E2E runs only when E2E_ISOLATED_PORTALS=1");
  const DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD || "";

  test("Agency Admin (broker@bhumisetu.in) views real overview, CRM pipeline, team, assignments & blocks role escalation", async ({
    page,
    request,
  }) => {
    test.skip(!DEMO_PASSWORD, "Requires E2E_DEMO_PASSWORD");
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.fill('input[type="email"]', "broker@bhumisetu.in");
    await page.fill('input[type="password"]', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/, { timeout: 15_000 });

    await page.goto("/dashboard/broker", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Malhotra Prime Realty/i);

    await page.goto("/dashboard/broker/leads", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Lead Pipeline/i);

    await page.goto("/dashboard/broker/agency/team", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Rohan Kapoor/i);

    await page.goto("/dashboard/broker/agency/assignments", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Malhotra Prime Realty/i);

    // Cross-portal isolation: Broker cannot access Builder API
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const crossBuilderRes = await request.get("/api/builder/projects", {
      headers: { cookie: cookieHeader },
    });
    expect(crossBuilderRes.status()).toBe(403);
  });

  test("Builder (builder@bhumisetu.in) views real projects, workspace tabs, leads, team & blocks direct publish", async ({
    page,
    request,
  }) => {
    test.skip(!DEMO_PASSWORD, "Requires E2E_DEMO_PASSWORD");
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.fill('input[type="email"]', "builder@bhumisetu.in");
    await page.fill('input[type="password"]', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/, { timeout: 15_000 });

    await page.goto("/dashboard/builder", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Singhania Skyline Developers/i);

    await page.goto("/dashboard/builder/projects", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Singhania Horizon Greens/i);

    await page.click('a:has-text("Open Workspace")');
    await page.waitForURL(/\/dashboard\/builder\/projects\//, { timeout: 10_000 });
    await expect(page.locator("body")).toContainText(/Publication Governance/i);

    // Verify Builder cannot direct-publish via API
    const projectUrl = page.url();
    const projectId = projectUrl.split("/").pop()!;
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const origin = new URL(projectUrl).origin;

    const directPubRes = await request.post(`/api/builder/projects/${projectId}/submit-review`, {
      headers: {
        cookie: cookieHeader,
        origin,
        "content-type": "application/json",
      },
      data: { action: "PUBLISH_DIRECT" },
    });
    expect(directPubRes.status()).toBe(403);

    // Verify Builder leads, team & profile pages render cleanly
    await page.goto("/dashboard/builder/leads", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Authorized Project Leads/i);

    await page.goto("/dashboard/builder/team", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Ananya Singhania/i);

    await page.goto("/dashboard/builder/profile", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/Singhania Skyline Developers/i);
  });
});
