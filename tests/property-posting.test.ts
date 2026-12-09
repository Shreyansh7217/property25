vi.mock("@/modules/accounts/leads", () => ({capturePotentialLead:vi.fn(async()=>{}),recordUserInterest:vi.fn(async()=>{})}));
vi.mock("@/modules/listing-payments/owner-entitlement", () => ({assertPropertyListingSlotForModeration:vi.fn(async()=>{}),assertSingleListingAccount:vi.fn(async()=>{}),assertOwnerSubmission:vi.fn(async()=>{}),releaseOwnerEntitlement:vi.fn(async()=>{})}));
import { rm } from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockedPrisma, databaseConfigured, mockedGetCurrentActor } = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    user: { findUnique: vi.fn() },
    propertyPostingSettings: { findUnique: vi.fn(), upsert: vi.fn() },
    propertyAmenity: { findMany: vi.fn() },
    property: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    propertyTypeDefinition: { findUnique: vi.fn(), findFirst: vi.fn() },
    propertyTypeCategoryContext: { findFirst: vi.fn() },
    city: { findUnique: vi.fn() },
    locality: { findUnique: vi.fn() },
    subLocality: { findUnique: vi.fn() },
    cmsAsset: { findMany: vi.fn(), create: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
    savedProperty: { findUnique: vi.fn() },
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

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { GET as listAccountPropsRoute, POST as createAccountPropRoute } from "@/app/api/account/properties/route";
import { GET as getAccountPropRoute, PATCH as patchAccountPropRoute } from "@/app/api/account/properties/[id]/route";
import { PATCH as ownerStatusRoute } from "@/app/api/account/properties/[id]/status/route";
import { POST as uploadMediaRoute, GET as uploadStatusRoute } from "@/app/api/media/upload/route";
import { GET as adminSettingsGetRoute, PUT as adminSettingsPutRoute } from "@/app/api/admin/properties/settings/route";
import { PATCH as adminMediaModerateRoute } from "@/app/api/admin/properties/[id]/media/[mediaId]/route";
import { PATCH as adminStatusRoute } from "@/app/api/admin/properties/[id]/status/route";
import {
  getPropertyMediaStorageStatus,
  uploadPropertyMediaAsset,
  validateUploadedFileBytes,
} from "@/lib/property/media-storage";
import { getPublishedPostPropertyCmsConfig } from "@/modules/cms/service";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";
import { getPublicPropertyDetailBySlug } from "@/modules/properties/detail-service";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import {
  DEFAULT_POST_PROPERTY_CMS_CONFIG,
  propertyPostingMutationSchema,
} from "@/validations/property-posting";
import { cmsSectionSchema } from "@/validations/cms";

// Minimal valid 1x1 PNG buffer (exact PNG signature + IHDR chunk)
const VALID_PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

// Valid JPEG SOI + SOF0 header bytes for unit signature verification
const VALID_JPEG_HEADER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00,
  0x10, 0x00, 0x20, 0x01, 0x01, 0x11, 0x00, 0xff, 0xd9,
]);

const VALID_PDF_BYTES = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n");

