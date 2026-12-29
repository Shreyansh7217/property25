import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import { hashPassword } from "@/lib/auth/crypto";
import {
  savedSearchCreateSchema,
  savedSearchUpdateSchema,
  serializeAdvancedSearchUrl,
} from "@/validations/search-config";
import { registrationSchema, normalizePhoneNumber } from "@/validations/auth";
import {
  assertCanManageAsset,
  assertCanReadPrivateAsset,
  assertCanUploadForPurpose,
} from "@/modules/media/access-policy";
import { savePropertyInputSchema } from "@/modules/properties/saved-property-service";
import { assertOwnerAccountAccess } from "@/modules/owner/service";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: { findFirst: vi.fn(), update: vi.fn() },
    authenticationSession: { count: vi.fn(), updateMany: vi.fn() },
    authToken: { updateMany: vi.fn() },
    savedProperty: { count: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), delete: vi.fn() },
    savedSearch: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    enquiry: { count: vi.fn() },
    property: { count: vi.fn(), findFirst: vi.fn(), findMany: vi.fn() },
    contactConsentRecord: { count: vi.fn() },
    ownerProfile: { findFirst: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/db/client", () => ({
  isDatabaseConfigured: () => true,
  prisma: mockPrisma,
}));

vi.mock("@/modules/features/service", () => ({
  isFeatureEnabledServer: vi.fn().mockResolvedValue(true),
  assertFeatureEnabledServer: vi.fn().mockResolvedValue(undefined),
  assertFeatureEnabledCached: vi.fn(),
}));

import {
  deactivateOwnAccount,
  getAccountPrivacySummary,
} from "@/modules/auth/account-service";
import { listUserSavedProperties } from "@/modules/properties/saved-property-service";
import { updateUserSavedSearch } from "@/modules/search/saved-search-service";
import { getPublicOwnerAdvertiserProfile } from "@/modules/owner/service";

