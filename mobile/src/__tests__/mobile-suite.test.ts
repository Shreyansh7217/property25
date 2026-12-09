import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Mock react-native Platform cleanly for headless Node unit testing
vi.mock("react-native", () => ({
  Platform: { OS: "android" },
}));

import { assertNoEmbeddedSecrets, resolveMobileConfig } from "../config/env";
import { mobileApiRequest, MobileApiError } from "../api/client";
import {
  fetchComparableProperties,
  fetchDynamicFilterSchema,
  fetchMobileBootstrap,
  fetchPropertyDetailBySlug,
  fetchPublicDevelopers,
  fetchPublicProjects,
  searchPanIndiaCities,
  searchPublishedProperties,
} from "../api/endpoints";
import {
  calculateHomeAffordability,
  calculateHomeLoanEmi,
  calculateRentalYield,
  formatInrCompact,
  formatInrFull,
} from "../calculators/engine";
import { parseAndValidateDeepLink } from "../linking/deep-links";
import {
  clearSecureSessionToken,
  getOrCreateInstallationId,
  readSecureSessionToken,
  saveSecureSessionToken,
  type SecureKeyValueAdapter,
} from "../auth/secure-session";
import { getPushReadinessStatus, PUSH_DELIVERY_LIVE } from "../notifications/push-readiness";

const TEST_CONFIG = {
  appEnv: "test" as const,
  apiBaseUrl: "https://api.landspacefinder.test",
  deepLinkHost: "landspacefinder.in",
  mapProvider: "NATIVE_PLATFORM_DEFAULT",
  telemetryEnabled: false,
  appVersion: "1.0.0",
  isConfigured: true,
  configurationError: null,
};

function makeJsonFetch(body: unknown, status = 200) {
  return vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));
}