const buyerActor: AuthorizationActor = {
  userId: "user-buyer-1",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const ownerActor: AuthorizationActor = {
  userId: "user-owner-1",
  roles: ["OWNER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "OWNER",
};

const otherOwnerActor: AuthorizationActor = {
  userId: "user-owner-2",
  roles: ["OWNER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "OWNER",
};

const adminActor: AuthorizationActor = {
  userId: "user-admin-1",
  roles: ["ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "ADMIN",
};

const superAdminActor: AuthorizationActor = {
  userId: "user-superadmin-1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "SUPER_ADMIN",
};

const createdLocalFiles: string[] = [];

describe("Prompt 09 Tests A–L: Property Posting, Media Storage, Security & Lifecycle Engine", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(true);
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    mockedPrisma.propertyPostingSettings.findUnique.mockResolvedValue(null);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    for (const fileKey of createdLocalFiles.splice(0)) {
      await rm(path.resolve(process.cwd(), "storage", "property-media", fileKey), {
        force: true,
      });
    }
  });

  it("Test A & J (Permissions & CSRF): enforces auth, role eligibility, and same-origin on posting & upload endpoints", async () => {
    // 1. Unauthenticated guest -> 401
    const unauthGet = await listAccountPropsRoute(
      new Request("http://localhost:3000/api/account/properties")
    );
    expect(unauthGet.status).toBe(401);

    const unauthUploadCheck = await uploadStatusRoute();
    expect(unauthUploadCheck.status).toBe(401);

    // 2. Cross-origin CSRF attempt -> 403
    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    const csrfRes = await createAccountPropRoute(
      new Request("http://localhost:3000/api/account/properties", {
        method: "POST",
        headers: {
          origin: "https://attacker.example",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({}),
      })
    );
    expect(csrfRes.status).toBe(403);

    // 3. Buyer without seller permissions -> 403
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const buyerCreate = await createAccountPropRoute(
      new Request("http://localhost:3000/api/account/properties", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({}),
      })
    );
    expect(buyerCreate.status).toBe(403);

    const fd = new FormData();
    fd.append("file", new File([VALID_PNG_1X1], "photo.png", { type: "image/png" }));
    const buyerUpload = await uploadMediaRoute(
      new Request("http://localhost:3000/api/media/upload", {
        method: "POST",
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
        body: fd,
      })
    );
    expect(buyerUpload.status).toBe(403);

    // 4. Non-admin -> 403 on admin posting settings
    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    const nonAdminSettings = await adminSettingsGetRoute();
    expect(nonAdminSettings.status).toBe(403);
  });

  it("Test B & I (Media Validation & Storage Honesty): verifies magic bytes, blocks SVG/spoofing & unconfigured prod storage", async () => {
    // 1. Accepts real PNG, JPEG, and PDF floor plan
    const pngPayload = validateUploadedFileBytes({
      buffer: VALID_PNG_1X1,
      declaredMime: "image/png",
      originalName: "../../bedroom shot.png",
      mediaType: "IMAGE",
      maxImageSizeMb: 8,
      maxVideoSizeMb: 50,
      maxDocumentSizeMb: 10,
    });
    expect(pngPayload.actualMime).toBe("image/png");
    expect(pngPayload.width).toBe(1);
    expect(pngPayload.height).toBe(1);
    expect(pngPayload.safeFilename).not.toContain("..");

    const jpegPayload = validateUploadedFileBytes({
      buffer: VALID_JPEG_HEADER,
      declaredMime: "image/jpeg",
      originalName: "living.jpg",
      mediaType: "IMAGE",
      maxImageSizeMb: 8,
      maxVideoSizeMb: 50,
      maxDocumentSizeMb: 10,
    });
    expect(jpegPayload.width).toBe(32);
    expect(jpegPayload.height).toBe(16);

    const pdfFloorPlan = validateUploadedFileBytes({
      buffer: VALID_PDF_BYTES,
      declaredMime: "application/pdf",
      originalName: "2bhk-plan.pdf",
      mediaType: "FLOOR_PLAN",
      maxImageSizeMb: 8,
      maxVideoSizeMb: 50,
      maxDocumentSizeMb: 10,
    });
    expect(pdfFloorPlan.cmsAssetType).toBe("DOCUMENT");

    // 2. Rejects SVG & spoofed PNG script payloads cleanly
    expect(() =>
      validateUploadedFileBytes({
        buffer: Buffer.from('<svg onload="alert(1)"></svg>'),
        declaredMime: "image/svg+xml",
        originalName: "xss.svg",
        mediaType: "IMAGE",
        maxImageSizeMb: 8,
        maxVideoSizeMb: 50,
        maxDocumentSizeMb: 10,
      })
    ).toThrow(PropertyValidationError);

    expect(() =>
      validateUploadedFileBytes({
        buffer: Buffer.from("#!/bin/sh\nrm -rf /"),
        declaredMime: "image/png",
        originalName: "fake.png",
        mediaType: "IMAGE",
        maxImageSizeMb: 8,
        maxVideoSizeMb: 50,
        maxDocumentSizeMb: 10,
      })
    ).toThrow(PropertyValidationError);

    // 3. Rejects oversized file
    expect(() =>
      validateUploadedFileBytes({
        buffer: Buffer.concat([VALID_PNG_1X1, Buffer.alloc(2 * 1024 * 1024)]),
        declaredMime: "image/png",
        originalName: "huge.png",
        mediaType: "IMAGE",
        maxImageSizeMb: 1,
        maxVideoSizeMb: 50,
        maxDocumentSizeMb: 10,
      })
    ).toThrow(PropertyValidationError);

    // 4. Local dev upload persists real asset metadata and returns verified local URL
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      let capturedStorageKey = "";
      return fn({
        cmsAsset: {
          create: async ({ data }: { data: Record<string, unknown> }) => {
            capturedStorageKey = String(data.storageKey ?? "");
            if (capturedStorageKey) createdLocalFiles.push(capturedStorageKey);
            return {
              id: "cm000000000000000000001",
              ...data,
            };
          },
          update: async ({ data }: { data: Record<string, unknown> }) => ({
            id: "cm000000000000000000001",
            publicUrl: data.publicUrl as string,
            provider: "LOCAL_DEV",
            mimeType: "image/png",
            sizeBytes: BigInt(VALID_PNG_1X1.length),
            width: 1,
            height: 1,
            originalName: "living-room.png",
          }),
        },
        auditLog: { create: vi.fn() },
      });
    });

    const uploaded = await uploadPropertyMediaAsset(ownerActor, {
      buffer: VALID_PNG_1X1,
      declaredMime: "image/png",
      originalName: "living-room.png",
      mediaType: "IMAGE",
      altText: "Living Room",
    });
    expect(uploaded.provider).toBe("LOCAL_DEV");
    expect(uploaded.url).toBe("/api/property-assets/cm000000000000000000001");

    // 5. Fails loudly in production without CLOUDINARY_* env
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
    vi.stubEnv("ALLOW_LOCAL_MEDIA_STORAGE", "");
    const prodStatus = getPropertyMediaStorageStatus();
    expect(prodStatus.available).toBe(false);

    await expect(
      uploadPropertyMediaAsset(ownerActor, {
        buffer: VALID_PNG_1X1,
        declaredMime: "image/png",
        originalName: "living.png",
        mediaType: "IMAGE",
      })
    ).rejects.toThrow(PropertyValidationError);

    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    const prodFd = new FormData();
    prodFd.append("file", new File([VALID_PNG_1X1], "living.png", { type: "image/png" }));
    const prodRouteRes = await uploadMediaRoute(
      new Request("http://localhost:3000/api/media/upload", {
        method: "POST",
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
        body: prodFd,
      })
    );
    expect(prodRouteRes.status).toBe(503);
  });

  it("Test B & C (Validation & Cross-City Security): enforces Indian pricing, carpet vs built-up consistency, and rejects cross-city locality", async () => {
    // Zod validation rejects carpetArea > builtUpArea on SUBMIT
    const invalidArea = propertyPostingMutationSchema.safeParse({
      mode: "SUBMIT",
      listingPurposeCode: "BUY",
      categoryDefinitionId: "cm000000000000000000cat",
      propertyTypeDefinitionId: "cm000000000000000000pt1",
      cityId: "cm000000000000000000cty",
      localityId: "cm000000000000000000loc",
      price: 15_000_000,
      carpetAreaSqft: 2200,
      builtUpAreaSqft: 1800,
      possessionStatus: "READY_TO_MOVE",
      title: "Spacious 3 BHK Apartment in Bengaluru East",
      description:
        "Well-ventilated sunlit corner home with modern modular kitchen and covered parking bays.",
      media: [{ url: "/api/media/file/asset1", mediaType: "IMAGE", isPrimary: true }],
    });
    expect(invalidArea.success).toBe(false);

    // Cross-city locality spoofing -> 400 validation error
    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: ownerActor.userId,
      fullName: "Rohan Sharma",
      roles: ["OWNER"],
      status: "ACTIVE",
      deletedAt: null,
      memberships: [],
    });
    mockedPrisma.propertyTypeDefinition.findUnique.mockResolvedValue({
      id: "cm000000000000000000pt1",
      code: "APARTMENT",
      name: "Apartment",
      status: "ACTIVE",
      isVisible: true,
      categoryId: "cm000000000000000000cat",
      legacyPropertyType: "APARTMENT",
      schemaVersion: 1,
      category: { id: "cm000000000000000000cat", status: "ACTIVE", legacyCategory: "RESIDENTIAL" },
      purposes: [{ enabled: true, purpose: { enabled: true, code: "BUY" } }],
    });
    mockedPrisma.city.findUnique.mockResolvedValue({
      id: "cm000000000000000000cty",
      name: "Bengaluru",
      isActive: true,
      state: { name: "Karnataka" },
    });
    mockedPrisma.locality.findUnique.mockResolvedValue({
      id: "cm000000000000000000loc",
      name: "Bandra West",
      isActive: true,
      cityId: "cm000000000000000mumbai", // mismatched city!
    });

    const crossCityRes = await createAccountPropRoute(
      new Request("http://localhost:3000/api/account/properties", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          mode: "DRAFT",
          listingPurposeCode: "BUY",
          categoryDefinitionId: "cm000000000000000000cat",
          propertyTypeDefinitionId: "cm000000000000000000pt1",
          cityId: "cm000000000000000000cty",
          localityId: "cm000000000000000000loc",
          price: 12_000_000,
          possessionStatus: "READY_TO_MOVE",
        }),
      })
    );
    expect(crossCityRes.status).toBe(400);
    const crossJson = await crossCityRes.json();
    expect(crossJson.message).toMatch(/does not belong to the selected city/i);
  });

  it("Test D, E, F & J (Moderation Non-Bypass, IDOR, Pause/Resume & Media Moderation): blocks self-approval & unauthorized editing", async () => {
    // 1. Another owner trying to view/edit owner-1 property gets 403
    mockedGetCurrentActor.mockResolvedValue(otherOwnerActor);
    mockedPrisma.property.findUnique.mockResolvedValue({
      id: "cm000000000000000000prp",
      ownerId: ownerActor.userId,
      listedById: ownerActor.userId,
      organizationId: null,
      deletedAt: null,
      status: "DRAFT",
      version: 1,
      media: [],
      amenities: [],
      location: { cityRefId: "c1", localityRefId: "l1", subLocalityRefId: null, pincode: "122002", latitude: null, longitude: null },
    });

    const idorGet = await getAccountPropRoute(
      new Request("http://localhost:3000/api/account/properties/cm000000000000000000prp"),
      { params: Promise.resolve({ id: "cm000000000000000000prp" }) }
    );
    expect(idorGet.status).toBe(403);

    // 2. Owner cannot pause DRAFT or self-approve to ACTIVE via owner status action
    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    const badSelfApprove = await ownerStatusRoute(
      new Request("http://localhost:3000/api/account/properties/cm000000000000000000prp/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "ACTIVE" }),
      }),
      { params: Promise.resolve({ id: "cm000000000000000000prp" }) }
    );
    expect(badSelfApprove.status).toBe(400);

    // 3. Valid SUBMIT routes through PENDING_MODERATION when requireModeration is true
    mockedPrisma.property.findUnique.mockResolvedValue({
      id: "cm000000000000000000prp",
      ownerId: ownerActor.userId,
      listedById: ownerActor.userId,
      organizationId: null,
      deletedAt: null,
      status: "DRAFT",
      title: "Bright 3 BHK Home in Golf Course Road",
      version: 1,
      media: [{ id: "m1", mediaType: "IMAGE" }],
    });
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        property: {
          update: vi.fn().mockResolvedValue({
            id: "cm000000000000000000prp",
            slug: "bright-3-bhk-home",
            referenceCode: "BHM-111111",
            status: "PENDING_MODERATION",
            version: 2,
          }),
        },
        propertyStatusHistory: { create: vi.fn() },
        propertyModerationHistory: { create: vi.fn() },
        auditLog: { create: vi.fn() },
      })
    );

    const submitRes = await ownerStatusRoute(
      new Request("http://localhost:3000/api/account/properties/cm000000000000000000prp/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: "SUBMIT" }),
      }),
      { params: Promise.resolve({ id: "cm000000000000000000prp" }) }
    );
    expect(submitRes.status).toBe(200);
    const submitJson = await submitRes.json();
    expect(submitJson.status).toBe("PENDING_MODERATION");

    // 4. Admin CHANGES_REQUESTED requires reason >= 5 chars; valid reason records ModerationHistory
    mockedGetCurrentActor.mockResolvedValue(adminActor);
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        property: {
          findFirst: vi.fn().mockResolvedValue({
            id: "cm000000000000000000prp",
            status: "PENDING_MODERATION",
            isVerified: false,
            isFeatured: false,
            publishedAt: null,
          }),
          update: vi.fn().mockResolvedValue({
            id: "cm000000000000000000prp",
            status: "CHANGES_REQUESTED",
            isVerified: false,
            isFeatured: false,
            publishedAt: null,
          }),
        },
        propertyModerationHistory: { create: vi.fn() },
        propertyStatusHistory: { create: vi.fn() },
        auditLog: { create: vi.fn() },
      })
    );

    const shortReasonRes = await adminStatusRoute(
      new Request("http://localhost:3000/api/admin/properties/cm000000000000000000prp/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ nextStatus: "CHANGES_REQUESTED", reason: "Fix" }),
      }),
      { params: Promise.resolve({ id: "cm000000000000000000prp" }) }
    );
    expect(shortReasonRes.status).toBe(400);

    const validChangesRes = await adminStatusRoute(
      new Request("http://localhost:3000/api/admin/properties/cm000000000000000000prp/status", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          nextStatus: "CHANGES_REQUESTED",
          reason: "Please upload clear kitchen & bathroom daytime photos.",
        }),
      }),
      { params: Promise.resolve({ id: "cm000000000000000000prp" }) }
    );
    expect(validChangesRes.status).toBe(200);
    expect((await validChangesRes.json()).status).toBe("CHANGES_REQUESTED");

    // 5. Admin media moderation endpoint rejects blurry photo & removes primary flag
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        propertyMedia: {
          findFirst: vi.fn().mockResolvedValue({
            id: "med-1",
            propertyId: "cm000000000000000000prp",
            property: { slug: "bright-3-bhk-home" },
          }),
          update: vi.fn().mockResolvedValue({
            id: "med-1",
            moderationStatus: "REJECTED",
            moderationNote: "Watermarked screenshot",
            isPrimary: false,
          }),
        },
        auditLog: { create: vi.fn() },
      })
    );

    const mediaModRes = await adminMediaModerateRoute(
      new Request(
        "http://localhost:3000/api/admin/properties/cm000000000000000000prp/media/med-1",
        {
          method: "PATCH",
          headers: {
            origin: "http://localhost:3000",
            host: "localhost:3000",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            moderationStatus: "REJECTED",
            moderationNote: "Watermarked screenshot",
          }),
        }
      ),
      { params: Promise.resolve({ id: "cm000000000000000000prp", mediaId: "med-1" }) }
    );
    expect(mediaModRes.status).toBe(200);
    const mediaModJson = await mediaModRes.json();
    expect(mediaModJson.moderationStatus).toBe("REJECTED");
    expect(mediaModJson.isPrimary).toBe(false);
  });

  it("Test F, G & H (Visibility Boundary & Public Sanitization): excludes PAUSED/DRAFT/PENDING listings and never leaks privateAddress or phone", async () => {
    const publicWhere = buildPublicActivePropertyWhere();
    expect(publicWhere.status).toBe("ACTIVE");
    expect(publicWhere.deletedAt).toBeNull();

    // Non-ACTIVE PAUSED listing must return 404 to public visitors on getPublicPropertyDetailBySlug
    mockedPrisma.property.findUnique.mockResolvedValue({
      id: "prop-paused",
      slug: "paused-villa-pune",
      referenceCode: "BHM-999999",
      title: "4 BHK Villa in Koregaon Park",
      description: "Spacious standalone villa with lawn.",
      status: "PAUSED",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "VILLA",
      ownerId: ownerActor.userId,
      listedById: ownerActor.userId,
      organizationId: null,
      projectId: null,
      locationId: "loc-pune",
      categoryDefinitionId: null,
      propertyTypeDefinitionId: null,
      listingPurposeCode: "BUY",
      fieldSchemaVersion: null,
      dynamicAttributes: null,
      price: 42_000_000,
      pricePerSqft: 14_000,
      securityDeposit: null,
      maintenanceMonthly: null,
      isPriceNegotiable: false,
      bedrooms: 4,
      bathrooms: 4,
      balconies: 2,
      carpetAreaSqft: 3000,
      builtUpAreaSqft: 3500,
      superBuiltUpAreaSqft: null,
      plotAreaSqft: 4000,
      floorNumber: null,
      totalFloors: 2,
      coveredParkingCount: 2,
      openParkingCount: 2,
      furnishingStatus: "SEMI_FURNISHED",
      facing: "EAST",
      possessionStatus: "READY_TO_MOVE",
      availableFrom: null,
      propertyAgeYears: 5,
      reraRegistrationNo: null,
      isVerified: true,
      isFeatured: false,
      isExclusive: false,
      publishedAt: new Date(),
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      moderationReason: null,
      moderatedAt: null,
      societyName: "Koregaon Enclave",
      privateAddress: "Bungalow 14B, Lane 6 — SECRET PRIVATE STREET",
      publicLocationSummary: "Koregaon Park, Pune",
      priceFrequency: "ONE_TIME",
      contactPreference: "PLATFORM_ENQUIRY",
      advertiserDisplayName: null,
      highlightsText: [],
      version: 2,
      submittedAt: new Date(),
      pausedAt: new Date(),
      location: {
        id: "loc-pune",
        slug: "koregaon-park-pune",
        state: "Maharashtra",
        city: "Pune",
        locality: "Koregaon Park",
        subLocality: null,
        pincode: "411001",
        latitude: null,
        longitude: null,
      },
      categoryDefinition: null,
      propertyTypeDefinition: null,
      project: null,
      amenities: [],
      media: [],
      owner: {
        id: ownerActor.userId,
        fullName: "Secret Owner Name",
        roles: ["OWNER"],
        status: "ACTIVE",
        businessVerification: [],
      },
      listedBy: null,
      organization: null,
    });

    mockedPrisma.property.count.mockResolvedValue(0);
    mockedPrisma.propertyTypeDefinition.findFirst.mockResolvedValue(null);
    mockedPrisma.savedProperty.findUnique.mockResolvedValue(null);

    await expect(
      getPublicPropertyDetailBySlug("paused-villa-pune", {
        actor: GUEST_ACTOR,
        allowDraftPreview: false,
      })
    ).rejects.toThrow(PropertyNotFoundError);

    // Also verify private preview works ONLY for owning user, not random buyer
    await expect(
      getPublicPropertyDetailBySlug("paused-villa-pune", {
        actor: buyerActor,
        allowDraftPreview: true,
      })
    ).rejects.toThrow(PropertyNotFoundError);

    const ownerPreviewResult = await getPublicPropertyDetailBySlug(
      "paused-villa-pune",
      {
        actor: ownerActor,
        allowDraftPreview: true,
      }
    );
    expect(ownerPreviewResult).not.toBeNull();
    expect(ownerPreviewResult.isPreviewMode).toBe(true);
    // And public DTO never includes privateAddress string anywhere in serialized JSON!
    expect(JSON.stringify(ownerPreviewResult)).not.toContain("SECRET PRIVATE STREET");

    // Optimistic lock mismatch on PATCH -> 409 Conflict
    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: ownerActor.userId,
      fullName: "Rohan Sharma",
      roles: ["OWNER"],
      status: "ACTIVE",
      deletedAt: null,
      memberships: [],
    });
    mockedPrisma.property.findUnique.mockResolvedValue({
      id: "cm000000000000000000prp",
      ownerId: ownerActor.userId,
      listedById: ownerActor.userId,
      organizationId: null,
      deletedAt: null,
      status: "DRAFT",
      version: 5,
      media: [],
    });
    const staleVersionRes = await patchAccountPropRoute(
      new Request("http://localhost:3000/api/account/properties/cm000000000000000000prp", {
        method: "PATCH",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          mode: "DRAFT",
          expectedVersion: 3,
          listingPurposeCode: "BUY",
          categoryDefinitionId: "cm000000000000000000cat",
          propertyTypeDefinitionId: "cm000000000000000000pt1",
          cityId: "cm000000000000000000cty",
          localityId: "cm000000000000000000loc",
          price: 15_000_000,
          possessionStatus: "READY_TO_MOVE",
        }),
      }),
      { params: Promise.resolve({ id: "cm000000000000000000prp" }) }
    );
    expect(staleVersionRes.status).toBe(409);
  });

  it("Test K & L (Admin Posting Settings & Post Property CMS): saves operational settings & validates POST_PROPERTY_CONFIG CMS schema", async () => {
    // 1. Standard ADMIN cannot alter system-wide moderation bypass (403); SUPER_ADMIN succeeds (200)
    mockedGetCurrentActor.mockResolvedValue(adminActor);
    const nonSuperRes = await adminSettingsPutRoute(
      new Request("http://localhost:3000/api/admin/properties/settings", {
        method: "PUT",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({}),
      })
    );
    expect(nonSuperRes.status).toBe(403);

    mockedGetCurrentActor.mockResolvedValue(superAdminActor);
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        propertyPostingSettings: {
          findUnique: vi.fn().mockResolvedValue(null),
          upsert: vi.fn().mockResolvedValue({
            id: "default",
            maxImages: 12,
            maxFloorPlans: 3,
            maxVideos: 1,
            maxBrochures: 2,
            maxImageSizeMb: 6,
            maxVideoSizeMb: 40,
            maxDocumentSizeMb: 8,
            requireCoverImage: true,
            requireModeration: true,
            reReviewOnCriticalEdit: true,
            allowPausePublished: true,
            allowedPurposes: ["BUY", "RENT"],
            allowedRoles: ["OWNER", "BROKER", "BUILDER"],
            submissionGuidance: "Keep exterior photos bright and accurate.",
          }),
        },
        auditLog: { create: vi.fn() },
      })
    );

    const putSettingsRes = await adminSettingsPutRoute(
      new Request("http://localhost:3000/api/admin/properties/settings", {
        method: "PUT",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          maxImages: 12,
          maxFloorPlans: 3,
          maxVideos: 1,
          maxBrochures: 2,
          maxImageSizeMb: 6,
          maxVideoSizeMb: 40,
          maxDocumentSizeMb: 8,
          requireCoverImage: true,
          requireModeration: true,
          reReviewOnCriticalEdit: true,
          allowPausePublished: true,
          allowedPurposes: ["BUY", "RENT"],
          allowedRoles: ["OWNER", "BROKER", "BUILDER"],
          submissionGuidance: "Keep exterior photos bright and accurate.",
        }),
      })
    );
    expect(putSettingsRes.status).toBe(200);
    const savedSettings = await putSettingsRes.json();
    expect(savedSettings.maxImages).toBe(12);
    expect(savedSettings.allowedPurposes).toEqual(["BUY", "RENT"]);

    // 2. Validates POST_PROPERTY_CONFIG CMS section schema & resolves published snapshot
    const sectionParse = cmsSectionSchema.safeParse({
      key: "post-property-config",
      type: "POST_PROPERTY_CONFIG",
      heading: "Post Your Property",
      sortOrder: 0,
      isEnabled: true,
      payload: DEFAULT_POST_PROPERTY_CMS_CONFIG,
    });
    expect(sectionParse.success).toBe(true);

    mockedPrisma.cmsPage.findFirst.mockResolvedValue({
      publishedContent: {
        slug: "post-property-guide",
        title: "Post Property Guide",
        summary: "Managed posting wizard instructions",
        seoTitle: null,
        seoDescription: null,
        canonicalUrl: null,
        noIndex: false,
        sections: [
          {
            key: "post-property-config",
            type: "POST_PROPERTY_CONFIG",
            heading: "Post Your Property",
            sortOrder: 0,
            isEnabled: true,
            assetId: null,
            payload: {
              ...DEFAULT_POST_PROPERTY_CMS_CONFIG,
              pageTitle: "Custom CMS Title — List Free Property Today",
              ctaButtonLabel: "Send to BhumiSetu Review",
            },
          },
          {
            key: "post-property-faqs",
            type: "FAQ",
            heading: "Posting FAQs",
            sortOrder: 1,
            isEnabled: true,
            assetId: null,
            payload: {
              items: [
                {
                  question: "How long does moderation review take?",
                  answer: "Listings are reviewed for quality before going live.",
                },
              ],
            },
          },
        ],
      },
      publishedVersion: 2,
      publishedAt: new Date(),
    });

    const cmsResult = await getPublishedPostPropertyCmsConfig();
    expect(cmsResult.config.pageTitle).toBe("Custom CMS Title — List Free Property Today");
    expect(cmsResult.config.ctaButtonLabel).toBe("Send to BhumiSetu Review");
    expect(cmsResult.faqs).toHaveLength(1);
  });
});