const BUYER_A: AuthorizationActor = {
  userId: "user_buyer_a",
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

const SUPER_ADMIN: AuthorizationActor = {
  userId: "user_super_admin",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "SUPER_ADMIN",
};

describe("BE-07 Phase 47 — Buyer, Tenant & Owner Account Ecosystem Unit Suite", () => {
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

  it("1. validates buyer, tenant, and owner registration payloads & rejects weak passwords", () => {
    const valid = registrationSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "+91 98765 43210",
      password: "StrongPassword@2026",
      confirmPassword: "StrongPassword@2026",
      accountType: "OWNER",
      preferredCity: "Bengaluru",
      termsAccepted: true,
    });
    expect(valid.success).toBe(true);
    expect(normalizePhoneNumber("+91 98765 43210")).toBe("+919876543210");

    const weak = registrationSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "+91 98765 43210",
      password: "short",
      confirmPassword: "short",
      accountType: "BUYER",
      termsAccepted: true,
    });
    expect(weak.success).toBe(false);
  });

  it("2. prevents unauthorized role injection in registration schema (cannot self-register SUPER_ADMIN)", () => {
    const escalated = registrationSchema.safeParse({
      fullName: "Hacker User",
      email: "hacker@example.com",
      phone: "+91 98765 43210",
      password: "StrongPassword@2026",
      confirmPassword: "StrongPassword@2026",
      accountType: "SUPER_ADMIN",
      termsAccepted: true,
    });
    expect(escalated.success).toBe(false);
  });

  it("3. enforces savePropertyInputSchema strict validation (rejects unknown fields)", () => {
    expect(savePropertyInputSchema.safeParse({ propertyId: "prop_123456" }).success).toBe(true);
    expect(
      savePropertyInputSchema.safeParse({
        propertyId: "prop_123456",
        userId: "forged_other_user",
      }).success
    ).toBe(false);
  });

  it("4. enforces savedSearchCreateSchema and savedSearchUpdateSchema (rejects raw DB operators & XSS)", () => {
    const createOk = savedSearchCreateSchema.safeParse({
      name: "Whitefield 3 BHK Rent",
      filters: { purpose: "rent", city: "Bengaluru", bhk: [3], maxPrice: 65000 },
      alertFrequency: "DAILY",
    });
    expect(createOk.success).toBe(true);

    const updateOk = savedSearchUpdateSchema.safeParse({
      name: "Whitefield 3 BHK Under 60k",
      alertFrequency: "WEEKLY",
    });
    expect(updateOk.success).toBe(true);

    // Reject empty update
    expect(savedSearchUpdateSchema.safeParse({}).success).toBe(false);
    // Reject XSS in name
    expect(
      savedSearchUpdateSchema.safeParse({ name: "<script>alert(1)</script>" }).success
    ).toBe(false);
    // Reject unknown/Mongo operator injection in filters
    expect(
      savedSearchUpdateSchema.safeParse({
        name: "Injected",
        filters: { $where: "1==1" },
      }).success
    ).toBe(false);
  });

  it("5. preserves identical canonical search query URL when reapplying saved search filters", () => {
    const filters = {
      purpose: "rent" as const,
      city: "Bengaluru",
      localities: ["Whitefield"],
      bhk: [2, 3],
      maxPrice: 60000,
    };
    const url = serializeAdvancedSearchUrl(filters);
    expect(url).toContain("purpose=rent");
    expect(url).toContain("city=Bengaluru");
    expect(url).toContain("maxPrice=60000");
  });

  it("6. splits active vs unavailable saved properties safely without leaking unpublished draft content (Phase 15)", async () => {
    mockPrisma.savedProperty.findMany.mockResolvedValueOnce([
      {
        propertyId: "prop_active_public",
        createdAt: new Date("2026-11-22T10:00:00Z"),
        notes: "Top pick",
        property: {
          id: "prop_active_public",
          slug: "3-bhk-corner-residence-gurugram",
          referenceCode: "BHM-OWN-101",
          title: "3 BHK Corner Residence Overlooking Golf Course Greens",
          description: "Verified published listing",
          transactionType: "BUY",
          listingPurposeCode: "BUY",
          category: "RESIDENTIAL",
          propertyType: "APARTMENT",
          price: 24_500_000,
          pricePerSqft: 11_000,
          bedrooms: 3,
          bathrooms: 3,
          carpetAreaSqft: 1850,
          builtUpAreaSqft: 2225,
          plotAreaSqft: null,
          furnishingStatus: "SEMI_FURNISHED",
          possessionStatus: "READY_TO_MOVE",
          status: "ACTIVE",
          isVerified: true,
          isFeatured: false,
          viewsTotal: 198,
          deletedAt: null,
          location: {
            id: "loc_1",
            slug: "golf-course-road-gurugram",
            city: "Gurugram",
            state: "Haryana",
            locality: "Golf Course Road",
            subLocality: null,
            pincode: "122002",
            latitude: 28.4595,
            longitude: 77.0266,
          },
          categoryDefinition: { name: "Residential", slug: "residential" },
          propertyTypeDefinition: { name: "Apartment", slug: "apartment" },
          project: null,
          amenities: [],
          media: [],
          owner: { roles: ["OWNER"], status: "ACTIVE", deletedAt: null },
          organization: null,
        },
      },
      {
        propertyId: "prop_draft_secret",
        createdAt: new Date("2026-11-20T10:00:00Z"),
        notes: "Shortlisted earlier",
        property: {
          id: "prop_draft_secret",
          slug: "secret-unpublished-draft-slug",
          title: "CONFIDENTIAL DRAFT TITLE",
          price: 99_000_000,
          status: "PAUSED",
          deletedAt: null,
          owner: { roles: ["OWNER"], status: "ACTIVE", deletedAt: null },
        },
      },
      {
        propertyId: "prop_deleted_secret",
        createdAt: new Date("2026-11-18T10:00:00Z"),
        notes: null,
        property: {
          id: "prop_deleted_secret",
          slug: "deleted-slug",
          title: "DELETED LISTING TITLE",
          price: 55_000_000,
          status: "ACTIVE",
          deletedAt: new Date("2026-11-21T00:00:00Z"),
          owner: { roles: ["OWNER"], status: "ACTIVE", deletedAt: null },
        },
      },
    ]);

    const res = await listUserSavedProperties(BUYER_A);
    expect(res.dbStatus).toBe("connected");
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.id).toBe("prop_active_public");
    expect(res.unavailableItems).toHaveLength(2);
    expect(res.unavailableItems[0]?.statusLabel).toBe("Listing temporarily paused");
    expect(res.unavailableItems[1]?.statusLabel).toBe("Listing removed");
    // Ensure zero private title, price, or slug leaked into unavailableItems
    expect(JSON.stringify(res.unavailableItems)).not.toContain("CONFIDENTIAL DRAFT TITLE");
    expect(JSON.stringify(res.unavailableItems)).not.toContain("secret-unpublished-draft-slug");
    expect(JSON.stringify(res.unavailableItems)).not.toContain("DELETED LISTING TITLE");
  });

  it("keeps the rest of the saved list when one listing has lost its advertiser record", async () => {
    const row = (id: string, owner: unknown) => ({
      propertyId: id,
      createdAt: new Date("2026-11-20T10:00:00Z"),
      notes: null,
      property: { id, slug: id, title: "ORPHAN TITLE", price: 1, status: "ACTIVE", deletedAt: null, owner },
    });
    mockPrisma.savedProperty.findMany.mockResolvedValueOnce([
      row("prop_orphan", null),
      row("prop_blocked", { roles: ["OWNER"], status: "SUSPENDED", deletedAt: null }),
    ]);
    const res = await listUserSavedProperties(BUYER_A);
    expect(res.dbStatus).toBe("connected");
    expect(res.unavailableItems.map((item) => item.propertyId)).toEqual(["prop_orphan", "prop_blocked"]);
    expect(JSON.stringify(res)).not.toContain("ORPHAN TITLE");
  });

  it("7. prevents cross-account Saved Search rename/update (IDOR rejection)", async () => {
    mockPrisma.savedSearch.findFirst.mockResolvedValueOnce(null);
    await expect(
      updateUserSavedSearch(BUYER_A, "saved_search_owned_by_buyer_b", {
        name: "Hijacked Search",
      })
    ).rejects.toThrow(/not found/i);
    expect(mockPrisma.savedSearch.findFirst).toHaveBeenCalledWith({
      where: { id: "saved_search_owned_by_buyer_b", userId: BUYER_A.userId, isActive: true },
    });
  });

  it("8. updates user's own saved search name, filters, serializedQuery & writes AuditLog", async () => {
    mockPrisma.savedSearch.findFirst.mockResolvedValueOnce({
      id: "ss_1",
      userId: TENANT_A.userId,
      name: "Old Name",
      transactionType: "RENT",
      purposeCode: "RENT",
      categorySlug: "residential",
      propertyTypeSlug: null,
      locationSlug: "Bengaluru",
      serializedQuery: "/properties?purpose=rent&city=Bengaluru",
      filters: { purpose: "rent", city: "Bengaluru" },
      alertFrequency: "OFF",
      createdAt: new Date("2026-11-20T00:00:00Z"),
      updatedAt: new Date("2026-11-20T00:00:00Z"),
    });
    mockPrisma.savedSearch.update.mockResolvedValueOnce({
      id: "ss_1",
      userId: TENANT_A.userId,
      name: "Indiranagar 2 BHK Rent",
      transactionType: "RENT",
      purposeCode: "RENT",
      categorySlug: "residential",
      propertyTypeSlug: null,
      locationSlug: "Bengaluru",
      serializedQuery: "/properties?purpose=rent&city=Bengaluru&maxPrice=55000",
      filters: { purpose: "rent", city: "Bengaluru", maxPrice: 55000, page: 1 },
      alertFrequency: "DAILY",
      createdAt: new Date("2026-11-20T00:00:00Z"),
      updatedAt: new Date("2026-11-26T00:00:00Z"),
    });

    const updated = await updateUserSavedSearch(TENANT_A, "ss_1", {
      name: "Indiranagar 2 BHK Rent",
      filters: { purpose: "rent", city: "Bengaluru", maxPrice: 55000 },
      alertFrequency: "DAILY",
    });

    expect(updated.name).toBe("Indiranagar 2 BHK Rent");
    expect(updated.alertFrequency).toBe("DAILY");
    expect(updated.serializedQuery).toContain("maxPrice=55000");
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it("9. masks phone number and scopes privacy summary strictly to authenticated userId (Phase 39)", async () => {
    mockPrisma.user.findFirst.mockResolvedValueOnce({
      id: BUYER_A.userId,
      email: "buyer.a@example.com",
      phone: "+919876543210",
      status: "ACTIVE",
      emailVerifiedAt: new Date("2026-11-01T00:00:00Z"),
      phoneVerifiedAt: null,
      createdAt: new Date("2026-11-01T00:00:00Z"),
      lastLoginAt: new Date("2026-11-25T00:00:00Z"),
      profile: { accountType: "BUYER", termsAcceptedAt: new Date("2026-11-01T00:00:00Z") },
      roleAssignments: [{ role: "BUYER" }],
      notificationPreferences: {
        emailEnquiries: true,
        emailSavedSearches: true,
        productUpdates: false,
        securityAlerts: true,
      },
    });
    mockPrisma.authenticationSession.count.mockResolvedValueOnce(2);
    mockPrisma.savedProperty.count.mockResolvedValueOnce(3);
    mockPrisma.savedSearch.count.mockResolvedValueOnce(1);
    mockPrisma.enquiry.count.mockResolvedValueOnce(4);
    mockPrisma.property.count.mockResolvedValueOnce(0);
    mockPrisma.contactConsentRecord.count.mockResolvedValueOnce(4);

    const summary = await getAccountPrivacySummary(BUYER_A);
    expect(summary.phoneMasked).toMatch(/^\*+3210$/);
    expect(summary.phoneMasked).not.toContain("987654");
    expect(summary.phoneVerified).toBe(false);
    expect(summary.dataFootprint.consentRecords).toBe(4);
    expect(summary.dataFootprint.activeSessions).toBe(2);
  });

  it("10. enforces password re-auth, blocks Super Admin self-deactivation, and preserves properties on Owner deactivation (Phase 40)", async () => {
    // Super Admin cannot self-deactivate through customer settings
    await expect(
      deactivateOwnAccount(SUPER_ADMIN, { currentPassword: "AnyPassword@2026" })
    ).rejects.toThrow(/Administrator accounts cannot be self-deactivated/i);

    // Wrong password rejected with REAUTHENTICATION_FAILED
    const realHash = await hashPassword("OwnerCorrect@2026");
    mockPrisma.user.findFirst.mockResolvedValueOnce({
      id: OWNER_A.userId,
      passwordHash: realHash,
      status: "ACTIVE",
    });
    await expect(
      deactivateOwnAccount(OWNER_A, { currentPassword: "WrongPassword@2026" })
    ).rejects.toThrow(/Current password is incorrect/i);

    // Valid Owner deactivation: revokes sessions, sets DEACTIVATED, preserves 2 owned properties!
    mockPrisma.user.findFirst.mockResolvedValueOnce({
      id: OWNER_A.userId,
      passwordHash: realHash,
      status: "ACTIVE",
    });
    mockPrisma.authenticationSession.updateMany.mockResolvedValueOnce({ count: 3 });
    mockPrisma.property.count.mockResolvedValueOnce(2);

    const result = await deactivateOwnAccount(OWNER_A, {
      currentPassword: "OwnerCorrect@2026",
      reason: "Taking a temporary break",
    });
    expect(result).toEqual({
      deactivated: true,
      sessionsRevoked: 3,
      preservedPropertiesCount: 2,
    });
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: OWNER_A.userId },
      data: { status: "DEACTIVATED" },
    });
    expect(mockPrisma.authenticationSession.updateMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it("11. enforces Owner media & private document cross-account isolation (Phase 34)", async () => {
    // Plain Buyer cannot upload property photos
    expect(() => assertCanUploadForPurpose(BUYER_A, "PROPERTY_PHOTO")).toThrow(
      /Property posting permissions are required/i
    );
    // Owner A can upload property photos
    expect(assertCanUploadForPurpose(OWNER_A, "PROPERTY_PHOTO")).toBe(OWNER_A);

    const ownerBPrivateAsset = {
      id: "asset_owner_b_doc",
      uploadedById: OWNER_B.userId,
      ownerUserId: OWNER_B.userId,
      agencyId: null,
      purpose: "PRIVATE_VERIFICATION_DOC",
      visibility: "PRIVATE",
      status: "AVAILABLE",
      deletedAt: null,
    };

    // Owner A CANNOT read, archive, or replace Owner B's private asset
    await expect(assertCanReadPrivateAsset(OWNER_A, ownerBPrivateAsset)).rejects.toThrow(
      /do not have permission/i
    );
    await expect(assertCanManageAsset(OWNER_A, ownerBPrivateAsset, "ARCHIVE")).rejects.toThrow(
      /do not have permission/i
    );
    // Owner A CANNOT permanently delete even their own asset (requires SUPER_ADMIN)
    await expect(
      assertCanManageAsset(
        OWNER_A,
        { ...ownerBPrivateAsset, ownerUserId: OWNER_A.userId, uploadedById: OWNER_A.userId },
        "DELETE_PERMANENT"
      )
    ).rejects.toThrow(/SUPER_ADMIN/i);
  });

  it("12. enforces Phase 26 Owner Profile Integrity (never labels Owner legally verified solely by OWNER role)", async () => {
    mockPrisma.ownerProfile.findFirst.mockResolvedValueOnce({
      publicIdentifier: "aarav-owner",
      displayName: "Aarav Homes",
      preferredCity: "Bengaluru",
      ownershipType: "INDIVIDUAL",
      bio: "Direct homeowner",
      publicContactPreference: "ENQUIRY_ONLY",
      createdAt: new Date("2026-10-01T00:00:00Z"),
      user: { id: OWNER_A.userId, fullName: "Aarav Sharma", roles: ["BUYER", "OWNER"] },
    });
    mockPrisma.property.findMany.mockResolvedValueOnce([]);

    const profile = await getPublicOwnerAdvertiserProfile("aarav-owner");
    expect(profile).not.toBeNull();
    expect(profile?.isVerifiedOwner).toBe(false);
  });

  it("13. enforces server-side Owner role check and Launch Mode feature locks", () => {
    expect(() => assertOwnerAccountAccess(BUYER_A)).toThrow(/reserved for Property Owner/i);
    expect(assertOwnerAccountAccess(OWNER_A).userId).toBe(OWNER_A.userId);

    // Under TEST_PUBLIC_LAUNCH_MODE=true, non-admin Owner is blocked while Super Admin passes
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    expect(() => assertOwnerAccountAccess(OWNER_A)).toThrow(/not enabled in the current public release/i);
    expect(assertOwnerAccountAccess(SUPER_ADMIN).userId).toBe(SUPER_ADMIN.userId);
  });
});
