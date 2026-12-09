import { afterEach, describe, expect, it } from "vitest";
import {
  assertESignProviderReadyForRequest,
  issuePrivateDocumentDownloadToken,
  verifyPrivateDocumentDownloadToken,
} from "@/modules/rentals/jurisdiction-and-providers";
import {
  assertRentalAdminAccess,
  assertRentalManagementModuleEnabled,
  isCrossBorderRemittanceEnabled,
  isLateFeeAutoEnforcementEnabled,
  isLiveRentCollectionEnabled,
  isPrivateKycDocumentUploadEnabled,
  isRentalManagementModuleEnabled,
} from "@/modules/rentals/rollout-gate";
import {
  acceptTenantInvitationSchema,
  createTenancyDraftSchema,
} from "@/validations/rentals";

describe("BE-12 Phase 52 & 62 — Rollout Gates, RBAC, Private Document Tokens & Data Minimization", () => {
  const prevLaunch = process.env.PUBLIC_LAUNCH_MODE;
  const prevTestLaunch = process.env.TEST_PUBLIC_LAUNCH_MODE;
  const prevTestEnable = process.env.TEST_ENABLE_RENTAL_MANAGEMENT;

  afterEach(() => {
    if (prevLaunch === undefined) delete process.env.PUBLIC_LAUNCH_MODE;
    else process.env.PUBLIC_LAUNCH_MODE = prevLaunch;
    if (prevTestLaunch === undefined) delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    else process.env.TEST_PUBLIC_LAUNCH_MODE = prevTestLaunch;
    if (prevTestEnable === undefined) delete process.env.TEST_ENABLE_RENTAL_MANAGEMENT;
    else process.env.TEST_ENABLE_RENTAL_MANAGEMENT = prevTestEnable;
  });

  it("enforces default-deny rollout locks & keeps KYC upload, live payments, late fees, and NRI remittance strictly disabled", () => {
    process.env.PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_ENABLE_RENTAL_MANAGEMENT = "true";

    expect(isRentalManagementModuleEnabled()).toBe(false);
    expect(isPrivateKycDocumentUploadEnabled()).toBe(false);
    expect(isLiveRentCollectionEnabled()).toBe(false);
    expect(isLateFeeAutoEnforcementEnabled()).toBe(false);
    expect(isCrossBorderRemittanceEnabled()).toBe(false);

    expect(() => assertRentalManagementModuleEnabled()).toThrow(/intentionally locked/i);
    expect(() => assertESignProviderReadyForRequest()).toThrow(/WAITING_FOR_REAL_PROVIDER/i);
  });

  it("enforces SUPER_ADMIN RBAC on Super Admin Rental Management endpoints", () => {
    process.env.PUBLIC_LAUNCH_MODE = "false";
    process.env.TEST_PUBLIC_LAUNCH_MODE = "false";
    process.env.TEST_ENABLE_RENTAL_MANAGEMENT = "true";

    expect(() =>
      assertRentalAdminAccess({
        isAuthenticated: false,
        userId: null,
        roles: [],
        organizations: [],
      })
    ).toThrow(/authentication is required/i);

    expect(() =>
      assertRentalAdminAccess({
        isAuthenticated: true,
        userId: "owner-1",
        roles: ["OWNER"],
        organizations: [],
      })
    ).toThrow(/Only authorized Super Admin/i);

    expect(
      assertRentalAdminAccess({
        isAuthenticated: true,
        userId: "admin-1",
        roles: ["SUPER_ADMIN"],
        organizations: [],
      })
    ).toBe("admin-1");
  });

  it("verifies HMAC-SHA256 private document temporary tokens bound to exact user, document, and expiry", () => {
    const { token } = issuePrivateDocumentDownloadToken({
      documentId: "rdoc_secret_123",
      userId: "user_owner_a",
      ttlSeconds: 120,
    });

    expect(
      verifyPrivateDocumentDownloadToken({
        token,
        expectedDocumentId: "rdoc_secret_123",
        expectedUserId: "user_owner_a",
      })
    ).toBe(true);

    // Wrong user rejected (cross-account protection)
    expect(
      verifyPrivateDocumentDownloadToken({
        token,
        expectedDocumentId: "rdoc_secret_123",
        expectedUserId: "user_tenant_b",
      })
    ).toBe(false);

    // Wrong document rejected
    expect(
      verifyPrivateDocumentDownloadToken({
        token,
        expectedDocumentId: "rdoc_other",
        expectedUserId: "user_owner_a",
      })
    ).toBe(false);

    // Expired token rejected
    expect(
      verifyPrivateDocumentDownloadToken({
        token,
        expectedDocumentId: "rdoc_secret_123",
        expectedUserId: "user_owner_a",
        nowUnix: Math.floor(Date.now() / 1000) + 500,
      })
    ).toBe(false);
  });

  it("blocks sensitive identity fields (Aadhaar/PAN/OTP) and reversed lease dates via strict Zod schemas", () => {
    expect(() =>
      createTenancyDraftSchema.parse({
        propertyId: "prop_1",
        jurisdictionState: "Maharashtra",
        jurisdictionCity: "Mumbai",
        leaseStartDate: "2026-12-01",
        leaseEndDate: "2026-11-01", // reversed dates!
        monthlyRentInr: 40_000,
        securityDepositInr: 120_000,
      })
    ).toThrow(/strictly after/i);

    expect(() =>
      createTenancyDraftSchema.parse({
        propertyId: "prop_1",
        jurisdictionState: "Maharashtra",
        jurisdictionCity: "Mumbai",
        leaseStartDate: "2026-12-01",
        leaseEndDate: "2027-10-31",
        monthlyRentInr: 40_000,
        securityDepositInr: 120_000,
        aadhaarNumber: "1234-5678-9012", // strictly rejected!
      })
    ).toThrow();

    expect(() =>
      acceptTenantInvitationSchema.parse({
        token: "abcdef1234567890",
        consentAccepted: false,
      })
    ).toThrow(/Explicit tenant onboarding consent/i);
  });
});
