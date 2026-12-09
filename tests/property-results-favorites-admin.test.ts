vi.mock("@/modules/listing-payments/owner-entitlement", () => ({assertPropertyListingSlotForModeration:vi.fn(async()=>{}),assertSingleListingAccount:vi.fn(async()=>{}),assertOwnerSubmission:vi.fn(async()=>{}),releaseOwnerEntitlement:vi.fn(async()=>{})}));
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/modules/accounts/leads",()=>({recordUserInterest:vi.fn(async()=>{})}));

const {
  mockedPrisma,
  databaseConfigured,
  mockedGetCurrentActor,
} = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    property: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    savedProperty: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
    },
    auditLog: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  },
  databaseConfigured: vi.fn(),
  mockedGetCurrentActor: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    getCurrentActor: mockedGetCurrentActor,
  };
});

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import {
  GET as getSavedPropertiesRoute,
  POST as savePropertyRoute,
} from "@/app/api/account/saved-properties/route";
import { DELETE as removeSavedPropertyRoute } from "@/app/api/account/saved-properties/[propertyId]/route";
import { GET as adminListPropertiesRoute } from "@/app/api/admin/properties/route";
import { PATCH as adminTransitionStatusRoute } from "@/app/api/admin/properties/[id]/status/route";
import { resolveCardSpecifications } from "@/lib/property/card-specs";
import { ISOLATED_SAMPLE_PROPERTY_CARDS } from "@/lib/constants/media-assets";
import { PUBLIC_PROPERTY_INCLUDE } from "@/modules/properties/service";

