import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  assertValidSubscriptionTransition,
  canTransitionRefundStatus,
  canTransitionSubscriptionStatus,
} from "@/modules/billing/state-machine";
import { evaluateCapabilityAccess } from "@/modules/billing/rollout-gate";
import {
  applyControlledSponsoredRanking,
  evaluateListingQuota,
} from "@/modules/billing/entitlement-and-quota";
import type { AuthorizationActor } from "@/lib/auth/session";
import {
  adminSubscriptionAdjustSchema,
  cancelSubscriptionSchema,
  createCommercialPlanSchema,
} from "@/validations/billing";

const paidBrokerActor: AuthorizationActor = {
  userId: "user_broker_paid",
  roles: ["BROKER", "AGENCY_ADMIN"],
  organizations: [{ organizationId: "org_agency_1", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "AGENCY_ADMIN",
};

const staffActorNoBilling: AuthorizationActor = {
  userId: "user_staff_1",
  roles: ["BROKER"],
  organizations: [{ organizationId: "org_agency_1", role: "STAFF", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

describe("BE-09 Phase 54 — Subscriptions, Quotas, Feature-Lock Precedence & Sponsored Ranking", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    delete process.env.TEST_ENABLE_MONETIZATION;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("1-6. Enforces strict Subscription & Refund Lifecycle transitions", () => {
    expect(canTransitionSubscriptionStatus("PENDING", "ACTIVE")).toBe(true);
    expect(canTransitionSubscriptionStatus("ACTIVE", "PAST_DUE")).toBe(true);
    expect(canTransitionSubscriptionStatus("PAST_DUE", "ACTIVE")).toBe(true);
    expect(canTransitionSubscriptionStatus("ACTIVE", "CANCELLED")).toBe(true);
    expect(canTransitionSubscriptionStatus("CANCELLED", "EXPIRED")).toBe(true);
    expect(canTransitionSubscriptionStatus("EXPIRED", "ACTIVE")).toBe(false);

    expect(() => assertValidSubscriptionTransition("EXPIRED", "ACTIVE")).toThrowError(
      /Invalid subscription transition/
    );

    // Refund state machine prevents jumping directly from REQUESTED -> PROCESSED without approval
    expect(canTransitionRefundStatus("REQUESTED", "APPROVED_PENDING_PROVIDER")).toBe(true);
    expect(canTransitionRefundStatus("REQUESTED", "PROCESSED")).toBe(false);
    expect(canTransitionRefundStatus("APPROVED_PENDING_PROVIDER", "PROVIDER_SUBMITTED")).toBe(true);
    expect(canTransitionRefundStatus("PROVIDER_SUBMITTED", "PROCESSED")).toBe(true);
    expect(canTransitionRefundStatus("PROCESSED", "REJECTED")).toBe(false);
  });

  it("7-8. Admin subscription adjustment schema forbids arbitrary unpaid-to-paid shortcuts", () => {
    const forbiddenMarkPaid = adminSubscriptionAdjustSchema.safeParse({
      action: "ACTIVATE",
      reason: "Trying to force unpaid subscription active",
    });
    expect(forbiddenMarkPaid.success).toBe(false);

    const validExpire = adminSubscriptionAdjustSchema.safeParse({
      action: "EXPIRE",
      reason: "Subscription expired after billing cycle ended",
    });
    expect(validExpire.success).toBe(true);

    const validCancel = cancelSubscriptionSchema.safeParse({
      reason: "Customer requested end-of-period cancellation",
      immediate: false,
    });
    expect(validCancel.success).toBe(true);
  });

  it("9-10. Plan catalog schema validates flexible configurable plans without hardcoded prices", () => {
    const validPlan = createCommercialPlanSchema.safeParse({
      internalCode: "OWNER_FREE_POLICY",
      publicName: "Owner Free Listing Policy",
      eligibleAccountTypes: ["OWNER"],
      billingModel: "FREE_LISTING_POLICY",
      currency: "INR",
      baseAmountPaise: 0,
      taxTreatment: "EXEMPT",
      billingInterval: "ONE_TIME",
      durationDays: 90,
      entitlementSpec: {
        activeListingSlots: 1,
        featuredListingCredits: 0,
        promotionDurationDays: 0,
        promotionType: null,
        allowedCategories: ["residential"],
        allowedPurposes: ["BUY", "RENT"],
        featureCapabilityKeys: [],
        pendingCountsTowardQuota: true,
        renewalPolicy: "NON_RENEWING",
      },
    });
    expect(validPlan.success).toBe(true);

    const invalidCode = createCommercialPlanSchema.safeParse({
      internalCode: "lowercase bad code",
      publicName: "Invalid",
      eligibleAccountTypes: ["OWNER"],
      billingModel: "SUBSCRIPTION",
      baseAmountPaise: 10000,
      durationDays: 30,
      entitlementSpec: {},
    });
    expect(invalidCode.success).toBe(false);
  });

  it("11-12. Listing quota check stays strictly NON-BLOCKING while Subscriptions are locked (zero new paywall!)", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    const quota = await evaluateListingQuota({
      userId: "user_owner_1",
      accountType: "OWNER",
      categorySlug: "residential",
    });
    expect(quota.enforced).toBe(false);
    expect(quota.allowed).toBe(true);
  });

  it("13-14. Phase 12 — Paid entitlement NEVER overrides a locked platform feature (Broker Dashboard & Advanced CRM)", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";

    // Even with hasActiveEntitlement: true and valid org role, locked Broker Dashboard MUST be denied!
    const brokerCheck = await evaluateCapabilityAccess({
      actor: paidBrokerActor,
      platformFeatureKey: "broker_agency_dashboard",
      organizationId: "org_agency_1",
      requiresOrgBillingPermission: true,
      entitlementRequired: true,
      hasActiveEntitlement: true,
      resourceAccessValid: true,
    });
    expect(brokerCheck.allowed).toBe(false);
    expect(brokerCheck.deniedReason).toBe("PLATFORM_FEATURE_LOCKED");

    // Advanced CRM MUST remain blocked even if user holds a paid subscription entitlement!
    const crmCheck = await evaluateCapabilityAccess({
      actor: paidBrokerActor,
      platformFeatureKey: "advanced_crm_modules",
      organizationId: "org_agency_1",
      entitlementRequired: true,
      hasActiveEntitlement: true,
    });
    expect(crmCheck.allowed).toBe(false);
    expect(crmCheck.deniedReason).toBe("PLATFORM_FEATURE_LOCKED");

    // In isolated non-launch mode where platform feature passes, STAFF without billing permission is still denied!
    process.env.TEST_PUBLIC_LAUNCH_MODE = "false";
    const staffBillingCheck = await evaluateCapabilityAccess({
      actor: staffActorNoBilling,
      platformFeatureKey: "broker_agency_dashboard",
      organizationId: "org_agency_1",
      requiresOrgBillingPermission: true,
      entitlementRequired: true,
      hasActiveEntitlement: true,
    });
    expect(staffBillingCheck.allowed).toBe(false);
    expect(staffBillingCheck.deniedReason).toBe("ORGANIZATION_UNAUTHORIZED");

    // Missing entitlement is denied when platform feature & org pass
    const missingEntCheck = await evaluateCapabilityAccess({
      actor: paidBrokerActor,
      platformFeatureKey: "broker_agency_dashboard",
      organizationId: "org_agency_1",
      requiresOrgBillingPermission: true,
      entitlementRequired: true,
      hasActiveEntitlement: false,
    });
    expect(missingEntCheck.allowed).toBe(false);
    expect(missingEntCheck.deniedReason).toBe("ENTITLEMENT_REQUIRED");
  });

  it("15-16. Phase 14 — Controlled Sponsored Search Ranking preserves filters, caps slots, marks Sponsored, respects expiry & stays off when locked", () => {
    const now = new Date("2026-11-26T10:00:00Z");
    const organicItems = [
      { id: "prop_1", citySlug: "bengaluru", categorySlug: "residential" },
      { id: "prop_2", citySlug: "bengaluru", categorySlug: "residential" },
      { id: "prop_3", citySlug: "bengaluru", categorySlug: "residential" },
      { id: "prop_4", citySlug: "bengaluru", categorySlug: "residential" },
    ];

    const promotions = [
      // Active valid promotion for prop_3 (matches search filters!)
      {
        id: "promo_3",
        propertyId: "prop_3",
        promotionType: "FEATURED_LISTING" as const,
        targetCitySlug: "bengaluru",
        targetCategorySlug: "residential",
        startsAt: new Date("2026-11-20T00:00:00Z"),
        endsAt: new Date("2026-12-10T00:00:00Z"),
        approvalStatus: "APPROVED" as const,
        sponsoredLabel: "Sponsored",
      },
      // Expired promotion for prop_2 (MUST NOT boost!)
      {
        id: "promo_2_expired",
        propertyId: "prop_2",
        promotionType: "SEARCH_RESULT_BOOST" as const,
        targetCitySlug: "bengaluru",
        targetCategorySlug: null,
        startsAt: new Date("2026-10-01T00:00:00Z"),
        endsAt: new Date("2026-11-01T00:00:00Z"),
        approvalStatus: "APPROVED" as const,
        sponsoredLabel: "Sponsored",
      },
      // Promotion for prop_999 NOT in organic filtered results (MUST NEVER be injected!)
      {
        id: "promo_999_unmatched",
        propertyId: "prop_999",
        promotionType: "CITY_PLACEMENT" as const,
        targetCitySlug: "mumbai",
        targetCategorySlug: null,
        startsAt: new Date("2026-11-20T00:00:00Z"),
        endsAt: new Date("2026-12-10T00:00:00Z"),
        approvalStatus: "APPROVED" as const,
        sponsoredLabel: "Sponsored",
      },
    ];

    // Locked / disabled -> exact untouched organic order!
    const lockedRanked = applyControlledSponsoredRanking({
      organicItems,
      activePromotions: promotions,
      enabled: false,
      referenceDate: now,
    });
    expect(lockedRanked.map((r) => r.item.id)).toEqual([
      "prop_1",
      "prop_2",
      "prop_3",
      "prop_4",
    ]);
    expect(lockedRanked.every((r) => !r.isSponsoredPlacement)).toBe(true);

    // Enabled -> prop_3 promoted cleanly to top with Sponsored label, prop_999 NOT injected, zero duplicates, expired prop_2 stays organic!
    const activeRanked = applyControlledSponsoredRanking({
      organicItems,
      activePromotions: promotions,
      enabled: true,
      maxSponsoredTopSlots: 2,
      referenceDate: now,
    });
    expect(activeRanked.map((r) => r.item.id)).toEqual([
      "prop_3",
      "prop_1",
      "prop_2",
      "prop_4",
    ]);
    expect(activeRanked[0]?.isSponsoredPlacement).toBe(true);
    expect(activeRanked[0]?.sponsoredLabel).toBe("Sponsored");
    expect(activeRanked[1]?.isSponsoredPlacement).toBe(false);
    expect(activeRanked.some((r) => r.item.id === "prop_999")).toBe(false);
  });
});
