vi.mock("@/modules/listing-payments/owner-entitlement", () => ({assertPropertyListingSlotForModeration:vi.fn(async()=>{}),assertSingleListingAccount:vi.fn(async()=>{}),assertOwnerSubmission:vi.fn(async()=>{}),releaseOwnerEntitlement:vi.fn(async()=>{})}));
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedPrisma, databaseConfigured, mockedGetCurrentActor } = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    user: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    userProfile: { upsert: vi.fn() },
    ownerProfile: { findFirst: vi.fn(), upsert: vi.fn() },
    userNotificationPreference: { upsert: vi.fn() },
    propertyPostingSettings: { findUnique: vi.fn() },
    propertyAmenity: { findMany: vi.fn() },
    propertyTypeDefinition: { findUnique: vi.fn(), findFirst: vi.fn() },
    propertyTypeCategoryContext: { findFirst: vi.fn() },
    city: { findUnique: vi.fn() },
    locality: { findUnique: vi.fn() },
    subLocality: { findUnique: vi.fn() },
    location: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    property: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    propertyAnalyticsDaily: { findMany: vi.fn(), upsert: vi.fn() },
    propertyViewDeduplication: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
    propertyModerationHistory: { create: vi.fn() },
    propertyStatusHistory: { create: vi.fn() },
    enquiry: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn() },
    notification: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    cmsPage: { findFirst: vi.fn() },
    auditLog: { create: vi.fn() },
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

vi.mock("@/modules/taxonomy/service", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    getPropertyFieldSchema: vi.fn().mockResolvedValue({ schemaVersion: 1, fields: [] }),
  };
});

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { GET as ownerOverviewGet } from "@/app/api/owner/overview/route";
import { GET as ownerPropertyDetailGet } from "@/app/api/owner/properties/[id]/route";
import { GET as ownerPropertyAnalyticsGet } from "@/app/api/owner/properties/[id]/analytics/route";
import { GET as ownerEnquiriesGet } from "@/app/api/owner/enquiries/route";
import { GET as ownerNotificationsGet, PATCH as ownerNotificationsPatch } from "@/app/api/owner/notifications/route";
import { PUT as ownerProfilePut } from "@/app/api/owner/profile/route";
import { GET as adminOwnersGet } from "@/app/api/admin/users/owners/route";
import { PATCH as adminOwnerStatusPatch } from "@/app/api/admin/users/owners/[id]/status/route";
import { PATCH as adminRevisionPatch } from "@/app/api/admin/properties/[id]/revision/route";
import {
  computePrivacySafeVisitorHash,
  isLikelyBotUserAgent,
  recordQualifiedPropertyView,
} from "@/modules/properties/analytics-service";
import {
  getOwnerDashboardOverview,
  getPublicOwnerAdvertiserProfile,
} from "@/modules/owner/service";
import { saveOrSubmitPropertyListing } from "@/modules/properties/posting-service";
import { decideAdminPropertyRevision } from "@/modules/properties/admin-detail-service";
import { cmsSectionSchema } from "@/validations/cms";
import { DEFAULT_OWNER_DASHBOARD_CMS_CONFIG } from "@/validations/owner-dashboard";

const OWNER_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "owner-1",
  roles: ["OWNER"],
  activeRole: "OWNER",
  organizations: [],
};

const OTHER_OWNER_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "owner-2",
  roles: ["OWNER"],
  activeRole: "OWNER",
  organizations: [],
};

const ADMIN_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "admin-1",
  roles: ["ADMIN"],
  activeRole: "ADMIN",
  organizations: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  databaseConfigured.mockReturnValue(true);
  mockedGetCurrentActor.mockResolvedValue(OWNER_ACTOR);
  mockedPrisma.$transaction.mockImplementation(async (callback: (tx: typeof mockedPrisma) => unknown) =>
    callback(mockedPrisma)
  );
  mockedPrisma.cmsPage.findFirst.mockResolvedValue(null);
});