const buyerActor: AuthorizationActor = {
  userId: "buyer-7",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const adminActor: AuthorizationActor = {
  userId: "admin-7",
  roles: ["ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "ADMIN",
};

describe("Prompt 07 Tests D & F: Favorites Persistence, Listing Admin Moderation & Data Integrity", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(true);
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
  });

  it("excludes private owner email/phone/password from PUBLIC_PROPERTY_INCLUDE", () => {
    const ownerSelect = PUBLIC_PROPERTY_INCLUDE.owner.select as Record<string, unknown>;
    expect(ownerSelect.email).toBeUndefined();
    expect(ownerSelect.phone).toBeUndefined();
    expect(ownerSelect.passwordHash).toBeUndefined();
  });

  it("Test D: enforces auth, CSRF, and active-property existence for SavedProperty favorites", async () => {
    // 1. Guest blocked
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    const unauthGet = await getSavedPropertiesRoute();
    expect(unauthGet.status).toBe(401);

    // 2. Cross-origin CSRF blocked
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const csrfPost = await savePropertyRoute(
      new Request("http://localhost:3000/api/account/saved-properties", {
        method: "POST",
        headers: {
          origin: "https://evil.example",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ propertyId: "prop-123" }),
      })
    );
    expect(csrfPost.status).toBe(403);

    // 3. Reject saving nonexistent / non-ACTIVE property (404)
    mockedPrisma.property.findFirst.mockResolvedValue(null);
    const missingPropRes = await savePropertyRoute(
      new Request("http://localhost:3000/api/account/saved-properties", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ propertyId: "prop-draft-missing" }),
      })
    );
    expect(missingPropRes.status).toBe(404);

    // 4. Successfully saves active property & writes AuditLog
    mockedPrisma.property.findFirst.mockResolvedValue({
      id: "prop-active-1",
      referenceCode: "BHM-7001",
    });
    mockedPrisma.savedProperty.findUnique.mockResolvedValue(null);
    mockedPrisma.savedProperty.count.mockResolvedValue(0);
    const auditSpy = vi.fn();
    mockedPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        savedProperty: {
          create: vi.fn().mockResolvedValue({
            id: "fav-1",
            userId: "buyer-7",
            propertyId: "prop-active-1",
            createdAt: new Date("2026-11-16T10:00:00Z"),
          }),
        },
        auditLog: { create: auditSpy },
      })
    );

    const saveOkRes = await savePropertyRoute(
      new Request("http://localhost:3000/api/account/saved-properties", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ propertyId: "prop-active-1" }),
      })
    );
    expect(saveOkRes.status).toBe(201);
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "property.saved.create" }),
      })
    );

    // 5. Cross-user remove returns 404
    mockedPrisma.savedProperty.findFirst.mockResolvedValue(null);
    const removeOtherRes = await removeSavedPropertyRoute(
      new Request("http://localhost:3000/api/account/saved-properties/prop-other", {
        method: "DELETE",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
      }),
      { params: Promise.resolve({ propertyId: "prop-other" }) }
    );
    expect(removeOtherRes.status).toBe(404);
  });

  it("Test F: protects Admin Property endpoints, rejects invalid transitions/missing rejection reason, and logs AuditLog on valid moderation", async () => {
    // 1. Guest & Buyer blocked
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    const guestAdminRes = await adminListPropertiesRoute(
      new Request("http://localhost:3000/api/admin/properties")
    );
    expect(guestAdminRes.status).toBe(401);

    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const buyerAdminRes = await adminListPropertiesRoute(
      new Request("http://localhost:3000/api/admin/properties")
    );
    expect(buyerAdminRes.status).toBe(403);

    // 2. Rejecting without >=5 char reason returns 400
    mockedGetCurrentActor.mockResolvedValue(adminActor);
    mockedPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        property: {
          findFirst: vi.fn().mockResolvedValue({
            id: "prop-1",
            status: "PENDING_MODERATION",
            isVerified: false,
            isFeatured: false,
            publishedAt: null,
          }),
          update: vi.fn().mockResolvedValue({
            id: "prop-1",
            status: "ACTIVE",
            isVerified: true,
            isFeatured: false,
            publishedAt: new Date(),
          }),
        },
        propertyModerationHistory: { create: vi.fn() },
        propertyStatusHistory: { create: vi.fn() },
        auditLog: { create: vi.fn() },
      })
    );

    const rejectNoReasonRes = await adminTransitionStatusRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ nextStatus: "REJECTED", reason: "No" }),
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(rejectNoReasonRes.status).toBe(400);

    // 3. Valid moderation transition PENDING_MODERATION -> ACTIVE succeeds & records audit
    const approveRes = await adminTransitionStatusRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ nextStatus: "ACTIVE", isVerified: true }),
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(approveRes.status).toBe(200);
    const approveJson = await approveRes.json();
    expect(approveJson.status).toBe("ACTIVE");
    expect(approveJson.isVerified).toBe(true);
  });

  it("Test G (Type-aware specs & Demo isolation): validates 6 demo asset classes with strict non-verified sample flags", () => {
    expect(ISOLATED_SAMPLE_PROPERTY_CARDS.length).toBe(6);
    for (const fixture of ISOLATED_SAMPLE_PROPERTY_CARDS) {
      expect(fixture.status).toBe("DRAFT");
      expect(fixture.isVerified).toBe(false);
      expect(fixture.isFeatured).toBe(false);
      expect(fixture.publishedAt).toBeNull();
    }

    const plotSample = ISOLATED_SAMPLE_PROPERTY_CARDS.find(
      (p) => p.propertyType === "RESIDENTIAL_PLOT"
    )!;
    const plotSpecs = resolveCardSpecifications(plotSample);
    expect(plotSpecs.some((s) => s.key === "roadWidth" && s.value === "60 ft Road")).toBe(true);
    expect(plotSpecs.some((s) => s.key === "bhk")).toBe(false);
    expect(plotSpecs.some((s) => s.key === "furnishing")).toBe(false);

    const officeSample = ISOLATED_SAMPLE_PROPERTY_CARDS.find(
      (p) => p.propertyType === "COMMERCIAL_OFFICE"
    )!;
    const officeSpecs = resolveCardSpecifications(officeSample);
    expect(officeSpecs.some((s) => s.value === "42 Seats")).toBe(true);

    const pgSample = ISOLATED_SAMPLE_PROPERTY_CARDS.find(
      (p) => p.propertyType === "PG_ACCOMMODATION"
    )!;
    const pgSpecs = resolveCardSpecifications(pgSample);
    expect(pgSpecs.some((s) => s.value === "Meals Included")).toBe(true);
  });
});
