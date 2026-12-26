import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { isAuthorizedCronRequest } from "@/lib/auth/cron";
import { FEATURE_REGISTRY } from "@/modules/features/registry";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { DEFAULT_POST_PROPERTY_CMS_CONFIG } from "@/validations/property-posting";

const mockRevalidatePath = vi.fn();
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

const mockProcessOutbox = vi.fn().mockResolvedValue({
  processed: 2,
  sent: 1,
  devCaptured: 1,
  notConfigured: 0,
  failed: 0,
});
const mockDispatchFollowUps = vi.fn().mockResolvedValue({
  checked: 1,
  dispatched: 1,
});
const mockProcessScheduledReminders = vi.fn().mockResolvedValue({
  checked: 1,
  dispatched: 1,
  skippedObsolete: 0,
});
const mockEvaluateSavedSearchAlerts = vi.fn().mockResolvedValue({
  evaluatedSearches: 1,
  alertsSent: 0,
  newMatchesRecorded: 0,
});

vi.mock("@/modules/crm/notifications-outbox", () => ({
  processNotificationOutboxBatch: (...args: unknown[]) => mockProcessOutbox(...args),
  dispatchDueFollowUpReminders: (...args: unknown[]) => mockDispatchFollowUps(...args),
}));

vi.mock("@/modules/notifications/scheduler", () => ({
  processDueScheduledReminders: (...args: unknown[]) =>
    mockProcessScheduledReminders(...args),
  evaluateSavedSearchAlerts: (...args: unknown[]) =>
    mockEvaluateSavedSearchAlerts(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/properties/new",
}));

const originalCronSecret = process.env.CRON_SECRET;
const originalCrmCronSecret = process.env.CRM_CRON_SECRET;

beforeEach(() => {
  mockRevalidatePath.mockReset();
  mockProcessOutbox.mockClear();
  mockDispatchFollowUps.mockClear();
  mockProcessScheduledReminders.mockClear();
  mockEvaluateSavedSearchAlerts.mockClear();
  process.env.CRON_SECRET = "super-secret-vercel-cron-token-2026";
  process.env.CRM_CRON_SECRET = "legacy-crm-cron-token-2026";
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
  process.env.CRON_SECRET = originalCronSecret;
  process.env.CRM_CRON_SECRET = originalCrmCronSecret;
});

describe("P0: Mandatory Feature Lock Preservation Verification", () => {
  it("preserves EVERY Future & Locked feature strictly locked and leaves ONLY the 6 core active keys ACTIVE", () => {
    const expectedCoreActive = [
      "public_website_core",
      "admin_dashboard_auth",
      "admin_feature_management",
      "admin_property_management",
      "admin_media_library",
      "admin_website_cms",
    ].sort();

    const actualActive = FEATURE_REGISTRY.filter(
      (f) => f.defaultLaunchState === "ACTIVE"
    )
      .map((f) => f.featureKey)
      .sort();

    expect(actualActive).toEqual(expectedCoreActive);

    const mustRemainLocked = [
      "admin_enquiries_and_listing_requests",
      "admin_categories_and_fields",
      "admin_locations",
      "admin_blog_guides_and_faqs",
      "admin_branding_and_seo",
      "admin_contact_and_essential_settings",
      "buyer_dashboard",
      "tenant_dashboard",
      "owner_dashboard",
      "broker_agency_dashboard",
      "builder_dashboard",
      "advanced_crm_modules",
      "public_account_registration",
      "subscriptions_management",
      "payments_and_checkout",
      "advertisement_management",
      "advanced_analytics",
      "ai_property_matching",
      "ai_chatbot",
      "whatsapp_automation",
      "ai_voice_calling",
    ];

    for (const key of mustRemainLocked) {
      const def = FEATURE_REGISTRY.find((f) => f.featureKey === key);
      expect(def, `Missing registry entry for ${key}`).toBeDefined();
      expect(
        def?.defaultLaunchState,
        `Feature ${key} MUST NOT be ACTIVE by default`
      ).not.toBe("ACTIVE");
    }
  });
});

describe("P0: Vercel Cron Endpoints (/api/notifications/process & /api/crm/jobs/reminders)", () => {
  it("validates Vercel Bearer CRON_SECRET and legacy x-crm-cron-secret cleanly", () => {
    expect(
      isAuthorizedCronRequest(
        new Request("http://localhost:3005/api/notifications/process", {
          headers: { Authorization: "Bearer super-secret-vercel-cron-token-2026" },
        })
      )
    ).toBe(true);

    expect(
      isAuthorizedCronRequest(
        new Request("http://localhost:3005/api/crm/jobs/reminders", {
          headers: { "x-crm-cron-secret": "legacy-crm-cron-token-2026" },
        })
      )
    ).toBe(true);

    expect(
      isAuthorizedCronRequest(
        new Request("http://localhost:3005/api/notifications/process", {
          headers: { Authorization: "Bearer wrong-token" },
        })
      )
    ).toBe(false);

    expect(
      isAuthorizedCronRequest(
        new Request("http://localhost:3005/api/notifications/process")
      )
    ).toBe(false);
  });

  it("executes GET /api/notifications/process with valid Bearer CRON_SECRET and rejects unauthorized", async () => {
    const { GET } = await import("@/app/api/notifications/process/route");

    const unauth = await GET(
      new Request("http://localhost:3005/api/notifications/process")
    );
    expect(unauth.status).toBe(401);
    expect(mockProcessOutbox).not.toHaveBeenCalled();

    const authorized = await GET(
      new Request("http://localhost:3005/api/notifications/process", {
        headers: { Authorization: "Bearer super-secret-vercel-cron-token-2026" },
      })
    );
    expect(authorized.status).toBe(200);
    const json = await authorized.json();
    expect(json.ok).toBe(true);
    expect(mockProcessOutbox).toHaveBeenCalledTimes(1);
    expect(mockProcessScheduledReminders).toHaveBeenCalledTimes(1);
    expect(mockEvaluateSavedSearchAlerts).toHaveBeenCalledTimes(1);
  });

  it("executes GET /api/crm/jobs/reminders with valid Bearer CRON_SECRET and rejects unauthorized", async () => {
    const { GET } = await import("@/app/api/crm/jobs/reminders/route");

    const unauth = await GET(
      new Request("http://localhost:3005/api/crm/jobs/reminders")
    );
    expect(unauth.status).toBe(401);

    const authorized = await GET(
      new Request("http://localhost:3005/api/crm/jobs/reminders", {
        headers: { Authorization: "Bearer super-secret-vercel-cron-token-2026" },
      })
    );
    expect(authorized.status).toBe(200);
    const json = await authorized.json();
    expect(json.ok).toBe(true);
    expect(mockDispatchFollowUps).toHaveBeenCalledTimes(1);
    expect(mockProcessScheduledReminders).toHaveBeenCalledTimes(1);
    expect(mockProcessOutbox).toHaveBeenCalledTimes(1);
  });
});

describe("P0: Property Cache Revalidation & Immediate Draft Preview UX", () => {
  it("revalidates homepage, properties, search, cities, projects, compare, sitemap, and admin preview paths", async () => {
    const { revalidatePropertySurfaces } = await import(
      "@/lib/cache/property-revalidation"
    );

    revalidatePropertySurfaces({
      propertyId: "prop-123",
      slug: "whitefield-villa-bengaluru",
    });

    const calledPaths = mockRevalidatePath.mock.calls.map((c) => c[0]);
    expect(calledPaths).toContain("/");
    expect(calledPaths).toContain("/properties");
    expect(calledPaths).toContain("/search");
    expect(calledPaths).toContain("/cities");
    expect(calledPaths).toContain("/projects");
    expect(calledPaths).toContain("/compare");
    expect(calledPaths).toContain("/sitemap.xml");
    expect(calledPaths).toContain("/property/whitefield-villa-bengaluru");
    expect(calledPaths).toContain("/admin/properties");
    expect(calledPaths).toContain("/admin/properties/prop-123/preview");
  });

  it("shows Private Preview banner immediately after clicking Save Draft on a brand-new Admin property", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("/api/locations/states")) {
        return new Response(JSON.stringify({ items: [] }), { status: 200 });
      }
      if (url.startsWith("/api/locations/localities")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "loc-wf",
                name: "Whitefield",
                slug: "whitefield-bengaluru",
                cityId: "city-blr",
                pincode: "560066",
                subLocalities: [],
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.startsWith("/api/taxonomy/fields")) {
        return new Response(JSON.stringify({ fields: [] }), { status: 200 });
      }
      if (url === "/api/account/properties" && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            id: "new-draft-42",
            slug: "draft-villa-whitefield",
            referenceCode: "LSF-DRF-42",
            version: 1,
            status: "DRAFT",
          }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    });

    render(
      <PropertyPostingWizard
        categories={[
          {
            id: "cat-res",
            code: "RESIDENTIAL",
            name: "Residential",
            slug: "residential",
            description: "Homes",
            icon: "Home",
            imageUrl: null,
            legacyCategory: "RESIDENTIAL",
            supportsNewProjects: true,
            displayOrder: 1,
            propertyTypeCount: 1,
            allowedPurposes: [
              {
                id: "p-buy",
                code: "BUY",
                name: "Buy",
                slug: "buy",
                description: null,
                displayOrder: 1,
              },
            ],
            propertyTypes: [
              {
                id: "type-apt",
                categoryId: "cat-res",
                categoryCode: "RESIDENTIAL",
                categorySlug: "residential",
                categoryName: "Residential",
                code: "APARTMENT",
                name: "Apartment",
                slug: "apartment",
                description: "Flat",
                icon: "Building2",
                imageUrl: null,
                legacyPropertyType: "APARTMENT",
                supportsNewProjects: true,
                schemaVersion: 2,
                displayOrder: 1,
                contextCategoryCodes: ["RESIDENTIAL"],
                allowedPurposes: [
                  {
                    id: "p-buy",
                    code: "BUY",
                    name: "Buy",
                    slug: "buy",
                    description: null,
                    displayOrder: 1,
                  },
                ],
              },
            ],
          },
        ]}
        cities={[
          {
            id: "city-blr",
            kind: "CITY",
            name: "Bengaluru",
            slug: "bengaluru",
            stateId: "st-ka",
            stateName: "Karnataka",
            stateCode: "KA",
            districtId: "dist-blr",
            districtName: "Bengaluru Urban",
            countryCode: "IN",
            administrativeDistrict: "Bengaluru Urban",
            description: null,
            isPopular: true,
            aliases: [],
            matchedAlias: null,
          },
        ]}
        amenities={[]}
        limits={{
          maxImages: 15,
          maxFloorPlans: 4,
          maxVideos: 2,
          maxBrochures: 2,
          maxImageSizeMb: 8,
          maxVideoSizeMb: 50,
          maxDocumentSizeMb: 10,
          requireCoverImage: false,
          reReviewOnCriticalEdit: false,
          allowedPurposes: ["BUY"],
        }}
        storageStatus={{
          available: true,
          provider: "LOCAL_DEV",
          modeLabel: "Local Dev Storage",
          reason: null,
        }}
        cmsConfig={DEFAULT_POST_PROPERTY_CMS_CONFIG}
        userContext={{
          fullName: "Super Admin",
          activeRole: "SUPER_ADMIN",
          roles: ["BUYER", "ADMIN", "SUPER_ADMIN"],
          organizations: [],
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", {name:"Next Step"}));
    fireEvent.click(screen.getByRole("button", {name:"Residential"}));
    fireEvent.click(screen.getByRole("button", {name:"Apartment"}));
    fireEvent.click(screen.getByRole("button", {name:"Next Step"}));
    // No city is chosen for the user; they pick it, then the locality choices load.
    Element.prototype.scrollIntoView ??= () => {};
    fireEvent.keyDown(screen.getByRole("combobox", { name: /City \/ Town/ }), { key: "ArrowDown" });
    fireEvent.click((await screen.findAllByRole("option"))[0]!);
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("/api/locations/localities"),
        expect.any(Object)
      );
    });
    fireEvent.change(await screen.findByLabelText(/Locality \/ Area \/ Neighbourhood Name/i), {target:{value:"Test locality"}});
    // Click Save Draft on brand-new property
    const saveDraftButtons = screen.getAllByRole("button", { name: /Save Draft/i });
    fireEvent.click(saveDraftButtons[0]!);

    const previewBanner = await screen.findByTestId("wizard-saved-draft-banner");
    expect(previewBanner.textContent).toContain("LSF-DRF-42");

    const previewLink = screen.getByRole("link", { name: /Private Preview/i });
    expect(previewLink.getAttribute("href")).toBe("/admin/properties/new-draft-42/preview");
  });
});
