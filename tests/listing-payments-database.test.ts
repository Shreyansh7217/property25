import { grantListingPeriods, activateListingPeriod, listingPeriodState, refundListingPeriods } from "@/modules/listing-payments/periods";
import { ListingPeriod } from "@/modules/listing-payments/models";
// @vitest-environment node
import {
  sendPhoneOtp,
  checkPhoneOtp,
  canReadRestrictedProperty,
  saveViewerPhone,
} from "@/modules/accounts/phone";
import {
  PhoneChallenge,
  UserProspect,
  UserInterest,
} from "@/modules/accounts/models";
import {
  capturePotentialLead,
  recordUserInterest,
  adminProspects,
} from "@/modules/accounts/leads";
import {
  registerAccount,
  authenticateWithFirebaseGoogle,
} from "@/modules/auth/identity-service";
import { getAccountDestination } from "@/modules/auth/destination";
import {
  approveDefaultBrokerAccess,
  approveExistingBrokerAccounts,
} from "@/modules/auth/broker-access";
import { updateOwnProfile } from "@/modules/auth/account-service";
import { profileUpdateSchema } from "@/validations/auth";
import { applyForBrokerAccess } from "@/modules/auth/broker-onboarding";
import {
  restrictPropertyDetail,
  readProtectedPropertyMedia,
  getRestrictedPropertyLocations,
} from "@/modules/property-access/service";
import type { PropertyDetailDto } from "@/types/property-detail";
import { decideBusinessVerification } from "@/modules/admin/users-service";
import {
  OwnerEntitlement,
  OwnerEntitlementEvent,
  ownerEntitlementModels,
} from "@/modules/listing-payments/models";
import {
  assertOwnerSubmission,
  releaseOwnerEntitlement,
} from "@/modules/listing-payments/owner-entitlement";
import { listingDocumentation } from "@/modules/listing-payments/documentation";
import { manageListingPricing } from "@/modules/listing-payments/admin";
import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
const fakeGateway = vi.hoisted(() => ({
  orders: { create: vi.fn(), fetch: vi.fn(), fetchPayments: vi.fn() },
  payments: { fetch: vi.fn() },
}));
vi.mock("razorpay", () => ({
  default: class {
    orders = fakeGateway.orders;
    payments = fakeGateway.payments;
  },
}));
vi.mock("@/modules/features/service", () => ({
  isFeatureEnabledServer: vi.fn(async () => true),
}));
// Full posting validation is covered by property-posting.test.ts; these fixtures
// isolate payment persistence, allocation, and transaction behavior.
const posting = vi.hoisted(() => ({
  getEditablePropertyDraft: vi.fn(),
  saveOrSubmitPropertyListing: vi.fn(),
}));
vi.mock("@/modules/properties/posting-service", () => posting);
import {
  ListingItem,
  ListingOrder,
  ListingPayment,
  ListingWebhookEvent,
  listingModels,
} from "@/modules/listing-payments/models";
import {
  assertPaidBrokerSubmission,
  createListingOrder,
  getListingPayment,
  getListingEntitlement,
  initializeListingPayments,
  processListingWebhook,
  reconcileListingOrder,
  saveListingBatch,
  submitPaidListings,
  verifyListingPayment,
} from "@/modules/listing-payments/service";
import { computeHmacSha256Hex } from "@/modules/billing/razorpay-adapter";
import {
  withMongoTransaction,
  invalidateMongooseAdapterCache,
} from "@/lib/db/mongoose-adapter";
import { prisma } from "@/lib/db/client";
import { getMongooseModel } from "@/models/registry";
import type { AuthorizationActor } from "@/lib/auth/session";
let replica: MongoMemoryReplSet;
const broker: AuthorizationActor = {
  userId: "broker-a",
  isAuthenticated: true,
  roles: ["BROKER"],
  organizations: [],
  activeRole: "BROKER",
};
const other: AuthorizationActor = { ...broker, userId: "broker-b" };
const propertyId = "cm12345678901234567890123";
const gatewayOrder = {
  id: "order_test123",
  amount: 2500,
  amount_paid: 2500,
  currency: "INR",
  status: "paid",
};
const gatewayPayment = {
  id: "pay_test123",
  order_id: "order_test123",
  amount: 2500,
  currency: "INR",
  status: "captured",
  captured: true,
  method: "upi",
  amount_refunded: 0,
  created_at: 1700000000,
};
async function seedOrder() {
  await prisma.property.upsert({where:{id:propertyId},create:{id:propertyId,ownerId:broker.userId,status:"DRAFT"},update:{ownerId:broker.userId,status:"DRAFT",publishedAt:null,expiresAt:null}});
  const order = await ListingOrder.create({
    brokerId: broker.userId!,
    batchId: crypto.randomUUID(),
    propertyIds: [propertyId],
    keyId: "rzp_test_property25",
    unitAmountPaise: 2500,
    subtotalPaise: 2500,
    taxPaise: 0,
    totalPaise: 2500,
    taxLabel: "No additional tax",
    razorpayOrderId: gatewayOrder.id,
    status: "PENDING",
  });
  await ListingItem.create({
    orderId: order._id,
    propertyId,
    brokerId: broker.userId!,
    feePaise: 2500,
  });
  return order;
}
beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: { version: "8.0.16" },
    instanceOpts: [{ storageEngine: "wiredTiger" }],
  });
  vi.stubEnv("MONGODB_URI", replica.getUri());
  vi.stubEnv("MONGODB_DB_NAME", "property25_listing_tests");
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_property25");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "test-key-secret");
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "test-webhook-secret");
  await initializeListingPayments();
  // Collections must exist before a transaction first writes them.
  await prisma.auditLog.count();
  await mongoose.connection.db!.createCollection("audit_logs").catch(() => {});
  await mongoose.connection
    .db!.createCollection("notifications")
    .catch(() => {});
}, 180000);
afterAll(async () => {
  await mongoose.disconnect();
  if (replica) await replica.stop();
  vi.unstubAllEnvs();
});
beforeEach(async () => {
  vi.stubEnv("SMS_PROVIDER","TWILIO");
  for (const model of [...listingModels, ...ownerEntitlementModels])
    await mongoose.connection
      .db!.collection(model.collection.name)
      .deleteMany({});
  await mongoose.connection.db!.collection("audit_logs").deleteMany({});
  await mongoose.connection.db!.collection("notifications").deleteMany({});
  invalidateMongooseAdapterCache();
  vi.clearAllMocks();
  fakeGateway.orders.fetch.mockResolvedValue(gatewayOrder);
  fakeGateway.payments.fetch.mockResolvedValue(gatewayPayment);
  fakeGateway.orders.fetchPayments.mockResolvedValue({
    items: [gatewayPayment],
  });
  posting.getEditablePropertyDraft.mockImplementation(
    async (actor: AuthorizationActor, id: string) => {
      if (actor.userId !== broker.userId)
        throw new Error("Unauthorized property");
      return {
        id,
        status: "DRAFT",
        version: 1,
        title: "Valid property title",
        description: "A complete property description for moderation.",
        propertyTypeDefinitionId: propertyId,
        cityId: propertyId,
        localityId: propertyId,
        listingPurposeCode: "BUY",
        price: 100000,
        privateAddress: "Valid private address",
        media: [
          {
            url: "/images/property.jpg",
            mediaType: "IMAGE",
            sortOrder: 0,
            isPrimary: true,
          },
        ],
        dynamicAttributes: {},
        amenityIds: [],
      };
    },
  );
  posting.saveOrSubmitPropertyListing.mockResolvedValue({
    id: propertyId,
    status: "PENDING_MODERATION",
  });
});
describe("account verification and lead privacy integration", () => {
  it("approves existing pending brokers once while preserving account holds and owner conflicts", async () => {
    async function seed(
      id: string,
      verificationStatus:
        "PENDING_REVIEW" | "NOT_SUBMITTED" | "REJECTED" | "SUSPENDED",
      status: "ACTIVE" | "SUSPENDED" = "ACTIVE",
      owner = false,
    ) {
      await prisma.user.create({
        data: {
          id,
          fullName: id,
          email: `${id}@example.test`,
          status,
          emailVerifiedAt: new Date(),
          roles: owner ? ["BUYER", "OWNER"] : ["BUYER"],
        },
      });
      await prisma.userProfile.create({
        data: { userId: id, accountType: owner ? "OWNER" : "BROKER" },
      });
      await prisma.brokerProfile.create({
        data: {
          userId: id,
          agencyName: "Original agency",
          city: "Delhi",
          businessPhone: "+919870000001",
        },
      });
      await prisma.roleAssignment.create({
        data: { userId: id, role: "BUYER", status: "ACTIVE" },
      });
      await prisma.roleAssignment.create({
        data: { userId: id, role: "BROKER", status: "PENDING_REVIEW" },
      });
      if (owner)
        await prisma.roleAssignment.create({
          data: { userId: id, role: "OWNER", status: "ACTIVE" },
        });
      await prisma.businessVerification.create({
        data: {
          userId: id,
          type: "BROKER",
          status: verificationStatus,
          decisionReason:
            verificationStatus === "REJECTED"
              ? "Existing administrative restriction"
              : null,
        },
      });
    }
    await seed("auto-legacy", "PENDING_REVIEW");
    await seed("auto-rejected", "REJECTED");
    await seed("auto-suspended", "SUSPENDED");
    await seed("auto-account-hold", "NOT_SUBMITTED", "SUSPENDED");
    await seed("auto-owner-conflict", "PENDING_REVIEW", "ACTIVE", true);
    await prisma.authenticationSession.create({
      data: {
        userId: "auto-legacy",
        tokenHash: "legacy-default-broker-session",
        activeRole: "BUYER",
        expiresAt: new Date(Date.now() + 600000),
      },
    });
    const preview = await approveExistingBrokerAccounts();
    expect(preview.applied).toBe(false);
    expect(
      (
        await prisma.businessVerification.findUnique({
          where: { userId_type: { userId: "auto-legacy", type: "BROKER" } },
        })
      )?.status,
    ).toBe("PENDING_REVIEW");
    const result = await approveExistingBrokerAccounts(true);
    expect(result.approved).toBeGreaterThan(0);
    expect(
      (await prisma.user.findUnique({ where: { id: "auto-legacy" } }))?.roles,
    ).toContain("BROKER");
    expect(
      (
        await prisma.authenticationSession.findFirst({
          where: { userId: "auto-legacy" },
        })
      )?.activeRole,
    ).toBe("BROKER");
    const verification = await prisma.businessVerification.findUniqueOrThrow({
      where: { userId_type: { userId: "auto-legacy", type: "BROKER" } },
    });
    await approveExistingBrokerAccounts(true);
    expect(
      await prisma.auditLog.count({
        where: {
          action: "broker.access.automatically_approved",
          entityId: verification.id,
        },
      }),
    ).toBe(1);
    for (const id of [
      "auto-rejected",
      "auto-suspended",
      "auto-account-hold",
      "auto-owner-conflict",
    ])
      expect(
        (
          await prisma.roleAssignment.findUnique({
            where: { userId_role: { userId: id, role: "BROKER" } },
          })
        )?.status,
      ).toBe("PENDING_REVIEW");
    const actor: AuthorizationActor = {
      userId: "auto-legacy",
      roles: ["BUYER", "BROKER"],
      activeRole: "BROKER",
      isAuthenticated: true,
      organizations: [],
    };
    await updateOwnProfile(
      actor,
      profileUpdateSchema.parse({
        fullName: "Updated broker",
        agencyName: "Updated agency",
        brokerCity: "Mumbai",
        businessPhone: "9870000001",
      }),
    );
    expect(
      (
        await prisma.roleAssignment.findUnique({
          where: { userId_role: { userId: "auto-legacy", role: "BROKER" } },
        })
      )?.status,
    ).toBe("ACTIVE");
    expect(
      (
        await prisma.authenticationSession.findFirst({
          where: { userId: "auto-legacy" },
        })
      )?.revokedAt,
    ).toBeNull();
  });
  it("requires explicit Google account intent, preserves linked accounts and enforces the phone return path", async () => {
    await expect(
      authenticateWithFirebaseGoogle({
        email: "google-intent@example.test",
        rememberMe: true,
      }),
    ).rejects.toMatchObject({ code: "ACCOUNT_TYPE_REQUIRED" });
    expect(
      await prisma.user.count({
        where: { email: "google-intent@example.test" },
      }),
    ).toBe(0);
    const first = await authenticateWithFirebaseGoogle({
      email: "google-intent@example.test",
      fullName: "Google Owner",
      accountType: "OWNER",
      termsAccepted: true,
      rememberMe: true,
    });
    expect(first.roles).toContain("OWNER");
    const linked = await authenticateWithFirebaseGoogle({
      email: "google-intent@example.test",
      accountType: "BROKER",
      rememberMe: true,
    });
    expect(linked.userId).toBe(first.userId);
    expect(linked.roles).toContain("OWNER");
    expect(linked.roles).not.toContain("BROKER");
    expect(
      await prisma.user.count({
        where: { email: "google-intent@example.test" },
      }),
    ).toBe(1);
    expect(
      await getAccountDestination(
        {
          userId: first.userId,
          isAuthenticated: true,
          roles: first.roles,
          activeRole: first.activeRole,
          organizations: [],
        },
        "/property/google-return",
      ),
    ).toBe("/complete-profile?next=%2Fproperty%2Fgoogle-return");
    const pending = await authenticateWithFirebaseGoogle({
      email: "google-broker@example.test",
      fullName: "Google Broker",
      accountType: "BROKER",
      termsAccepted: true,
      rememberMe: true,
    });
    expect(pending.roles).toContain("BROKER");
    expect(
      await getAccountDestination({
        userId: pending.userId,
        isAuthenticated: true,
        roles: pending.roles,
        activeRole: pending.activeRole,
        organizations: [],
      }),
    ).toBe("/dashboard/broker");
  });
  const visitor: AuthorizationActor = {
    userId: "phone-user",
    roles: ["BUYER"],
    isAuthenticated: true,
    organizations: [],
    activeRole: "BUYER",
  };
  async function visitorUser() {
    await prisma.user.upsert({
      where: { id: visitor.userId! },
      create: {
        id: visitor.userId!,
        fullName: "Phone Test",
        email: "phone@example.test",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
      update: { phone: null, phoneVerifiedAt: null, status:"ACTIVE" },
    });
    await PhoneChallenge.deleteMany({});
  }
  it("never unlocks protected property access before provider-approved OTP", async () => {
    await visitorUser();
    vi.stubEnv("TWILIO_ACCOUNT_SID", "ACtest");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "test-secret");
    vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "VAtest");
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sid: "VEtest", status: "pending" })),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sid: "VEtest", status: "pending" })),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sid: "VEtest", status: "approved" })),
      );
    expect(await canReadRestrictedProperty(visitor)).toBe(false);
    await sendPhoneOtp(visitor, { phone: "9876543210" });
    await expect(checkPhoneOtp(visitor, { code: "111111" })).rejects.toThrow(
      "incorrect",
    );
    expect(await canReadRestrictedProperty(visitor)).toBe(false);
    await checkPhoneOtp(visitor, { code: "222222" });
    expect(await canReadRestrictedProperty(visitor)).toBe(true);
    expect((await UserProspect.findById(visitor.userId))?.phone).toBe(
      "+919876543210",
    );
    const saved = await PhoneChallenge.findById(visitor.userId).lean();
    expect(JSON.stringify(saved)).not.toContain("222222");
    await expect(checkPhoneOtp(visitor, { code: "222222" })).rejects.toThrow();
    request.mockRestore();
  });
  it("fails closed when OTP credentials are missing without changing phone verification", async () => {
    await visitorUser();
    vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "");
    await expect(
      sendPhoneOtp(visitor, { phone: "9876543211" }),
    ).rejects.toThrow("temporarily unavailable");
    expect(await canReadRestrictedProperty(visitor)).toBe(false);
  });
  it("observes authorization changes made outside the adapter without stale verification caches", async () => {
    await visitorUser();
    expect(await canReadRestrictedProperty(visitor)).toBe(false);
    await getMongooseModel("User").updateOne(
      { _id: visitor.userId },
      { $set: { phone: "+919876543209", phoneVerifiedAt: new Date() } },
    );
    expect(await canReadRestrictedProperty(visitor)).toBe(true);
    await getMongooseModel("User").updateOne(
      { _id: visitor.userId },
      { $set: { phoneVerifiedAt: null } },
    );
    expect(await canReadRestrictedProperty(visitor)).toBe(true);
    await getMongooseModel("User").updateOne({_id:visitor.userId},{$set:{status:"SUSPENDED"}});
    expect(await canReadRestrictedProperty(visitor)).toBe(false);
  });
  it("expires challenges, enforces five attempts and one-minute resend limits", async () => {
    await visitorUser();
    vi.stubEnv("TWILIO_ACCOUNT_SID", "ACtest");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "test-secret");
    vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "VAtest");
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ sid: "VEexpiry", status: "pending" })),
      );
    await sendPhoneOtp(visitor, { phone: "9876543201" });
    await expect(
      sendPhoneOtp(visitor, { phone: "9876543201" }),
    ).rejects.toThrow("one minute");
    await PhoneChallenge.updateOne(
      { _id: visitor.userId },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
    await expect(checkPhoneOtp(visitor, { code: "123456" })).rejects.toThrow(
      "new verification code",
    );
    await PhoneChallenge.updateOne(
      { _id: visitor.userId },
      { $set: { expiresAt: new Date(Date.now() + 600000), attempts: 5 } },
    );
    await expect(checkPhoneOtp(visitor, { code: "123456" })).rejects.toThrow(
      "new verification code",
    );
    expect(await canReadRestrictedProperty(visitor)).toBe(false);
    request.mockRestore();
  });
  it("blocks duplicate phone claims without issuing an OTP", async () => {
    await visitorUser();
    await prisma.user.create({
      data: {
        id: "duplicate-phone-account",
        email: "duplicate-phone@example.test",
        fullName: "Existing Phone",
        phone: "+919876543202",
        phoneVerifiedAt: new Date(),
        status: "ACTIVE",
      },
    });
    await expect(
      sendPhoneOtp(visitor, { phone: "9876543202" }),
    ).rejects.toThrow("already linked");
    expect(await PhoneChallenge.countDocuments({ _id: visitor.userId! })).toBe(
      0,
    );
  });
  it("redacts photo URLs, addresses and coordinates for guests and accounts without mobile details", async () => {
    await visitorUser();
    const media = {
      id: "private-media",
      url: "https://private.example/original.jpg",
    };
    const detail = {
      id: "redacted-property",
      media: [media],
      categorizedMedia: {
        photos: [media],
        floorPlans: [],
        videos: [],
        virtualTours: [],
        brochures: [],
        photoCategories: [],
        totalCount: 1,
      },
      location: {
        city: "Delhi",
        locality: "General locality",
        latitude: 28.123456,
        longitude: 77.123456,
        hasCoordinates: true,
        exactAddress: "Private unit 42",
      },
      dynamicAttributeSections: [
        {
          fields: [
            { key: "street_address", value: "Private unit 42" },
            { key: "bedrooms", value: 2 },
          ],
        },
      ],
    } as unknown as PropertyDetailDto;
    for (const actor of [null, visitor]) {
      const result = await restrictPropertyDetail(
        detail,
        actor,
        "Private unit 42",
      );
      expect(result.media).toEqual([]);
      expect(result.location.latitude).toBeNull();
      expect(result.location.exactAddress).toBeNull();
      expect(JSON.stringify(result)).not.toMatch(
        /original.jpg|28.123456|77.123456|Private unit 42/,
      );
      expect(result.location.city).toBe("Delhi");
    }
    await prisma.user.update({
      where: { id: visitor.userId! },
      data: { phone: "+919876543203", phoneVerifiedAt: null },
    });
    const allowed = await restrictPropertyDetail(
      detail,
      visitor,
      "Private unit 42",
    );
    expect(allowed.media[0]?.url).toBe("/api/property-media/private-media");
    expect(allowed.location.exactAddress).toBe("Private unit 42");
    expect(JSON.stringify(allowed)).not.toContain("private.example");
  });
  it("gates direct media and map coordinates, permits verified readers and authorized admins", async () => {
    await visitorUser();
    await prisma.user.create({
      data: {
        id: "property-advertiser",
        fullName: "Property Advertiser",
        email: "property-advertiser@example.test",
        status: "ACTIVE",
      },
    });
    const location = await prisma.location.create({
      data: {
        city: "Delhi",
        state: "Delhi",
        locality: "General locality",
        latitude: 28.444444,
        longitude: 77.444444,
      },
    });
    const property = await prisma.property.create({
      data: {
        id: "protected-property",
        ownerId: "property-advertiser",
        status: "ACTIVE",
        locationId: location.id,
      },
    });
    const media = await prisma.propertyMedia.create({
      data: {
        propertyId: property.id,
        url: "/images/categories/residential-apartments.jpg",
        mediaType: "IMAGE",
        moderationStatus: "APPROVED",
      },
    });
    const guest: AuthorizationActor = {
      userId: null,
      isAuthenticated: false,
      roles: ["GUEST"],
      activeRole: null,
      organizations: [],
    };
    for (const actor of [guest, visitor]) {
      await expect(readProtectedPropertyMedia(actor, media.id)).rejects.toThrow(
        "complete your mobile details",
      );
      await expect(
        getRestrictedPropertyLocations(actor, [property.id]),
      ).rejects.toThrow("complete your mobile details");
    }
    await prisma.user.update({
      where: { id: visitor.userId! },
      data: { phone: "+919876543204", phoneVerifiedAt: null },
    });
    expect(
      (await readProtectedPropertyMedia(visitor, media.id)).bytes.length,
    ).toBeGreaterThan(0);
    expect(
      await getRestrictedPropertyLocations(visitor, [property.id]),
    ).toEqual([{ id: property.id, latitude: 28.444444, longitude: 77.444444 }]);
    const admin: AuthorizationActor = {
      ...visitor,
      userId: "media-admin",
      roles: ["SUPER_ADMIN"],
      activeRole: "SUPER_ADMIN",
    };
    expect(
      (await readProtectedPropertyMedia(admin, media.id)).bytes.length,
    ).toBeGreaterThan(0);
    await prisma.property.update({
      where: { id: property.id },
      data: { status: "DRAFT" },
    });
    await expect(readProtectedPropertyMedia(visitor, media.id)).rejects.toThrow(
      "unavailable",
    );
    expect(
      await getRestrictedPropertyLocations(visitor, [property.id]),
    ).toEqual([]);
  });
  it("upserts one potential lead and deduplicates viewing activity without notifying advertisers", async () => {
    await visitorUser();
    await capturePotentialLead(visitor.userId!, "google", true);
    await capturePotentialLead(visitor.userId!, "password", true);
    expect(await UserProspect.countDocuments({ _id: visitor.userId! })).toBe(1);
    expect((await UserProspect.findById(visitor.userId))?.status).toBe("NEW");
    await prisma.property.create({
      data: { id: "lead-property", ownerId: "advertiser", status: "ACTIVE" },
    });
    await recordUserInterest(visitor.userId!, {
      event: "PROPERTY_OPENED",
      propertyId: "lead-property",
    });
    await recordUserInterest(visitor.userId!, {
      event: "PROPERTY_OPENED",
      propertyId: "lead-property",
    });
    expect(
      await UserInterest.countDocuments({
        userId: visitor.userId,
        propertyId: "lead-property",
      }),
    ).toBe(1);
    expect(
      await prisma.notification.count({ where: { userId: "advertiser" } }),
    ).toBe(0);
    await expect(
      adminProspects(visitor, new URLSearchParams()),
    ).rejects.toThrow();
    const admin: AuthorizationActor = {
      ...visitor,
      roles: ["SUPER_ADMIN"],
      activeRole: "SUPER_ADMIN",
    };
    expect(
      (
        await adminProspects(
          admin,
          new URLSearchParams({ q: "[invalid-regex" }),
        )
      ).total,
    ).toBe(0);
  });
  it("approves password broker registrations by default and refreshes legacy sessions idempotently", async () => {
    const result = await registerAccount({
      accountType: "BROKER",
      fullName: "Broker Approval Fixture",
      email: "approval@example.test",
      phone: "9876543212",
      password: "valid-test-password-123",
      confirmPassword: "valid-test-password-123",
      preferredCity: "",
      agencyName: "Fixture Agency",
      brokerCity: "Delhi",
      businessEmail: "",
      businessPhone: undefined,
      reraRegistrationNo: "",
      companyName: "",
      authorizedRepresentative: "",
      registeredBusinessName: "",
      operatingCities: [],
      termsAccepted: true,
    });
    expect(result.accountType).toBe("BROKER");
    const user = await prisma.user.findFirstOrThrow({
      where: { email: "approval@example.test" },
    });
    const application = await prisma.businessVerification.findUniqueOrThrow({
      where: { userId_type: { userId: user.id, type: "BROKER" } },
    });
    expect(application.status).toBe("VERIFIED");
    expect(user.roles).toContain("BROKER");
    expect(user.status).toBe("PENDING_VERIFICATION");
    await prisma.authenticationSession.create({
      data: {
        userId: user.id,
        tokenHash: "approval-session-hash",
        activeRole: "BUYER",
        expiresAt: new Date(Date.now() + 600000),
      },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { roles: ["BUYER"] },
    });
    await prisma.roleAssignment.update({
      where: { userId_role: { userId: user.id, role: "BROKER" } },
      data: { status: "PENDING_REVIEW" },
    });
    await prisma.businessVerification.update({
      where: { id: application.id },
      data: { status: "PENDING_REVIEW" },
    });
    await prisma.$transaction((tx) =>
      approveDefaultBrokerAccess(tx, user.id, "integration_test"),
    );
    await prisma.$transaction((tx) =>
      approveDefaultBrokerAccess(tx, user.id, "integration_test_retry"),
    );
    expect(
      await prisma.auditLog.count({
        where: {
          entityId: application.id,
          action: "broker.access.automatically_approved",
        },
      }),
    ).toBe(1);
    expect(
      (
        await prisma.roleAssignment.findUnique({
          where: { userId_role: { userId: user.id, role: "BROKER" } },
        })
      )?.status,
    ).toBe("ACTIVE");
    expect(
      (await prisma.user.findUnique({ where: { id: user.id } }))?.roles,
    ).toContain("BROKER");
    expect(
      (
        await prisma.authenticationSession.findFirst({
          where: { userId: user.id },
        })
      )?.activeRole,
    ).toBe("BROKER");
  });
  it("preserves explicit administrator restrictions when broker onboarding is retried", async () => {
    await registerAccount({
      accountType: "BROKER",
      fullName: "Rejected Broker",
      preferredCity: "",
      agencyName: "",
      reraRegistrationNo: "",
      companyName: "",
      authorizedRepresentative: "",
      registeredBusinessName: "",
      operatingCities: [],
      email: "reapply@example.test",
      phone: "9876543205",
      password: "valid-test-password-123",
      confirmPassword: "valid-test-password-123",
      brokerCity: "Delhi",
      termsAccepted: true,
    });
    const user = await prisma.user.findFirstOrThrow({
      where: { email: "reapply@example.test" },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { status: "ACTIVE", emailVerifiedAt: new Date() },
    });
    const application = await prisma.businessVerification.findUniqueOrThrow({
      where: { userId_type: { userId: user.id, type: "BROKER" } },
    });
    await prisma.businessVerification.update({
      where: { id: application.id },
      data: { status: "PENDING_REVIEW" },
    });
    const actor: AuthorizationActor = {
      userId: user.id,
      isAuthenticated: true,
      roles: ["BUYER"],
      activeRole: "BUYER",
      organizations: [],
    };
    const admin: AuthorizationActor = {
      ...actor,
      userId: "independent-admin",
      roles: ["SUPER_ADMIN"],
      activeRole: "SUPER_ADMIN",
    };
    await expect(
      decideBusinessVerification(
        { ...admin, userId: user.id },
        application.id,
        "VERIFIED",
        "",
      ),
    ).rejects.toThrow();
    await decideBusinessVerification(
      admin,
      application.id,
      "REJECTED",
      "Correct the agency details.",
    );
    expect(
      (
        await prisma.businessVerification.findUnique({
          where: { id: application.id },
        })
      )?.decisionReason,
    ).toBe("Correct the agency details.");
    await expect(
      applyForBrokerAccess(actor, {
        agencyName: "Corrected Agency",
        city: "Delhi",
        businessPhone: "9876543205",
      }),
    ).rejects.toThrow("restricted");
    const corrected = await prisma.businessVerification.findUniqueOrThrow({
      where: { id: application.id },
    });
    expect(corrected.status).toBe("REJECTED");
    expect(
      await prisma.businessVerification.count({
        where: { userId: user.id, type: "BROKER" },
      }),
    ).toBe(1);
    expect(
      (
        await prisma.roleAssignment.findUnique({
          where: { userId_role: { userId: user.id, role: "BROKER" } },
        })
      )?.status,
    ).toBe("REVOKED");
  });
});
describe("Self Owner paid listing period", () => {
  const owner: AuthorizationActor = {
    userId: "owner-a",
    roles: ["OWNER"],
    isAuthenticated: true,
    activeRole: "OWNER",
    organizations: [],
  };
  const propertyB = "cm12345678901234567890124";
  async function seed() {
    await prisma.property.create({
      data: {
        id: propertyId,
        ownerId: owner.userId,
        status: "DRAFT",
        listingPurposeCode: "BUY",
        version: 1,
      },
    });
    await prisma.property.create({
      data: {
        id: propertyB,
        ownerId: owner.userId,
        status: "DRAFT",
        listingPurposeCode: "RENT",
        version: 1,
      },
    });
    await ListingPeriod.create({orderId:"paid-owner-order",propertyId,accountType:"OWNER",status:"READY"});
    await OwnerEntitlement.create({
      _id: owner.userId!,
      orderId: "paid-owner-order",
      paymentId: "owner-payment",
      amountPaise: 10000,
      status: "AVAILABLE",
    });
  }
  it("uses the existing commercial lease purpose for owner rent listings", async () => {
    await seed();
    await prisma.property.update({
      where: { id: propertyId },
      data: { listingPurposeCode: "LEASE", category: "COMMERCIAL" },
    });
    await withMongoTransaction(() => assertOwnerSubmission(owner, propertyId));
    expect(
      (await OwnerEntitlement.findById(owner.userId))?.currentPropertyId,
    ).toBe(propertyId);
  });
  it("atomically reserves only one of two concurrent submissions", async () => {
    await seed();
    await ListingPeriod.create({orderId:"other-paid-owner-order",propertyId:propertyB,accountType:"OWNER",status:"READY"});
    const results = await Promise.allSettled([
      withMongoTransaction(() => assertOwnerSubmission(owner, propertyId)),
      withMongoTransaction(() => assertOwnerSubmission(owner, propertyB)),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await OwnerEntitlement.countDocuments({ status: "ALLOCATED" })).toBe(
      1,
    );
  });
  it.each(["REJECTED", "SOLD", "RENTED", "ARCHIVED"])(
    "releases the slot after %s but requires payment for a different property",
    async (status) => {
      await seed();
      await withMongoTransaction(() =>
        assertOwnerSubmission(owner, propertyId),
      );
      await withMongoTransaction(async () => {
        await prisma.property.update({
          where: { id: propertyId },
          data: { status },
        });
        await releaseOwnerEntitlement(propertyId, status, 2);
        await releaseOwnerEntitlement(propertyId, status, 2);
      });
      expect((await OwnerEntitlement.findById(owner.userId))?.status).toBe(
        "AVAILABLE",
      );
      expect(
        await OwnerEntitlementEvent.countDocuments({
          action: `RELEASED_${status}`,
        }),
      ).toBe(1);
      await expect(withMongoTransaction(() => assertOwnerSubmission(owner, propertyB))).rejects.toThrow("listing payment");
      expect((await OwnerEntitlement.findById(owner.userId))?.currentPropertyId).toBeNull();
    },
  );
  it("does not allocate a slot for draft saves and rejects unpaid submissions", async () => {
    await prisma.property.create({
      data: {
        id: propertyId,
        ownerId: owner.userId,
        status: "DRAFT",
        listingPurposeCode: "BUY",
      },
    });
    await expect(assertOwnerSubmission(owner, propertyId)).rejects.toThrow(
      "listing payment",
    );
    expect(await OwnerEntitlement.countDocuments()).toBe(0);
  });
  it("rejects another owner's property", async () => {
    await seed();
    await prisma.property.update({
      where: { id: propertyId },
      data: { ownerId: "other-owner" },
    });
    await expect(
      withMongoTransaction(() => assertOwnerSubmission(owner, propertyId)),
    ).rejects.toThrow("own property");
    expect((await OwnerEntitlement.findById(owner.userId))?.status).toBe(
      "AVAILABLE",
    );
  });
  it("grants exactly one owner entitlement only after a matching ₹99 capture", async () => {
    await prisma.property.upsert({where:{id:propertyId},create:{id:propertyId,ownerId:owner.userId,status:"DRAFT"},update:{ownerId:owner.userId,status:"DRAFT",publishedAt:null,expiresAt:null}});
    const order = await ListingOrder.create({
      brokerId: owner.userId!,
      batchId: crypto.randomUUID(),
      accountType: "OWNER",
      ownerPurchaseKey: owner.userId!,
      keyId: "rzp_test_property25",
      razorpayOrderId: gatewayOrder.id,
      propertyIds: [propertyId],
      unitAmountPaise: 9900,
      subtotalPaise: 9900,
      taxPaise: 0,
      totalPaise: 9900,
      taxLabel: "No additional tax configured",
      status: "PENDING",
    });
    fakeGateway.orders.fetch.mockResolvedValue({
      ...gatewayOrder,
      amount: 9900,
      amount_paid: 9900,
    });
    await expect(
      reconcileListingOrder(order._id, gatewayPayment.id),
    ).rejects.toThrow("does not match");
    expect(await OwnerEntitlement.countDocuments()).toBe(0);
    fakeGateway.payments.fetch.mockResolvedValue({
      ...gatewayPayment,
      amount: 9900,
    });
    await Promise.all([
      reconcileListingOrder(order._id, gatewayPayment.id),
      reconcileListingOrder(order._id, gatewayPayment.id),
    ]);
    expect(await OwnerEntitlement.countDocuments()).toBe(1);
    expect((await OwnerEntitlement.findById(owner.userId))?.amountPaise).toBe(
      9900,
    );
    expect((await OwnerEntitlement.findById(owner.userId))?.status).toBe(
      "AVAILABLE",
    );
    expect(fakeGateway.orders.create).not.toHaveBeenCalled();
  });
});
describe("listing payment database and gateway integration", () => {
  it("serializes concurrent payment callbacks without duplicate allocations", async () => {
    const order = await seedOrder();
    await Promise.all([
      reconcileListingOrder(order._id, gatewayPayment.id),
      reconcileListingOrder(order._id, gatewayPayment.id),
    ]);
    expect(await ListingPayment.countDocuments()).toBe(1);
    expect(
      await ListingItem.countDocuments({ propertyId, status: "PAID" }),
    ).toBe(1);
  });
  it("retains attached private ownership documents through media references", async () => {
    const asset = await prisma.cmsAsset.create({
      data: {
        type: "DOCUMENT",
        provider: "LOCAL_DEV",
        purpose: "PRIVATE_VERIFICATION_DOC",
        visibility: "PRIVATE",
        status: "AVAILABLE",
        uploadedById: broker.userId!,
        ownerUserId: broker.userId!,
        storageKey: "private-test.pdf",
        publicUrl: "",
        originalName: "ownership.pdf",
        displayName: "Ownership document",
        mimeType: "application/pdf",
        sizeBytes: 100,
      },
    });
    await listingDocumentation(broker, propertyId, {
      ownershipType: "FREEHOLD",
      assetIds: [asset.id],
      verificationDetails: "Test ownership record",
    });
    expect(
      await prisma.mediaReference.count({
        where: {
          entityId: `listing:${propertyId}`,
          assetId: asset.id,
          isPublished: false,
        },
      }),
    ).toBe(1);
    await listingDocumentation(broker, propertyId, {
      ownershipType: "FREEHOLD",
      assetIds: [],
      verificationDetails: "Document removed",
    });
    expect(
      await prisma.mediaReference.count({
        where: { entityId: `listing:${propertyId}`, assetId: asset.id },
      }),
    ).toBe(0);
  });
  it("rejects another broker's private ownership document", async () => {
    const asset = await prisma.cmsAsset.create({
      data: {
        type: "DOCUMENT",
        provider: "LOCAL_DEV",
        purpose: "PRIVATE_VERIFICATION_DOC",
        visibility: "PRIVATE",
        status: "AVAILABLE",
        uploadedById: other.userId!,
        ownerUserId: other.userId!,
        storageKey: "other-private.pdf",
        publicUrl: "",
        originalName: "other.pdf",
        displayName: "Other private document",
        mimeType: "application/pdf",
        sizeBytes: 100,
      },
    });
    await expect(
      listingDocumentation(broker, propertyId, {
        ownershipType: "FREEHOLD",
        assetIds: [asset.id],
        verificationDetails: "",
      }),
    ).rejects.toThrow();
  });
  it("does not allow a broker to change pricing", async () => {
    await expect(
      manageListingPricing(broker, {
        unitAmountPaise: 1,
        taxBasisPoints: 0,
        taxLabel: "None",
        maxProperties: 5,
      }),
    ).rejects.toThrow();
  });
  it("rolls back native and compatibility-client writes on error", async () => {
    await expect(
      withMongoTransaction(async () => {
        await prisma.auditLog.create({
          data: { action: "rollback-test", entityType: "Test", entityId: "1" },
        });
        throw new Error("abort");
      }),
    ).rejects.toThrow("abort");
    expect(
      await mongoose.connection
        .db!.collection("audit_logs")
        .countDocuments({ action: "rollback-test" }),
    ).toBe(0);
  });
  it("keeps saved batches and rejects an unauthorized property", async () => {
    const batch = await saveListingBatch(broker, { propertyIds: [propertyId] });
    expect(batch.propertyIds).toEqual([propertyId]);
    await expect(
      saveListingBatch(other, { propertyIds: [propertyId] }),
    ).rejects.toThrow("Unauthorized");
  });
  it("creates one provider order and reuses it on retry", async () => {
    fakeGateway.orders.create.mockResolvedValue({
      ...gatewayOrder,
      status: "created", amount:12500,
    });
    const batch = await saveListingBatch(broker, { propertyIds: [propertyId,...Array.from({length:4},(_,i)=>`cm1234567890123456789013${i}`)] });
    const first = await createListingOrder(broker, { batchId: batch._id });
    expect(first.amount).toBe(12500);
    expect(await createListingOrder(broker, { batchId: batch._id })).toEqual(
      first,
    );
    expect(fakeGateway.orders.create).toHaveBeenCalledTimes(1);
  });
  it("prevents the same property being charged by a second batch", async () => {
    await seedOrder();
    const batch = await saveListingBatch(broker, { propertyIds: [propertyId,...Array.from({length:4},(_,i)=>`cm1234567890123456789013${i}`)] });
    await expect(
      createListingOrder(broker, { batchId: batch._id }),
    ).rejects.toThrow("already has a payment");
    expect(fakeGateway.orders.create).not.toHaveBeenCalled();
    expect(await ListingOrder.countDocuments()).toBe(1);
  });
  it("preserves an ambiguous provider call for reconciliation and never recreates it", async () => {
    fakeGateway.orders.create.mockRejectedValue(new Error("timeout"));
    const batch = await saveListingBatch(broker, { propertyIds: [propertyId,...Array.from({length:4},(_,i)=>`cm1234567890123456789013${i}`)] });
    await expect(
      createListingOrder(broker, { batchId: batch._id }),
    ).rejects.toThrow("could not be confirmed");
    await expect(
      createListingOrder(broker, { batchId: batch._id }),
    ).rejects.toThrow("reconciled");
    expect(fakeGateway.orders.create).toHaveBeenCalledTimes(1);
  });
  it("rejects unpaid submissions and another broker's order", async () => {
    const order = await seedOrder();
    expect(await getListingEntitlement(broker, propertyId)).toEqual({
      paid: false,
    });
    await expect(
      assertPaidBrokerSubmission(broker, propertyId),
    ).rejects.toThrow("checkout");
    await expect(getListingPayment(other, order._id)).rejects.toThrow(
      "not found",
    );
  });
  it("verifies capture once across duplicate callbacks and grants paid allocation", async () => {
    const order = await seedOrder();
    const callback = {
      razorpay_order_id: gatewayOrder.id,
      razorpay_payment_id: gatewayPayment.id,
      razorpay_signature: computeHmacSha256Hex(
        `${gatewayOrder.id}|${gatewayPayment.id}`,
        "test-key-secret",
      ),
    };
    await verifyListingPayment(broker, callback);
    await verifyListingPayment(broker, callback);
    expect((await ListingOrder.findById(order._id))?.status).toBe("CAPTURED");
    expect((await ListingItem.findOne({ propertyId }))?.status).toBe(
      "SUBMITTED",
    );
    expect(await ListingPayment.countDocuments()).toBe(1);
    await expect(
      assertPaidBrokerSubmission(broker, propertyId),
    ).resolves.toBeUndefined();
  });
  it("rejects invalid signatures without calling Razorpay", async () => {
    await seedOrder();
    await expect(
      verifyListingPayment(broker, {
        razorpay_order_id: gatewayOrder.id,
        razorpay_payment_id: gatewayPayment.id,
        razorpay_signature: "0".repeat(64),
      }),
    ).rejects.toThrow("signature");
    expect(fakeGateway.payments.fetch).not.toHaveBeenCalled();
  });
  it.each([{ amount: 1 }, { currency: "USD" }, { order_id: "order_other" }])(
    "rejects tampered provider data %j",
    async (override) => {
      const order = await seedOrder();
      fakeGateway.payments.fetch.mockResolvedValue({
        ...gatewayPayment,
        ...override,
      });
      await expect(
        reconcileListingOrder(order._id, gatewayPayment.id),
      ).rejects.toThrow();
      expect((await ListingItem.findOne({ propertyId }))?.status).toBe(
        "PENDING",
      );
    },
  );
  it("does not grant allocation to an authorized, uncaptured payment", async () => {
    const order = await seedOrder();
    fakeGateway.payments.fetch.mockResolvedValue({
      ...gatewayPayment,
      status: "authorized",
      captured: false,
    });
    await reconcileListingOrder(order._id, gatewayPayment.id);
    expect((await ListingItem.findOne({ propertyId }))?.status).toBe("PENDING");
  });
  it("records failed payment, then captures a successful retry on the same order", async () => {
    const order = await seedOrder();
    fakeGateway.payments.fetch.mockResolvedValue({
      ...gatewayPayment,
      status: "failed",
      captured: false,
    });
    await reconcileListingOrder(order._id, gatewayPayment.id);
    expect((await ListingOrder.findById(order._id))?.status).toBe("FAILED");
    fakeGateway.payments.fetch.mockResolvedValue(gatewayPayment);
    await reconcileListingOrder(order._id, gatewayPayment.id);
    expect((await ListingOrder.findById(order._id))?.status).toBe("CAPTURED");
  });
  it("handles a browser closing after payment through signed duplicate webhooks", async () => {
    const order = await seedOrder();
    const body = JSON.stringify({
      event: "order.paid",
      payload: { order: { entity: { id: gatewayOrder.id } } },
    });
    const signature = computeHmacSha256Hex(body, "test-webhook-secret");
    expect(await processListingWebhook(body, signature, "event-1")).toBe(true);
    expect(await processListingWebhook(body, signature, "event-1")).toBe(true);
    expect(await ListingWebhookEvent.countDocuments()).toBe(1);
    expect((await ListingOrder.findById(order._id))?.status).toBe("CAPTURED");
  });
  it("never processes an unverified webhook", async () => {
    await expect(
      processListingWebhook("{}", "invalid", "event-invalid"),
    ).rejects.toThrow("signature");
    expect(await ListingWebhookEvent.countDocuments()).toBe(0);
  });
  it("preserves paid allocation if submission fails and recovers without payment", async () => {
    const order = await seedOrder();
    await reconcileListingOrder(order._id, gatewayPayment.id);
    posting.saveOrSubmitPropertyListing.mockRejectedValueOnce(
      new Error("temporary failure"),
    );
    const failed = await submitPaidListings(broker, order._id);
    expect(failed.results[0]?.submitted).toBe(false);
    expect((await ListingItem.findOne({ propertyId }))?.status).toBe("PAID");
    const recovered = await submitPaidListings(broker, order._id);
    expect(recovered.results[0]?.submitted).toBe(true);
    expect((await ListingItem.findOne({ propertyId }))?.status).toBe(
      "SUBMITTED",
    );
    expect(fakeGateway.orders.create).not.toHaveBeenCalled();
  });
  it("blocks refunded allocations and ignores delayed failure after capture", async () => {
    const order = await seedOrder();
    await reconcileListingOrder(order._id, gatewayPayment.id);
    fakeGateway.payments.fetch.mockResolvedValue({
      ...gatewayPayment,
      status: "failed",
      captured: false,
    });
    await reconcileListingOrder(order._id, gatewayPayment.id);
    expect((await ListingOrder.findById(order._id))?.status).toBe("CAPTURED");
    fakeGateway.payments.fetch.mockResolvedValue({
      ...gatewayPayment,
      amount_refunded: 2500,
      status: "refunded",
    });
    await reconcileListingOrder(order._id, gatewayPayment.id);
    await expect(
      assertPaidBrokerSubmission(broker, propertyId),
    ).rejects.toThrow();
    expect((await ListingOrder.findById(order._id))?.status).toBe("REFUNDED");
  });
});

describe("30-day listing publication and renewal", () => {
  const start = new Date("2026-12-01T12:00:00Z");
  async function property() {
    await prisma.property.upsert({where:{id:propertyId},create:{id:propertyId,ownerId:broker.userId,status:"PENDING_MODERATION"},update:{ownerId:broker.userId,status:"PENDING_MODERATION",publishedAt:null,expiresAt:null}});
  }
  it("starts only at publication and repeated approval does not restart the clock", async () => {
    await property();
    await withMongoTransaction(()=>grantListingPeriods({_id:"initial",propertyIds:[propertyId],accountType:"BROKER"},start));
    expect((await ListingPeriod.findOne({propertyId}))?.expiresAt).toBeNull();
    const published = new Date("2026-12-08T10:00:00Z");
    await withMongoTransaction(async()=>{const patch=await activateListingPeriod(propertyId,published);await prisma.property.update({where:{id:propertyId},data:{...patch,status:"ACTIVE",publishedAt:published}})});
    expect((await prisma.property.findUniqueOrThrow({where:{id:propertyId}})).expiresAt?.toISOString()).toBe("2027-01-07T10:00:00.000Z");
    expect(await withMongoTransaction(()=>activateListingPeriod(propertyId,new Date("2026-12-10")))).toEqual({});
    expect((await listingPeriodState(propertyId,new Date("2027-01-07T09:59:59Z"))).paid).toBe(true);
    expect((await listingPeriodState(propertyId,new Date("2027-01-07T10:00:00Z"))).expired).toBe(true);
  });
  it("renews early from the current deadline and restores that deadline on refund",async()=>{
    await property();
    const deadline=new Date("2026-12-31T12:00:00Z");
    await prisma.property.update({where:{id:propertyId},data:{status:"ACTIVE",publishedAt:start,expiresAt:deadline}});
    await withMongoTransaction(()=>grantListingPeriods({_id:"renewal",purchaseKind:"RENEWAL",propertyIds:[propertyId],accountType:"BROKER"},new Date("2026-12-20")));
    expect((await prisma.property.findUniqueOrThrow({where:{id:propertyId}})).expiresAt?.toISOString()).toBe("2027-01-30T12:00:00.000Z");
    await withMongoTransaction(()=>refundListingPeriods("renewal"));
    expect((await prisma.property.findUniqueOrThrow({where:{id:propertyId}})).expiresAt).toEqual(deadline);
  });
  it.each(["BROKER","OWNER"] as const)("renews an expired %s property for exactly 30 days from capture",async accountType=>{
    await property();
    await prisma.property.update({where:{id:propertyId},data:{status:"ACTIVE",publishedAt:start,expiresAt:new Date("2026-12-02")}});
    const capture=new Date("2026-12-08T18:30:00Z");
    await withMongoTransaction(()=>grantListingPeriods({_id:"renewed",purchaseKind:"RENEWAL",propertyIds:[propertyId],accountType},capture));
    expect((await prisma.property.findUniqueOrThrow({where:{id:propertyId}})).expiresAt?.toISOString()).toBe("2027-01-07T18:30:00.000Z");
  });
  it("requires five broker properties before contacting Razorpay",async()=>{
    const batch=await saveListingBatch(broker,{propertyIds:[propertyId]});
    await expect(createListingOrder(broker,{batchId:batch._id})).rejects.toThrow("at least 5");
    expect(fakeGateway.orders.create).not.toHaveBeenCalled();
  });
  it.each(["BROKER","OWNER"] as const)("allows a one-property %s renewal and prevents simultaneous duplicate orders",async accountType=>{
    const actor = accountType === "OWNER" ? {...broker,userId:"renewal-owner",roles:["OWNER" as const],activeRole:"OWNER" as const} : broker;
    const fee = accountType === "OWNER" ? 14900 : 4900;
    const original = posting.getEditablePropertyDraft.getMockImplementation()!;
    if(accountType === "OWNER")posting.getEditablePropertyDraft.mockImplementation((a,id)=>original({...a,userId:broker.userId},id));
    await property();
    await prisma.property.update({where:{id:propertyId},data:{ownerId:actor.userId,status:"ACTIVE",publishedAt:start,expiresAt:start}});
    await ListingPeriod.create({orderId:"old-captured",propertyId,accountType,status:"ACTIVE",startsAt:start,expiresAt:start});
    fakeGateway.orders.create.mockResolvedValue({...gatewayOrder,status:"created",amount:fee});
    const first=await saveListingBatch(actor,{propertyIds:[propertyId]});
    const order=await createListingOrder(actor,{batchId:first._id});expect(order.amount).toBe(fee);
    const second=await saveListingBatch(actor,{propertyIds:[propertyId]});
    await expect(createListingOrder(actor,{batchId:second._id})).rejects.toThrow();
    expect(fakeGateway.orders.create).toHaveBeenCalledTimes(1);
    fakeGateway.orders.fetch.mockResolvedValue({...gatewayOrder,amount:fee,amount_paid:fee});
    fakeGateway.payments.fetch.mockResolvedValue({...gatewayPayment,amount:fee});
    await Promise.all([reconcileListingOrder(order.id,gatewayPayment.id),reconcileListingOrder(order.id,gatewayPayment.id)]);
    expect(await ListingPeriod.countDocuments({orderId:order.id})).toBe(1);
    const expiry=(await prisma.property.findUniqueOrThrow({where:{id:propertyId}})).expiresAt;
    expect(expiry && expiry>new Date()).toBe(true);
  });
});

describe("explicit Viewer/Lister authentication",()=>{
  it("registers a Viewer without listing roles and refuses Lister login for it",async()=>{
    const {publicListingRegistrationSchema}=await import("@/validations/auth");
    const {authenticateAccount}=await import("@/modules/auth/identity-service");
    const input=publicListingRegistrationSchema.parse({fullName:"Viewer Account",email:"explicit-viewer@example.test",phone:"9876543221",password:"viewer-test-password-123",confirmPassword:"viewer-test-password-123",accountType:"BUYER",accountIntent:"VIEWER",termsAccepted:true});
    const result=await registerAccount(input);
    const user=await prisma.user.findUniqueOrThrow({where:{id:result.id}});
    expect(user.roles).toEqual(["BUYER"]);
    expect(await prisma.brokerProfile.findUnique({where:{userId:user.id}})).toBeNull();
    expect(await prisma.ownerProfile.findUnique({where:{userId:user.id}})).toBeNull();
    await prisma.user.update({where:{id:user.id},data:{status:"ACTIVE",emailVerifiedAt:new Date()}});
    await expect(authenticateAccount({email:input.email,password:input.password,rememberMe:false,accountIntent:"LISTER"})).rejects.toThrow("Property Viewer account");
    const session=await authenticateAccount({email:input.email,password:input.password,rememberMe:false,accountIntent:"VIEWER",phone:"9876543221"});
    expect(session.activeRole).toBe("BUYER");
  });
  it("creates an explicitly selected Google Viewer without granting listing access",async()=>{
    const session=await authenticateWithFirebaseGoogle({email:"google-viewer@example.test",accountType:"BUYER",accountIntent:"VIEWER",phone:"9876543222",termsAccepted:true,rememberMe:true});
    expect(session.roles).toEqual(["BUYER"]);
    expect((await prisma.userProfile.findUniqueOrThrow({where:{userId:session.userId}})).accountType).toBe("BUYER");
    await expect(authenticateWithFirebaseGoogle({email:"google-viewer@example.test",accountType:"BROKER",accountIntent:"LISTER",rememberMe:true})).rejects.toThrow("Property Viewer account");
    expect((await prisma.user.findUniqueOrThrow({where:{id:session.userId}})).roles).toEqual(["BUYER"]);
  });
  it("lets an existing Broker use Viewer context without converting the listing account",async()=>{
    const email="broker-viewer-context@example.test";
    const listing=await authenticateWithFirebaseGoogle({email,accountType:"BROKER",accountIntent:"LISTER",termsAccepted:true,rememberMe:true});
    expect(listing.activeRole).toBe("BROKER");
    const viewer=await authenticateWithFirebaseGoogle({email,accountType:"BUYER",accountIntent:"VIEWER",phone:"9876543223",rememberMe:true});
    expect(viewer.userId).toBe(listing.userId);expect(viewer.activeRole).toBe("BUYER");expect(viewer.roles).toContain("BROKER");
    expect((await prisma.userProfile.findUniqueOrThrow({where:{userId:viewer.userId}})).accountType).toBe("BROKER");
  });

});


describe("Viewer phone requirement and direct property access",()=>{
 it("does not create a Google Viewer without a mobile number",async()=>{
  await expect(authenticateWithFirebaseGoogle({email:"viewer-without-phone@example.test",accountType:"BUYER",accountIntent:"VIEWER",termsAccepted:true,rememberMe:true})).rejects.toThrow("mobile number");
  expect(await prisma.user.findFirst({where:{email:"viewer-without-phone@example.test"}})).toBeNull();
 });
 it("preserves an existing verified number, rejects mismatches, and opens the buyer dashboard",async()=>{
  const {getAccountDestination}=await import("@/modules/auth/destination");
  const first=await authenticateWithFirebaseGoogle({email:"phone-viewer@example.test",accountType:"BUYER",accountIntent:"VIEWER",phone:"9876543238",termsAccepted:true,rememberMe:true});
  const actor={userId:first.userId,isAuthenticated:true,roles:first.roles,activeRole:first.activeRole,organizations:[]};
  expect(await getAccountDestination(actor)).toBe("/dashboard/buyer");
  await expect(authenticateWithFirebaseGoogle({email:"phone-viewer@example.test",accountIntent:"VIEWER",rememberMe:true})).rejects.toThrow("mobile number");
  await expect(authenticateWithFirebaseGoogle({email:"phone-viewer@example.test",accountIntent:"VIEWER",phone:"9876543239",rememberMe:true})).rejects.toThrow("linked to this account");
  const verifiedAt=new Date();await prisma.user.update({where:{id:first.userId},data:{phoneVerifiedAt:verifiedAt}});
  await authenticateWithFirebaseGoogle({email:"phone-viewer@example.test",accountIntent:"VIEWER",phone:"9876543238",rememberMe:true});
  expect((await prisma.user.findUniqueOrThrow({where:{id:first.userId}})).phoneVerifiedAt).toEqual(verifiedAt);
  expect(await getAccountDestination(actor)).toBe("/dashboard/buyer");
 });
});

describe("Brevo SMS OTP integration",()=>{
 const actor: AuthorizationActor={userId:"brevo-viewer",isAuthenticated:true,roles:["BUYER"],activeRole:"BUYER",organizations:[]};
 async function viewer(){
  actor.userId = `brevo-viewer-${crypto.randomUUID()}`;
  vi.stubEnv("AUTH_SECRET","isolated-brevo-otp-key-at-least-32-characters");
  vi.stubEnv("SMS_PROVIDER","BREVO");vi.stubEnv("BREVO_API_KEY","test-brevo-api-key");vi.stubEnv("BREVO_SMS_SENDER","PROPERTY25");vi.stubEnv("BREVO_SMS_TEMPLATE_ID","");
  await prisma.user.upsert({where:{id:actor.userId!},create:{id:actor.userId!,email:`${actor.userId}@example.test`,fullName:"Brevo OTP Fixture",status:"ACTIVE"},update:{phone:null,phoneVerifiedAt:null}});
  await PhoneChallenge.deleteMany({});
 }
 function sentCode(raw: unknown){
  const body=JSON.parse(String(raw));return {body,code:body.content.match(/\b\d{6}\b/)[0] as string};
 }

 it("sends a transactional SMS and stores only a keyed hash; correct code verifies once",async()=>{
  await viewer();const request=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({messageId:123}),{status:201}));
  try{
   const response=await sendPhoneOtp(actor,{phone:"9876543240"});const {body,code}=sentCode(request.mock.calls[0]![1]?.body);
   expect(request.mock.calls[0]![0]).toBe("https://api.brevo.com/v3/transactionalSMS/send");expect(body).toMatchObject({sender:"PROPERTY25",recipient:"919876543240",type:"transactional"});
   const challenge=await PhoneChallenge.findById(actor.userId).lean();expect(challenge?.otpHash).toMatch(/^[a-f0-9]{64}$/);expect(JSON.stringify(challenge)).not.toContain(code);expect(JSON.stringify(response)).not.toContain(code);
   expect(await canReadRestrictedProperty(actor)).toBe(false);
   const wrong=code==='000000'?'111111':'000000';await expect(checkPhoneOtp(actor,{code:wrong})).rejects.toThrow("incorrect");
   expect(await canReadRestrictedProperty(actor)).toBe(false);
   expect(await checkPhoneOtp(actor,{code})).toEqual({verified:true});expect(await canReadRestrictedProperty(actor)).toBe(true);
   await expect(checkPhoneOtp(actor,{code})).rejects.toThrow();expect(request).toHaveBeenCalledTimes(1);
  }finally{request.mockRestore();}
 });
 it("fails closed without Brevo credentials and never falls back to Twilio",async()=>{
  await viewer();vi.stubEnv("BREVO_API_KEY","");const request=vi.spyOn(globalThis,"fetch");
  try{await expect(sendPhoneOtp(actor,{phone:"9876543241"})).rejects.toThrow("temporarily unavailable");expect(request).not.toHaveBeenCalled();expect(await PhoneChallenge.countDocuments()).toBe(0);}finally{request.mockRestore();}
 });
 it("requires a strong server secret rather than the development auth fallback",async()=>{
  await viewer();vi.stubEnv("AUTH_SECRET","");const request=vi.spyOn(globalThis,"fetch");
  try{await expect(sendPhoneOtp(actor,{phone:"9876543246"})).rejects.toThrow("temporarily unavailable");expect(request).not.toHaveBeenCalled();}finally{request.mockRestore();}
 });
 it("invalidates failed sends and does not expose provider bodies",async()=>{
  await viewer();const request=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({message:"provider detail must stay private"}),{status:401}));
  try{await expect(sendPhoneOtp(actor,{phone:"9876543242"})).rejects.toThrow("Unable to send");const row=await PhoneChallenge.findById(actor.userId).lean();expect(row?.status).toBe("FAILED");expect(row?.otpHash).toBeUndefined();await expect(checkPhoneOtp(actor,{code:"123456"})).rejects.toThrow();expect(await canReadRestrictedProperty(actor)).toBe(false);}finally{request.mockRestore();}
 });
 it("reserves concurrent sends so only one provider request is issued",async()=>{
  await viewer();const request=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({messageId:124}),{status:201}));
  try{const results=await Promise.allSettled([sendPhoneOtp(actor,{phone:"9876543243"}),sendPhoneOtp(actor,{phone:"9876543243"})]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(request).toHaveBeenCalledTimes(1);}finally{request.mockRestore();}
 });
 it("expires codes and blocks guessing after five attempts",async()=>{
  await viewer();const request=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({messageId:125}),{status:201}));
  try{await sendPhoneOtp(actor,{phone:"9876543244"});const {code}=sentCode(request.mock.calls[0]![1]?.body);await PhoneChallenge.updateOne({_id:actor.userId},{$set:{expiresAt:new Date(Date.now()-1000)}});await expect(checkPhoneOtp(actor,{code})).rejects.toThrow("new verification code");await PhoneChallenge.updateOne({_id:actor.userId},{$set:{expiresAt:new Date(Date.now()+600000),attempts:5}});await expect(checkPhoneOtp(actor,{code})).rejects.toThrow("new verification code");expect(await canReadRestrictedProperty(actor)).toBe(false);}finally{request.mockRestore();}
 });
 it("supports a saved Brevo SMS template with OTP parameters",async()=>{
  await viewer();vi.stubEnv("BREVO_SMS_TEMPLATE_ID","123");const request=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({messageId:126}),{status:201}));
  try{await sendPhoneOtp(actor,{phone:"9876543245"});const body=JSON.parse(String(request.mock.calls[0]![1]?.body));expect(body).toMatchObject({templateId:123,params:{EXPIRY_MINUTES:10}});expect(body.params.OTP).toMatch(/^\d{6}$/);expect(body.content).toBeUndefined();await checkPhoneOtp(actor,{code:body.params.OTP});}finally{request.mockRestore();}
 });
});


