vi.mock("@/modules/listing-payments/owner-entitlement", () => ({assertPropertyListingSlotForModeration:vi.fn(async()=>{}),assertSingleListingAccount:vi.fn(async()=>{}),assertOwnerSubmission:vi.fn(async()=>{}),releaseOwnerEntitlement:vi.fn(async()=>{})}));
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as SessionModule from "@/lib/auth/session";
import type * as RateLimitModule from "@/modules/auth/rate-limit";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import { FEATURE_REGISTRY } from "@/modules/features/registry";

const { mockGetCurrentActor, mockPrisma } = vi.hoisted(() => ({
  mockGetCurrentActor: vi.fn<() => Promise<AuthorizationActor>>(),
  mockPrisma: {
    user: { findFirst: vi.fn(), update: vi.fn() },
    authenticationSession: { count: vi.fn(), updateMany: vi.fn() },
    authToken: { updateMany: vi.fn() },
    savedProperty: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() },
    savedSearch: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() },
    enquiry: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() },
    siteVisit: { findUnique: vi.fn() },
    property: { count: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() },
    contactConsentRecord: { count: vi.fn() },
    crmPlatformSettings: { findUnique: vi.fn() },
    propertyPostingSettings: { findUnique: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof SessionModule>("@/lib/auth/session");
  return {
    ...actual,
    getCurrentActor: mockGetCurrentActor,
  };
});

vi.mock("@/lib/db/client", () => ({
  isDatabaseConfigured: () => true,
  prisma: mockPrisma,
}));