describe("BE-14 Phase 68 — Comprehensive Mobile App Unit, Integration & Security Suite (20 Areas)", () => {
  it("1 & 4 & 5 & 6. Public Property Search, Pagination, Location Filtering & Category Filters", async () => {
    const fetchMock = makeJsonFetch({
      items: [
        {
          id: "p1",
          slug: "whitefield-villa",
          title: "4 BHK Whitefield Villa",
          transactionType: "BUY",
          category: "RESIDENTIAL",
          propertyType: "VILLA",
          price: 42000000,
          location: { city: "Bengaluru", state: "Karnataka", locality: "Whitefield" },
        },
      ],
      totalCount: 25,
      page: 2,
      pageSize: 12,
    });

    const res = await searchPublishedProperties(
      {
        city: "Bengaluru",
        purpose: "BUY",
        category: "residential",
        bedrooms: [3, 4],
        minPrice: 10000000,
        maxPrice: 50000000,
        page: 2,
        pageSize: 12,
      },
      { fetchImpl: fetchMock as unknown as typeof fetch, configOverride: TEST_CONFIG }
    );

    expect(res.items).toHaveLength(1);
    expect(res.totalCount).toBe(25);
    expect(res.totalPages).toBe(3);
    expect(res.hasMore).toBe(true);
    const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(calledUrl).toContain("city=Bengaluru");
    expect(calledUrl).toContain("category=residential");
    expect(calledUrl).toContain("bedrooms=3%2C4");
    expect(calledUrl).toContain("page=2");

    const filterFetch = makeJsonFetch({
      categories: [{ value: "residential", label: "Residential" }],
    });
    const schema = await fetchDynamicFilterSchema(
      { purpose: "BUY" },
      { fetchImpl: filterFetch as unknown as typeof fetch, configOverride: TEST_CONFIG }
    );
    expect(schema.categories?.[0]?.value).toBe("residential");

    const cityFetch = makeJsonFetch({
      items: [{ id: "c1", name: "Bengaluru", slug: "bengaluru", stateName: "Karnataka" }],
      totalCount: 1,
    });
    const cities = await searchPanIndiaCities(
      { q: "Beng" },
      { fetchImpl: cityFetch as unknown as typeof fetch, configOverride: TEST_CONFIG }
    );
    expect(cities.items[0]?.name).toBe("Bengaluru");
  });

  it("2 & 3. Property Detail & Published-Only Visibility (404 on unpublished)", async () => {
    const okFetch = makeJsonFetch({
      property: {
        id: "p1",
        slug: "luxury-3bhk-indiranagar",
        title: "3 BHK Indiranagar Residence",
        price: 28500000,
        transactionType: "BUY",
        category: "RESIDENTIAL",
        propertyType: "APARTMENT",
        location: { city: "Bengaluru", state: "Karnataka", locality: "Indiranagar" },
      },
    });
    const prop = await fetchPropertyDetailBySlug("luxury-3bhk-indiranagar", {
      fetchImpl: okFetch as unknown as typeof fetch,
      configOverride: TEST_CONFIG,
    });
    expect(prop.title).toBe("3 BHK Indiranagar Residence");

    const notFoundFetch = makeJsonFetch({ error: "NOT_FOUND", message: "Listing unpublished" }, 404);
    await expect(
      fetchPropertyDetailBySlug("secret-draft-listing", {
        fetchImpl: notFoundFetch as unknown as typeof fetch,
        configOverride: TEST_CONFIG,
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });

  it("7 & 11. Price Formatting & Independently Verified Financial Calculators", () => {
    expect(formatInrCompact(42_000_000)).toBe("₹4.2 Cr");
    expect(formatInrCompact(8_500_000)).toBe("₹85 Lakh");
    expect(formatInrCompact(45_000)).toBe("₹45,000");
    expect(formatInrCompact(null)).toBe("Price on Request");
    expect(formatInrFull(7_500_000)).toBe("₹75,00,000");

    // Standard verified EMI: ₹50,00,000 @ 8.5% for 20 years -> ₹43,391/month
    const emi = calculateHomeLoanEmi({
      loanPrincipalInr: 5_000_000,
      annualInterestRatePct: 8.5,
      tenureYears: 20,
    });
    expect(emi.monthlyEmiInr).toBe(43391);
    expect(emi.totalMonths).toBe(240);
    expect(emi.totalRepaymentInr).toBeGreaterThan(5_000_000);

    // Affordability: ₹2,00,000/mo income, ₹20,000 existing EMI, 50% FOIR -> ₹80,000 eligible EMI
    const afford = calculateHomeAffordability({
      monthlyIncomeInr: 200_000,
      existingMonthlyEmisInr: 20_000,
      downPaymentInr: 2_000_000,
      annualInterestRatePct: 8.5,
      tenureYears: 20,
    });
    expect(afford.eligibleMonthlyEmiInr).toBe(80_000);
    expect(afford.maxPropertyBudgetInr).toBe(afford.maxLoanAmountInr + 2_000_000);

    // Rental yield: ₹1 Cr property, ₹35,000/mo rent -> 4.2% gross; ₹40,000/yr maint -> 3.8% net
    const yieldRes = calculateRentalYield({
      propertyPriceInr: 10_000_000,
      monthlyRentInr: 35_000,
      annualMaintenanceAndTaxInr: 40_000,
    });
    expect(yieldRes.grossYieldPct).toBe(4.2);
    expect(yieldRes.netYieldPct).toBe(3.8);

    // Invalid inputs throw cleanly
    expect(() =>
      calculateHomeLoanEmi({ loanPrincipalInr: -5, annualInterestRatePct: 8.5, tenureYears: 20 })
    ).toThrow();
  });

  it("8, 9 & 10. Project Lookup, Developer Lookup & Property Comparison (capped at 4)", async () => {
    const projFetch = makeJsonFetch({
      items: [{ id: "pr1", slug: "skyline-heights", name: "Skyline Heights", builderName: "Apex", status: "ACTIVE", bhkConfigs: [3], location: { city: "Pune", state: "Maharashtra", locality: "Baner" } }],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      hasMore: false,
    });
    const projs = await fetchPublicProjects(
      { city: "Pune", reraOnly: true },
      { fetchImpl: projFetch as unknown as typeof fetch, configOverride: TEST_CONFIG }
    );
    expect(projs.items[0]?.name).toBe("Skyline Heights");

    const devFetch = makeJsonFetch({
      items: [{ id: "d1", name: "Apex Estates", slug: "apex-estates", activeProjectCount: 2 }],
      totalCount: 1,
    });
    const devs = await fetchPublicDevelopers(
      { city: "Pune" },
      { fetchImpl: devFetch as unknown as typeof fetch, configOverride: TEST_CONFIG }
    );
    expect(devs.items[0]?.slug).toBe("apex-estates");

    const cmpFetch = makeJsonFetch({ items: [], unavailableIdentifiers: [], maxAllowed: 4 });
    await fetchComparableProperties(["a", "b", "c", "d", "e", "f"], {
      fetchImpl: cmpFetch as unknown as typeof fetch,
      configOverride: TEST_CONFIG,
    });
    expect(String(cmpFetch.mock.calls[0]?.[0])).toContain("ids=a%2Cb%2Cc%2Cd");
  });

  it("12, 17 & 18. API Timeout, Invalid Response, Offline Fallback & NEVER Retry POST", async () => {
    // Non-idempotent POST MUST NOT retry even on 503!
    const postFetch = vi.fn(async () => new Response(JSON.stringify({ message: "Busy" }), { status: 503 }));
    await expect(
      mobileApiRequest("/api/mobile/enquiries", {
        method: "POST",
        body: { name: "Test" },
        fetchImpl: postFetch as unknown as typeof fetch,
        configOverride: TEST_CONFIG,
      })
    ).rejects.toBeInstanceOf(MobileApiError);
    expect(postFetch).toHaveBeenCalledTimes(1);

    // Malformed JSON on 200 throws INVALID_RESPONSE
    const badJsonFetch = vi.fn(async () => new Response("<html>not json</html>", { status: 200 }));
    await expect(
      mobileApiRequest("/api/mobile/bootstrap", {
        fetchImpl: badJsonFetch as unknown as typeof fetch,
        configOverride: TEST_CONFIG,
        maxRetries: 0,
      })
    ).rejects.toMatchObject({ code: "INVALID_RESPONSE" });

    // Network offline throws NETWORK_OFFLINE
    const offlineFetch = vi.fn(async () => {
      throw new TypeError("Network request failed");
    });
    await expect(
      mobileApiRequest("/api/mobile/bootstrap", {
        fetchImpl: offlineFetch as unknown as typeof fetch,
        configOverride: TEST_CONFIG,
        maxRetries: 0,
      })
    ).rejects.toMatchObject({ code: "NETWORK_OFFLINE", retryable: true });

    // Timeout throws TIMEOUT
    const slowFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_res, rej) => {
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("Aborted");
            err.name = "AbortError";
            rej(err);
          });
        })
    );
    await expect(
      mobileApiRequest("/api/mobile/bootstrap", {
        fetchImpl: slowFetch as unknown as typeof fetch,
        configOverride: TEST_CONFIG,
        timeoutMs: 25,
        maxRetries: 0,
      })
    ).rejects.toMatchObject({ code: "TIMEOUT", retryable: true });
  });

  it("13, 14 & 15. Unauthorized Access, Secure Session Storage & Feature Lock Enforcement", async () => {
    const lockFetch = makeJsonFetch(
      { error: "FEATURE_LOCKED", message: "Customer dashboards locked in launch mode." },
      403
    );
    await expect(
      mobileApiRequest("/api/mobile/auth/login", {
        method: "POST",
        body: { email: "a@b.com", password: "secret" },
        fetchImpl: lockFetch as unknown as typeof fetch,
        configOverride: TEST_CONFIG,
      })
    ).rejects.toMatchObject({ code: "FEATURE_LOCKED", status: 403 });

    const bootstrapFetch = makeJsonFetch({
      brandName: "property25",
      publicLaunchMode: true,
      capabilities: {
        guestDiscovery: true,
        buyerDashboard: false,
        ownerDashboard: false,
        pushDeliveryLive: false,
      },
    });
    const boot = await fetchMobileBootstrap({
      fetchImpl: bootstrapFetch as unknown as typeof fetch,
      configOverride: TEST_CONFIG,
    });
    expect(boot.publicLaunchMode).toBe(true);
    expect(boot.capabilities.buyerDashboard).toBe(false);
    expect(boot.capabilities.pushDeliveryLive).toBe(false);
    expect(PUSH_DELIVERY_LIVE).toBe(false);
    expect(getPushReadinessStatus().pushDeliveryLive).toBe(false);

    // Secure session adapter enforces strict token format & revocation wipe
    const store = new Map<string, string>();
    const adapter: SecureKeyValueAdapter = {
      getItemAsync: async (k) => store.get(k) ?? null,
      setItemAsync: async (k, v) => {
        store.set(k, v);
      },
      deleteItemAsync: async (k) => {
        store.delete(k);
      },
    };
    await expect(saveSecureSessionToken("too-short", adapter)).rejects.toThrow();
    const validOpaque = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-1234";
    await saveSecureSessionToken(validOpaque, adapter);
    expect(await readSecureSessionToken(adapter)).toBe(validOpaque);
    await clearSecureSessionToken(adapter);
    expect(await readSecureSessionToken(adapter)).toBeNull();
    const installId = await getOrCreateInstallationId(adapter);
    expect(installId.startsWith("lsf-inst-")).toBe(true);
  });

  it("16. Safe Deep Linking & Universal/App Link Validation (Zero Open Redirect / Zero Lock Bypass)", () => {
    expect(parseAndValidateDeepLink("landspacefinder://property/whitefield-villa")).toEqual({
      kind: "PROPERTY_DETAIL",
      href: "/property/whitefield-villa",
      slug: "whitefield-villa",
    });

    expect(
      parseAndValidateDeepLink("https://landspacefinder.in/projects/skyline-heights", [
        "landspacefinder.in",
      ])
    ).toEqual({
      kind: "PROJECT_DETAIL",
      href: "/project/skyline-heights",
      slug: "skyline-heights",
    });

    // Reject untrusted external host (open redirect)
    expect(
      parseAndValidateDeepLink("https://evil.example.com/property/whitefield-villa", [
        "landspacefinder.in",
      ]).kind
    ).toBe("REJECTED");

    // Reject locked / privileged routes & draft previews
    expect(parseAndValidateDeepLink("landspacefinder://admin/properties").kind).toBe("REJECTED");
    expect(parseAndValidateDeepLink("landspacefinder://dashboard/buyer").kind).toBe("REJECTED");
    expect(
      parseAndValidateDeepLink("landspacefinder://property/draft-1?preview=true").kind
    ).toBe("REJECTED");

    // Reject auth tokens embedded in deep links
    expect(
      parseAndValidateDeepLink("landspacefinder://property/villa-1?token=secret123").kind
    ).toBe("REJECTED");

    // Reject javascript: scheme
    expect(parseAndValidateDeepLink("javascript:alert(1)").kind).toBe("REJECTED");
  });

  it("19 & 20. Production HTTPS Env Guard, Zero Direct MongoDB Imports & Zero Embedded Secrets", () => {
    // Production rejects HTTP & localhost
    expect(
      resolveMobileConfig({
        EXPO_PUBLIC_APP_ENV: "production",
        EXPO_PUBLIC_API_BASE_URL: "http://localhost:3005",
      }).isConfigured
    ).toBe(false);

    expect(
      resolveMobileConfig({
        EXPO_PUBLIC_APP_ENV: "production",
        EXPO_PUBLIC_API_BASE_URL: "https://landspacefinder.in",
      }).isConfigured
    ).toBe(true);

    // Reject secrets in EXPO_PUBLIC_*
    expect(
      assertNoEmbeddedSecrets({ EXPO_PUBLIC_MONGODB_URI: "mongodb+srv://leak" }).safe
    ).toBe(false);
    expect(assertNoEmbeddedSecrets({ EXPO_PUBLIC_API_BASE_URL: "https://landspacefinder.in" }).safe).toBe(
      true
    );

    // Static scan of mobile/src & mobile/app verifying zero mongoose / mongodb / direct DB imports
    const mobileRoot = path.resolve(__dirname, "../..");
    const filesToCheck: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name) && !full.includes("__tests__")) {
          filesToCheck.push(full);
        }
      }
    };
    walk(path.join(mobileRoot, "src"));
    walk(path.join(mobileRoot, "app"));

    expect(filesToCheck.length).toBeGreaterThan(10);
    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/from\s+["'](mongoose|mongodb)["']/);
      expect(content).not.toMatch(/mongodb\+srv:\/\//i);
      expect(content).not.toMatch(/@react-native-async-storage/);
    }
  });
});