describe("Property Viewer browsing without mobile OTP",()=>{
 const viewer:AuthorizationActor={userId:"no-otp-viewer",roles:["BUYER"],activeRole:"BUYER",isAuthenticated:true,organizations:[]};
 async function seed(){await prisma.user.upsert({where:{id:viewer.userId!},create:{id:viewer.userId!,fullName:"No OTP Viewer",email:"no-otp-viewer@example.test",status:"ACTIVE"},update:{phone:null,phoneVerifiedAt:null,status:"ACTIVE"}});}
 it("allows an active Viewer to browse after saving a number without sending an SMS or marking it verified",async()=>{
  await seed();expect(await canReadRestrictedProperty(viewer)).toBe(false);
  const request=vi.spyOn(globalThis,"fetch");
  try{await saveViewerPhone(viewer,{phone:"9876543250"});expect(request).not.toHaveBeenCalled();}finally{request.mockRestore();}
  const user=await prisma.user.findUniqueOrThrow({where:{id:viewer.userId!}});expect(user.phone).toBe("+919876543250");expect(user.phoneVerifiedAt).toBeNull();expect(await canReadRestrictedProperty(viewer)).toBe(true);
  expect(await canReadRestrictedProperty({...viewer,isAuthenticated:false})).toBe(false);
 });
 it("does not relax other account contexts or suspended accounts",async()=>{
  await seed();await saveViewerPhone(viewer,{phone:"9876543250"});
  const owner={...viewer,roles:["BUYER","OWNER"] as AuthorizationActor["roles"],activeRole:"OWNER" as const};
  expect(await canReadRestrictedProperty(owner)).toBe(false);await expect(saveViewerPhone(owner,{phone:"9876543251"})).rejects.toThrow("Viewers only");
  await prisma.user.update({where:{id:viewer.userId!},data:{status:"SUSPENDED"}});expect(await canReadRestrictedProperty(viewer)).toBe(false);
 });
});