vi.mock("@/modules/auth/rate-limit", async () => {
  const actual = await vi.importActual<typeof RateLimitModule>("@/modules/auth/rate-limit");
  return {
    ...actual,
    consumeRateLimit: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock("@/lib/auth/cookie", () => ({
  clearAuthCookie: vi.fn().mockResolvedValue(undefined),
  readAuthCookie: vi.fn().mockResolvedValue(null),
}));

import { GET as privacyGet } from "@/app/api/account/privacy/route";
import { POST as deactivatePost } from "@/app/api/account/deactivate/route";
import { GET as savedPropsGet } from "@/app/api/account/saved-properties/route";
import { DELETE as savedPropDelete } from "@/app/api/account/saved-properties/[propertyId]/route";
import { GET as savedSearchesGet } from "@/app/api/account/saved-searches/route";
import {
  PATCH as savedSearchPatch,
  DELETE as savedSearchDelete,
} from "@/app/api/account/saved-searches/[id]/route";
import { GET as buyerEnquiriesGet } from "@/app/api/buyer/enquiries/route";
import { PATCH as buyerVisitCancelPatch } from "@/app/api/buyer/site-visits/[visitId]/route";
import { GET as ownerEnquiriesGet } from "@/app/api/owner/enquiries/route";
import {
  GET as ownerEnquiryDetailGet,
  PATCH as ownerEnquiryActionPatch,
} from "@/app/api/owner/enquiries/[id]/route";
import { GET as ownerPropertyDetailGet } from "@/app/api/owner/properties/[id]/route";
import { GET as ownerPropertyAnalyticsGet } from "@/app/api/owner/properties/[id]/analytics/route";
import { GET as accountPropertyDraftGet } from "@/app/api/account/properties/[id]/route";

const GUEST: AuthorizationActor = {
  userId: null,
  roles: ["GUEST"],
  organizations: [],
  isAuthenticated: false,
  activeRole: null,
};

const BUYER_A: AuthorizationActor = {
  userId: "user_buyer_a",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const BUYER_B: AuthorizationActor = {
  userId: "user_buyer_b",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const TENANT_A: AuthorizationActor = {
  userId: "user_tenant_a",
  roles: ["BUYER", "TENANT"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "TENANT",
};

const OWNER_A: AuthorizationActor = {
  userId: "user_owner_a",
  roles: ["BUYER", "OWNER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "OWNER",
};

const OWNER_B: AuthorizationActor = {
  userId: "user_owner_b",
  roles: ["BUYER", "OWNER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "OWNER",
};

describe("BE-07 Phases 42, 43, 48 & 54 — Cross-Account IDOR/BOLA, RBAC, CSRF & Feature Lock API Suite", () => {
  const origTestLaunch = process.env.TEST_PUBLIC_LAUNCH_MODE;

  beforeEach(() => {
    delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => unknown) =>
      fn(mockPrisma)
    );
  });

  afterEach(() => {
    if (origTestLaunch === undefined) delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    else process.env.TEST_PUBLIC_LAUNCH_MODE = origTestLaunch;
  });

  it("rejects anonymous requests with 401 across all Account, Buyer, Tenant & Owner endpoints", async () => {
    mockGetCurrentActor.mockResolvedValue(GUEST);

    expect((await privacyGet()).status).toBe(401);
    expect((await savedPropsGet()).status).toBe(401);
    expect((await savedSearchesGet()).status).toBe(401);
    expect((await buyerEnquiriesGet()).status).toBe(401);
    expect(
      (await ownerEnquiriesGet(new Request("http://localhost:3005/api/owner/enquiries"))).status
    ).toBe(401);
    expect(
      (
        await ownerPropertyDetailGet(
          new Request("http://localhost:3005/api/owner/properties/prop_1"),
          { params: Promise.resolve({ id: "prop_1" }) }
        )
      ).status
    ).toBe(401);
    expect(
      (
        await ownerPropertyAnalyticsGet(
          new Request("http://localhost:3005/api/owner/properties/prop_1/analytics"),
          { params: Promise.resolve({ id: "prop_1" }) }
        )
      ).status
    ).toBe(401);
  });

  it("blocks cross-origin CSRF mutations with 403 across saved searches, saved properties, deactivation & owner enquiries", async () => {
    const evilHeaders = {
      "content-type": "application/json",
      origin: "https://evil-attacker.example",
    };

    expect(
      (
        await deactivatePost(
          new Request("http://localhost:3005/api/account/deactivate", {
            method: "POST",
            headers: evilHeaders,
            body: JSON.stringify({
              currentPassword: "StrongPassword@2026",
              confirmDeactivation: true,
            }),
          })
        )
      ).status
    ).toBe(403);

    expect(
      (
        await savedSearchPatch(
          new Request("http://localhost:3005/api/account/saved-searches/ss_1", {
            method: "PATCH",
            headers: evilHeaders,
            body: JSON.stringify({ name: "CSRF Rename" }),
          }),
          { params: Promise.resolve({ id: "ss_1" }) }
        )
      ).status
    ).toBe(403);

    expect(
      (
        await savedPropDelete(
          new Request("http://localhost:3005/api/account/saved-properties/prop_1", {
            method: "DELETE",
            headers: { origin: "https://evil-attacker.example" },
          }),
          { params: Promise.resolve({ propertyId: "prop_1" }) }
        )
      ).status
    ).toBe(403);
  });

  it("denies Buyer B from mutating Buyer A's saved property, saved search, or site visit (IDOR protection)", async () => {
    mockGetCurrentActor.mockResolvedValue(BUYER_B);

    // Saved property owned by Buyer A -> not found for Buyer B
    mockPrisma.savedProperty.findFirst.mockResolvedValueOnce(null);
    const delPropRes = await savedPropDelete(
      new Request("http://localhost:3005/api/account/saved-properties/prop_buyer_a", {
        method: "DELETE",
        headers: { origin: "http://localhost:3005" },
      }),
      { params: Promise.resolve({ propertyId: "prop_buyer_a" }) }
    );
    expect(delPropRes.status).toBe(404);

    // Saved search owned by Buyer A -> not found for Buyer B on PATCH & DELETE
    mockPrisma.savedSearch.findFirst.mockResolvedValueOnce(null);
    const patchSearchRes = await savedSearchPatch(
      new Request("http://localhost:3005/api/account/saved-searches/ss_buyer_a", {
        method: "PATCH",
        headers: { "content-type": "application/json", origin: "http://localhost:3005" },
        body: JSON.stringify({ name: "Hijacked" }),
      }),
      { params: Promise.resolve({ id: "ss_buyer_a" }) }
    );
    expect(patchSearchRes.status).toBe(404);

    mockPrisma.savedSearch.findFirst.mockResolvedValueOnce(null);
    const delSearchRes = await savedSearchDelete(
      new Request("http://localhost:3005/api/account/saved-searches/ss_buyer_a", {
        method: "DELETE",
        headers: { origin: "http://localhost:3005" },
      }),
      { params: Promise.resolve({ id: "ss_buyer_a" }) }
    );
    expect(delSearchRes.status).toBe(404);

    // Site visit belonging to Buyer A -> 403 FORBIDDEN for Buyer B
    mockPrisma.siteVisit.findUnique.mockResolvedValueOnce({
      id: "visit_buyer_a",
      visitorId: BUYER_A.userId,
      status: "REQUESTED",
      enquiry: { id: "enq_a", senderId: BUYER_A.userId, recipientUserId: OWNER_A.userId },
      property: { id: "prop_1", title: "Home", referenceCode: "LSF-1", ownerId: OWNER_A.userId, listedById: OWNER_A.userId, organizationId: null },
    });
    const cancelRes = await buyerVisitCancelPatch(
      new Request("http://localhost:3005/api/buyer/site-visits/visit_buyer_a", {
        method: "PATCH",
        headers: { "content-type": "application/json", origin: "http://localhost:3005" },
        body: JSON.stringify({ reason: "Attempting cross-account cancel" }),
      }),
      { params: Promise.resolve({ visitId: "visit_buyer_a" }) }
    );
    expect(cancelRes.status).toBe(403);
  });

  it("denies plain Buyer/Tenant access to Owner APIs and denies Owner B from Owner A's private draft/enquiry/analytics", async () => {
    // Plain Tenant cannot access Owner enquiries, property cockpit, or analytics -> 403
    mockGetCurrentActor.mockResolvedValue(TENANT_A);
    expect(
      (await ownerEnquiriesGet(new Request("http://localhost:3005/api/owner/enquiries"))).status
    ).toBe(403);
    expect(
      (
        await ownerPropertyDetailGet(
          new Request("http://localhost:3005/api/owner/properties/prop_owner_a"),
          { params: Promise.resolve({ id: "prop_owner_a" }) }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await ownerPropertyAnalyticsGet(
          new Request("http://localhost:3005/api/owner/properties/prop_owner_a/analytics"),
          { params: Promise.resolve({ id: "prop_owner_a" }) }
        )
      ).status
    ).toBe(403);

    // Owner B cannot inspect Owner A's private draft, enquiry, or analytics
    mockGetCurrentActor.mockResolvedValue(OWNER_B);

    mockPrisma.property.findUnique.mockResolvedValueOnce({
      id: "prop_owner_a",
      ownerId: OWNER_A.userId,
      listedById: OWNER_A.userId,
      organizationId: null,
      deletedAt: null,
      media: [],
      amenities: [],
    });
    const draftRes = await accountPropertyDraftGet(
      new Request("http://localhost:3005/api/account/properties/prop_owner_a"),
      { params: Promise.resolve({ id: "prop_owner_a" }) }
    );
    expect(draftRes.status).toBe(403);

    mockPrisma.enquiry.findFirst.mockResolvedValueOnce(null);
    const enqGetRes = await ownerEnquiryDetailGet(
      new Request("http://localhost:3005/api/owner/enquiries/enq_owner_a"),
      { params: Promise.resolve({ id: "enq_owner_a" }) }
    );
    expect(enqGetRes.status).toBe(404);

    mockPrisma.crmPlatformSettings.findUnique.mockResolvedValueOnce(null);
    mockPrisma.enquiry.findFirst.mockResolvedValueOnce(null);
    const enqPatchRes = await ownerEnquiryActionPatch(
      new Request("http://localhost:3005/api/owner/enquiries/enq_owner_a", {
        method: "PATCH",
        headers: { "content-type": "application/json", origin: "http://localhost:3005" },
        body: JSON.stringify({ action: "UPDATE_STATUS", status: "CONTACTED" }),
      }),
      { params: Promise.resolve({ id: "enq_owner_a" }) }
    );
    expect(enqPatchRes.status).toBe(403);
  });

  it("blocks Buyer, Tenant, and Owner APIs with 403 when PUBLIC_LAUNCH_MODE is active", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";

    mockGetCurrentActor.mockResolvedValue(BUYER_A);
    expect((await privacyGet()).status).toBe(403);
    expect((await savedSearchesGet()).status).toBe(403);
    expect((await buyerEnquiriesGet()).status).toBe(403);

    mockGetCurrentActor.mockResolvedValue(OWNER_A);
    expect(
      (await ownerEnquiriesGet(new Request("http://localhost:3005/api/owner/enquiries"))).status
    ).toBe(403);
    expect(
      (
        await ownerPropertyAnalyticsGet(
          new Request("http://localhost:3005/api/owner/properties/prop_1/analytics"),
          { params: Promise.resolve({ id: "prop_1" }) }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await accountPropertyDraftGet(
          new Request("http://localhost:3005/api/account/properties/prop_1"),
          { params: Promise.resolve({ id: "prop_1" }) }
        )
      ).status
    ).toBe(403);
  });

  it("MANDATORY FEATURE LOCK PRESERVATION — asserts zero changes to the 27-feature registry", () => {
    expect(FEATURE_REGISTRY).toHaveLength(27);
    const activeDefaults = FEATURE_REGISTRY.filter(
      (f) => f.defaultLaunchState === "ACTIVE"
    )
      .map((f) => f.featureKey)
      .sort();
    expect(activeDefaults).toEqual([
      "admin_dashboard_auth",
      "admin_feature_management",
      "admin_media_library",
      "admin_property_management",
      "admin_website_cms",
      "public_website_core",
    ]);
    for (const lockedKey of [
      "buyer_dashboard",
      "tenant_dashboard",
      "owner_dashboard",
      "broker_agency_dashboard",
      "builder_dashboard",
      "public_account_registration",
      "admin_enquiries_and_listing_requests",
      "advanced_crm_modules",
      "subscriptions_management",
      "payments_and_checkout",
      "advanced_analytics",
      "ai_property_matching",
      "ai_chatbot",
      "whatsapp_automation",
      "ai_voice_calling",
    ]) {
      const def = FEATURE_REGISTRY.find((f) => f.featureKey === lockedKey);
      expect(def?.defaultLaunchState, `${lockedKey} must stay non-ACTIVE by default`).not.toBe(
        "ACTIVE"
      );
    }
  });
});
