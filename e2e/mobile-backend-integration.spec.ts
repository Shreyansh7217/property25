import { expect, test } from "@playwright/test";

/**
 * BE-14 Mobile Backend API Contract & Feature Lock Integration Suite
 * Verifies every public & mobile adapter API exposed by Land Space Finder Next.js backend
 * against the live locked production server (http://localhost:3005).
 */
test.describe("BE-14 Mobile Backend Contracts & Launch Lock Preservation", () => {
  test("GET /api/mobile/bootstrap reports exact launch locks, version compatibility & pushDeliveryLive=false", async ({
    request,
  }) => {
    const res = await request.get("/api/mobile/bootstrap");
    expect(res.status()).toBe(200);
    const data = await res.json();

    expect(data.brandName).toBe("Land Space Finder");
    expect(data.publicLaunchMode).toBe(true);
    expect(data.minSupportedAppVersion).toBe("1.0.0");

    // Approved public capabilities are ACTIVE
    expect(data.capabilities.guestDiscovery).toBe(true);
    expect(data.capabilities.propertySearch).toBe(true);
    expect(data.capabilities.projectsDirectory).toBe(true);
    expect(data.capabilities.developersDirectory).toBe(true);
    expect(data.capabilities.financialCalculators).toBe(true);
    expect(data.capabilities.interactiveMap).toBe(true);

    // All locked dashboards, monetization, AI, WhatsApp & live push remain strictly FALSE
    expect(data.capabilities.customerAuthUnlocked).toBe(false);
    expect(data.capabilities.buyerDashboard).toBe(false);
    expect(data.capabilities.tenantDashboard).toBe(false);
    expect(data.capabilities.ownerDashboard).toBe(false);
    expect(data.capabilities.brokerDashboard).toBe(false);
    expect(data.capabilities.builderDashboard).toBe(false);
    expect(data.capabilities.savedProperties).toBe(false);
    expect(data.capabilities.savedSearches).toBe(false);
    expect(data.capabilities.whatsappAutomation).toBe(false);
    expect(data.capabilities.aiChatbot).toBe(false);
    expect(data.capabilities.aiPropertyMatching).toBe(false);
    expect(data.capabilities.paymentsAndSubscriptions).toBe(false);
    expect(data.capabilities.pushDeliveryLive).toBe(false);
  });

  test("Public Discovery APIs (Properties, Detail, Filters, Cities, Projects, Developers, Compare, Stamp Duty) respond cleanly", async ({
    request,
  }) => {
    // 1. Property search
    const searchRes = await request.get("/api/search/properties?purpose=BUY&page=1&pageSize=6");
    expect(searchRes.status()).toBe(200);
    const searchJson = await searchRes.json();
    expect(Array.isArray(searchJson.items)).toBe(true);
    expect(searchJson.totalCount).toBeGreaterThan(0);

    // 2. Property detail for real published listing
    const firstSlug = searchJson.items[0].slug as string;
    const detailRes = await request.get(`/api/properties/${encodeURIComponent(firstSlug)}`);
    expect(detailRes.status()).toBe(200);
    const detailJson = await detailRes.json();
    expect(detailJson.property.slug).toBe(firstSlug);

    // 3. Compare endpoint
    const cmpRes = await request.get(`/api/properties/compare?ids=${encodeURIComponent(firstSlug)}`);
    expect(cmpRes.status()).toBe(200);
    const cmpJson = await cmpRes.json();
    expect(cmpJson.maxAllowed).toBe(4);
    expect(cmpJson.items.length).toBeGreaterThanOrEqual(1);

    // 4. Dynamic filter schema
    const filtersRes = await request.get("/api/search/filters?purpose=BUY");
    expect(filtersRes.status()).toBe(200);

    // 5. Pan-India Cities
    const citiesRes = await request.get("/api/locations/cities?q=Bengaluru&limit=5");
    expect(citiesRes.status()).toBe(200);

    // 6. Public Projects & Developers JSON adapters
    const projRes = await request.get("/api/projects?page=1&pageSize=10");
    expect(projRes.status()).toBe(200);
    const projJson = await projRes.json();
    expect(Array.isArray(projJson.items)).toBe(true);

    const devRes = await request.get("/api/developers");
    expect(devRes.status()).toBe(200);
    const devJson = await devRes.json();
    expect(Array.isArray(devJson.items)).toBe(true);

    // 7. Stamp Duty Estimator (verified Karnataka residential rule)
    const stampRes = await request.post("/api/calculators/stamp-duty/estimate", {
      data: {
        stateCode: "KA",
        propertyCategory: "RESIDENTIAL",
        buyerCategory: "MALE",
        transactionValueInr: 10000000,
      },
    });
    expect([200, 409, 422]).toContain(stampRes.status());
    const stampJson = await stampRes.json();
    expect(typeof stampJson.ok).toBe("boolean");
  });

  test("Mobile auth login, device registration & well-known association endpoints fail closed in locked unconfigured launch mode", async ({
    request,
  }) => {
    // Guest session check returns unauthenticated cleanly
    const sessRes = await request.get("/api/mobile/auth/session");
    expect(sessRes.status()).toBe(200);
    const sessJson = await sessRes.json();
    expect(sessJson.isAuthenticated).toBe(false);
    expect(sessJson.publicLaunchMode).toBe(true);

    // Mobile login strictly blocked with 403 FEATURE_LOCKED during launch mode
    const loginRes = await request.post("/api/mobile/auth/login", {
      headers: { "x-lsf-client": "mobile-native-android" },
      data: { email: "buyer@example.test", password: "Password@123" },
    });
    expect(loginRes.status()).toBe(403);

    // Unauthenticated device registration blocked with 401
    const devTokenRes = await request.post("/api/mobile/devices", {
      data: {
        deviceInstallationId: "install-test-12345678",
        pushToken: "ExponentPushToken[test_token_123456789]",
        platform: "android",
        permissionState: "GRANTED",
      },
    });
    expect(devTokenRes.status()).toBe(401);

    // Mobile enquiries without native client header rejected with 400
    const badClientRes = await request.post("/api/mobile/enquiries", {
      data: { name: "Test" },
    });
    expect(badClientRes.status()).toBe(400);

    // Well-known Universal Links & Android App Links honestly return 404 when store credentials unset
    expect((await request.get("/.well-known/apple-app-site-association")).status()).toBe(404);
    expect((await request.get("/.well-known/assetlinks.json")).status()).toBe(404);
  });
});