describe("Owner Dashboard, Analytics, Revisions & Admin Backend", () => {
  it("validates OWNER_DASHBOARD_CONFIG schema and rejects unauthenticated requests", async () => {
    const valid = cmsSectionSchema.safeParse({
      key: "owner-dashboard-config",
      type: "OWNER_DASHBOARD_CONFIG",
      heading: "Owner Portal",
      sortOrder: 0,
      isEnabled: true,
      assetId: null,
      payload: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
    });
    expect(valid.success).toBe(true);

    mockedGetCurrentActor.mockResolvedValueOnce(GUEST_ACTOR);
    const overviewRes = await ownerOverviewGet();
    expect(overviewRes.status).toBe(401);

    mockedGetCurrentActor.mockResolvedValueOnce(GUEST_ACTOR);
    const enquiriesRes = await ownerEnquiriesGet(
      new Request("http://localhost:3000/api/owner/enquiries")
    );
    expect(enquiriesRes.status).toBe(401);
  });

  it("excludes owner views, preview mode, bots, and rapid repeat refreshes in view analytics", async () => {
    expect(isLikelyBotUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isLikelyBotUserAgent("Mozilla/5.0 Chrome/128.0 Safari/537.36")).toBe(false);

    // Owner view excluded
    const ownerRes = await recordQualifiedPropertyView({
      propertyId: "prop-1",
      ownerId: "owner-1",
      listedById: "owner-1",
      status: "ACTIVE",
      actor: OWNER_ACTOR,
      viewerKey: "203.0.113.10",
      userAgent: "Mozilla/5.0",
    });
    expect(ownerRes).toEqual({ recorded: false, uniqueCounted: false, reason: "owner_excluded" });

    // Preview mode excluded
    const previewRes = await recordQualifiedPropertyView({
      propertyId: "prop-1",
      ownerId: "owner-1",
      listedById: "owner-1",
      status: "DRAFT",
      isPreviewMode: true,
      actor: OTHER_OWNER_ACTOR,
    });
    expect(previewRes.recorded).toBe(false);

    // Bot excluded
    const botRes = await recordQualifiedPropertyView({
      propertyId: "prop-1",
      ownerId: "owner-1",
      listedById: "owner-1",
      status: "ACTIVE",
      actor: GUEST_ACTOR,
      viewerKey: "203.0.113.55",
      userAgent: "curl/8.4.0",
    });
    expect(botRes.reason).toBe("bot_excluded");

    // Genuine public visitor first view -> counts 1 view and 1 unique
    const now = new Date("2026-11-16T08:00:00Z");
    const visitorHash = computePrivacySafeVisitorHash("prop-1", "203.0.113.44");
    expect(visitorHash).not.toContain("203.0.113.44");

    mockedPrisma.propertyViewDeduplication.findUnique.mockResolvedValueOnce(null);
    const firstVisit = await recordQualifiedPropertyView({
      propertyId: "prop-1",
      ownerId: "owner-1",
      listedById: "owner-1",
      status: "ACTIVE",
      actor: GUEST_ACTOR,
      viewerKey: "203.0.113.44",
      userAgent: "Mozilla/5.0",
      now,
    });
    expect(firstVisit).toEqual({ recorded: true, uniqueCounted: true });
    expect(mockedPrisma.propertyAnalyticsDaily.upsert).toHaveBeenCalledTimes(1);
    expect(mockedPrisma.property.update).toHaveBeenCalledWith({
      where: { id: "prop-1" },
      data: { viewsTotal: { increment: 1 }, uniqueViewsTotal: { increment: 1 } },
    });

    // Rapid refresh 2 minutes later within 15m window -> deduplicated
    mockedPrisma.propertyViewDeduplication.findUnique.mockResolvedValueOnce({
      id: "dedup-1",
      expiresAt: new Date("2026-11-16T08:15:00Z"),
    });
    const rapidRefresh = await recordQualifiedPropertyView({
      propertyId: "prop-1",
      ownerId: "owner-1",
      listedById: "owner-1",
      status: "ACTIVE",
      actor: GUEST_ACTOR,
      viewerKey: "203.0.113.44",
      userAgent: "Mozilla/5.0",
      now: new Date("2026-11-16T08:02:00Z"),
    });
    expect(rapidRefresh).toEqual({
      recorded: false,
      uniqueCounted: false,
      reason: "deduplicated_window",
    });
  });

  it("blocks cross-owner IDOR access on property detail, analytics, and notifications", async () => {
    mockedGetCurrentActor.mockResolvedValueOnce(OTHER_OWNER_ACTOR);
    mockedPrisma.property.findFirst.mockResolvedValueOnce(null);
    const propRes = await ownerPropertyDetailGet(
      new Request("http://localhost:3000/api/owner/properties/prop-1"),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(propRes.status).toBe(404);

    mockedGetCurrentActor.mockResolvedValueOnce(OTHER_OWNER_ACTOR);
    mockedPrisma.property.findFirst.mockResolvedValueOnce(null);
    const analyticsRes = await ownerPropertyAnalyticsGet(
      new Request("http://localhost:3000/api/owner/properties/prop-1/analytics?rangeDays=7"),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(analyticsRes.status).toBe(404);

    // Notifications PATCH strictly scopes by userId
    mockedPrisma.notification.findFirst.mockResolvedValueOnce(null);
    const notifRes = await ownerNotificationsPatch(
      new Request("http://localhost:3000/api/owner/notifications", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "MARK_READ", notificationId: "notif-other-owner" }),
      })
    );
    expect(notifRes.status).toBe(404);
  });

  it("queues critical edits of ACTIVE listings into pendingRevision without breaking public visibility, and allows Admin approval/rejection", async () => {
    mockedPrisma.propertyPostingSettings.findUnique.mockResolvedValue({
      maxImages: 15,
      maxFloorPlans: 4,
      maxVideos: 2,
      maxBrochures: 2,
      maxImageSizeMb: 8,
      maxVideoSizeMb: 50,
      maxDocumentSizeMb: 10,
      requireCoverImage: true,
      requireModeration: true,
      reReviewOnCriticalEdit: true,
      allowPausePublished: true,
      allowedPurposes: ["BUY", "RENT", "LEASE"],
      allowedRoles: ["OWNER", "BROKER", "BUILDER"],
      submissionGuidance: null,
      showOwnerAnalytics: true,
      ownerMaxActiveListings: 25,
      ownerMaxDraftListings: 25,
    });
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "owner-1",
      fullName: "Aarav Mehta",
      status: "ACTIVE",
      deletedAt: null,
      roles: ["OWNER"],
      memberships: [],
      profile: { accountType: "OWNER" },
    });
    mockedPrisma.property.findUnique.mockResolvedValueOnce({
      id: "cm0000000000000000prop1",
      slug: "sunlit-flat-indiranagar",
      referenceCode: "BHM-100001",
      title: "Original 3 BHK Apartment in Indiranagar",
      description: "Spacious east-facing 3 BHK apartment close to Metro station and park.",
      status: "ACTIVE",
      deletedAt: null,
      ownerId: "owner-1",
      listedById: "owner-1",
      organizationId: null,
      propertyTypeDefinitionId: "cm0000000000000000pt1",
      listingPurposeCode: "BUY",
      bedrooms: 3,
      price: { toString: () => "18500000" },
      publishedAt: new Date("2026-11-10T00:00:00Z"),
      version: 2,
      media: [{ id: "m1" }],
    });
    mockedPrisma.propertyTypeDefinition.findUnique.mockResolvedValue({
      id: "cm0000000000000000pt1",
      code: "APARTMENT",
      name: "Apartment",
      status: "ACTIVE",
      isVisible: true,
      legacyPropertyType: "APARTMENT",
      categoryId: "cm0000000000000000cat1",
      schemaVersion: 1,
      category: { id: "cm0000000000000000cat1", legacyCategory: "RESIDENTIAL", status: "ACTIVE" },
      purposes: [{ enabled: true, purpose: { enabled: true, code: "BUY" } }],
    });
    mockedPrisma.propertyTypeCategoryContext.findFirst.mockResolvedValue({ id: "ctx-1" });
    mockedPrisma.city.findUnique.mockResolvedValue({
      id: "cm000000000000000city1",
      name: "Bengaluru",
      isActive: true,
      latitude: null,
      longitude: null,
      state: { name: "Karnataka" },
    });
    mockedPrisma.locality.findUnique.mockResolvedValue({
      id: "cm000000000000000loc1",
      name: "Indiranagar",
      isActive: true,
      cityId: "cm000000000000000city1",
      pincode: "560038",
      latitude: null,
      longitude: null,
    });
    mockedPrisma.location.findFirst.mockResolvedValue({ id: "location-row-1" });
    mockedPrisma.propertyAmenity.findMany.mockResolvedValue([]);
    mockedPrisma.property.update.mockResolvedValue({
      id: "cm0000000000000000prop1",
      slug: "sunlit-flat-indiranagar",
      referenceCode: "BHM-100001",
      version: 3,
      status: "ACTIVE",
    });

    const saveResult = await saveOrSubmitPropertyListing(OWNER_ACTOR, {
      id: "cm0000000000000000prop1",
      mode: "SUBMIT",
      listingPurposeCode: "BUY",
      categoryDefinitionId: "cm0000000000000000cat1",
      propertyTypeDefinitionId: "cm0000000000000000pt1",
      cityId: "cm000000000000000city1",
      localityId: "cm000000000000000loc1",
      title: "Updated 3 BHK Luxury Residence in Indiranagar",
      description: "Revised bright description with updated carpet dimensions and balcony view.",
      price: 19200000,
      bedrooms: 3,
      privateAddress: "Flat 402, 12th Main Indiranagar, Bengaluru",
      media: [
        {
          url: "/images/hero/luxury-living-interior.jpg",
          mediaType: "IMAGE",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    });

    expect(saveResult.status).toBe("ACTIVE");
    expect(saveResult.hasPendingRevision).toBe(true);
    expect(mockedPrisma.notification.create).toHaveBeenCalledTimes(1);

    // Admin approves revision -> applies candidate live & clears pendingRevision
    mockedPrisma.property.findUnique.mockResolvedValueOnce({
      id: "cm0000000000000000prop1",
      ownerId: "owner-1",
      slug: "sunlit-flat-indiranagar",
      referenceCode: "BHM-100001",
      title: "Original 3 BHK Apartment in Indiranagar",
      status: "ACTIVE",
      version: 3,
      pendingRevisionSubmittedAt: new Date(),
      pendingRevision: {
        title: "Updated 3 BHK Luxury Residence in Indiranagar",
        price: 19200000,
      },
      deletedAt: null,
    });

    const decision = await decideAdminPropertyRevision(
      ADMIN_ACTOR,
      "cm0000000000000000prop1",
      { decision: "APPROVE", reason: "Verified price and title update" }
    );
    expect(decision.appliedLive).toBe(true);
    expect(mockedPrisma.notification.create).toHaveBeenCalledTimes(2);

    // Unprivileged owner cannot call Admin Revision endpoint
    mockedGetCurrentActor.mockResolvedValueOnce(OWNER_ACTOR);
    const forbiddenRevision = await adminRevisionPatch(
      new Request("http://localhost:3000/api/admin/properties/prop-1/revision", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ decision: "APPROVE" }),
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(forbiddenRevision.status).toBe(403);
  });

  it("updates owner profile safely without allowing role escalation and exposes privacy-safe public profile", async () => {
    mockedPrisma.user.findFirst.mockResolvedValueOnce({
      id: "owner-1",
      fullName: "Aarav Mehta",
      phone: "+919876543210",
      phoneVerifiedAt: new Date("2026-11-01T00:00:00Z"),
      profile: { accountType: "OWNER", preferredCity: "Bengaluru" },
      ownerProfile: { showPublicProfile: false },
    });

    // Strict schema rejects unauthorized role injection
    const badProfileRes = await ownerProfilePut(
      new Request("http://localhost:3000/api/owner/profile", {
        method: "PUT",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          fullName: "Aarav Mehta",
          role: "SUPER_ADMIN",
        }),
      })
    );
    expect(badProfileRes.status).toBe(400);

    // Valid profile update with new phone clears phoneVerifiedAt
    const goodProfileRes = await ownerProfilePut(
      new Request("http://localhost:3000/api/owner/profile", {
        method: "PUT",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          fullName: "Aarav Mehta",
          displayName: "Aarav Properties",
          phone: "+919811112222",
          preferredCity: "Bengaluru",
          ownershipType: "Individual Owner",
          bio: "Long-term homeowner in Indiranagar.",
          publicIdentifier: "aarav-mehta-blr",
          publicContactPreference: "ENQUIRY_ONLY",
          showPublicProfile: true,
        }),
      })
    );
    expect(goodProfileRes.status).toBe(200);
    const profileJson = await goodProfileRes.json();
    expect(profileJson.phoneReVerificationRequired).toBe(true);

    // Public owner DTO omits private phone/email/address
    mockedPrisma.ownerProfile.findFirst.mockResolvedValueOnce({
      publicIdentifier: "aarav-mehta-blr",
      displayName: "Aarav Properties",
      preferredCity: "Bengaluru",
      ownershipType: "Individual Owner",
      bio: "Long-term homeowner in Indiranagar.",
      publicContactPreference: "ENQUIRY_ONLY",
      createdAt: new Date("2026-10-01T00:00:00Z"),
      user: { id: "owner-1", fullName: "Aarav Mehta", roles: ["OWNER"] },
    });
    mockedPrisma.property.findMany.mockResolvedValueOnce([]);

    const publicProfile = await getPublicOwnerAdvertiserProfile("aarav-mehta-blr");
    expect(publicProfile).not.toBeNull();
    expect(publicProfile?.displayName).toBe("Aarav Properties");
    expect((publicProfile as unknown as Record<string, unknown>).email).toBeUndefined();
    expect((publicProfile as unknown as Record<string, unknown>).phone).toBeUndefined();
  });

  it("enforces admin RBAC for owner directory and suspension workflow", async () => {
    // Non-admin blocked
    mockedGetCurrentActor.mockResolvedValueOnce(OWNER_ACTOR);
    const deniedList = await adminOwnersGet(
      new Request("http://localhost:3000/api/admin/users/owners")
    );
    expect(deniedList.status).toBe(403);

    // Admin allowed to inspect owners & suspend owner pausing active listings
    mockedGetCurrentActor.mockResolvedValue(ADMIN_ACTOR);
    mockedPrisma.user.findMany.mockResolvedValueOnce([]);
    mockedPrisma.user.count.mockResolvedValueOnce(0);
    const listRes = await adminOwnersGet(
      new Request("http://localhost:3000/api/admin/users/owners")
    );
    expect(listRes.status).toBe(200);

    mockedPrisma.user.findFirst.mockResolvedValueOnce({
      id: "owner-2",
      status: "ACTIVE",
      fullName: "Meera Nair",
      roles: ["OWNER"],
    });
    mockedPrisma.property.updateMany.mockResolvedValueOnce({ count: 2 });

    const suspendRes = await adminOwnerStatusPatch(
      new Request("http://localhost:3000/api/admin/users/owners/owner-2/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action: "SUSPEND",
          reason: "Duplicate spam verification check",
          pauseActiveListings: true,
        }),
      }),
      { params: Promise.resolve({ id: "owner-2" }) }
    );
    expect(suspendRes.status).toBe(200);
    const suspendJson = await suspendRes.json();
    expect(suspendJson.nextStatus).toBe("SUSPENDED");
    expect(suspendJson.pausedListingsCount).toBe(2);
  });

  it("loads owner overview cleanly for zero-listing owner accounts", async () => {
    mockedPrisma.user.findFirst.mockResolvedValueOnce({
      id: "owner-1",
      fullName: "Aarav Mehta",
      email: "owner1@bhumisetu.test",
      phone: null,
      profile: { accountType: "OWNER", preferredCity: "Pune" },
      ownerProfile: null,
    });
    mockedPrisma.property.findMany.mockResolvedValue([]);
    mockedPrisma.property.count.mockResolvedValue(0);
    mockedPrisma.property.groupBy.mockResolvedValue([]);
    mockedPrisma.enquiry.findMany.mockResolvedValue([]);
    mockedPrisma.enquiry.count.mockResolvedValue(0);
    mockedPrisma.notification.findMany.mockResolvedValue([]);
    mockedPrisma.notification.count.mockResolvedValue(0);
    mockedPrisma.propertyPostingSettings.findUnique.mockResolvedValue(null);

    const overview = await getOwnerDashboardOverview(OWNER_ACTOR);
    expect(overview.summary.totalListings).toBe(0);
    expect(overview.cmsConfig.onboardingTitle).toContain("property25");
    expect(overview.analyticsOverview.series.length).toBe(30);

    const notifListRes = await ownerNotificationsGet(
      new Request("http://localhost:3000/api/owner/notifications?filter=ALL")
    );
    expect(notifListRes.status).toBe(200);
  });
});
