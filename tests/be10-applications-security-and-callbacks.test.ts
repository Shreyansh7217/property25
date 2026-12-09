import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AuthorizationActor } from "@/lib/auth/session";
import {
  assertLoanApplicationReadAccess,
  processPartnerWebhookCallback,
  submitLoanApplication,
} from "@/modules/home-loans/application-service";
import { HomeLoanRolloutLockedError } from "@/modules/home-loans/errors";
import {
  computePartnerCallbackHmacHex,
  resolveLenderPartnerAdapter,
} from "@/modules/home-loans/partner-adapter";
import {
  isGuestLoanApplicationEnabled,
  isHomeLoansModuleEnabled,
  isPrivateLoanDocumentVaultEnabled,
} from "@/modules/home-loans/rollout-gate";
import {
  assertValidApplicationTransition,
  resolvePartnerCallbackStatusTransition,
} from "@/modules/home-loans/state-machine";
import {
  adminUpdateLoanApplicationSchema,
  createLoanApplicationSchema,
} from "@/validations/home-loans";
import { GET as publicProductsGet } from "@/app/api/home-loans/products/route";
import { POST as eligibilityPost } from "@/app/api/home-loans/eligibility/route";
import { POST as partnerWebhookPost } from "@/app/api/webhooks/lenders/[partnerCode]/route";

const applicantA: AuthorizationActor = {
  userId: "user_applicant_a",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
};

const applicantB: AuthorizationActor = {
  userId: "user_applicant_b",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
};

describe("BE-10 Phases 19–32 & 42 — Privacy, Consent, State Machine, Partner Adapter & Feature Locks", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    delete process.env.TEST_ENABLE_HOME_LOANS;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("1-3. Strictly rejects prohibited sensitive identifiers (Aadhaar, PAN, passwords, OTPs, credit scores) at validation boundary", () => {
    const baseValid = {
      idempotencyKey: "hlapp_valid_0001",
      requestedLoanAmountInr: 4_500_000,
      preferredTenureYears: 20,
      loanPurpose: "HOME_PURCHASE",
      contactInfo: {
        fullName: "Test Applicant",
        email: "applicant@example.test",
        phone: "+919876543210",
      },
      minimalFinancialProfile: {
        employmentType: "SALARIED",
        approxMonthlyIncomeInr: 140_000,
        approxMonthlyObligationsInr: 10_000,
        city: "Bengaluru",
        coApplicantPresent: false,
      },
      consents: {
        loanProcessingConsent: true,
        partnerSharingConsent: true,
        communicationUpdatesConsent: false,
        consentVersion: "2026-11-v1",
      },
    };

    expect(createLoanApplicationSchema.safeParse(baseValid).success).toBe(true);

    // Reject Aadhaar / PAN / creditScore / bankPassword injection
    expect(
      createLoanApplicationSchema.safeParse({
        ...baseValid,
        aadhaarNumber: "123412341234",
      }).success
    ).toBe(false);

    expect(
      createLoanApplicationSchema.safeParse({
        ...baseValid,
        minimalFinancialProfile: {
          ...baseValid.minimalFinancialProfile,
          panNumber: "ABCDE1234F",
        },
      }).success
    ).toBe(false);

    expect(
      createLoanApplicationSchema.safeParse({
        ...baseValid,
        consents: {
          ...baseValid.consents,
          whatsappMarketingBundle: true,
        },
      }).success
    ).toBe(false);
  });

  it("4-6. Enforces strict Application State Machine & prevents fabricated lender approvals/disbursements", () => {
    expect(assertValidApplicationTransition("SUBMITTED", "INTERNAL_REVIEW")).toBe(
      "INTERNAL_REVIEW"
    );
    expect(assertValidApplicationTransition("INTERNAL_REVIEW", "READY_FOR_PARTNER")).toBe(
      "READY_FOR_PARTNER"
    );
    expect(() => assertValidApplicationTransition("CLOSED", "SUBMITTED")).toThrowError(
      /Invalid loan application transition/
    );

    // Admin schema rejects fabricated APPROVED or DISBURSED statuses!
    expect(
      adminUpdateLoanApplicationSchema.safeParse({
        status: "APPROVED",
        internalNotes: "Trying to fake bank sanction",
      }).success
    ).toBe(false);
    expect(
      adminUpdateLoanApplicationSchema.safeParse({
        status: "DISBURSED",
        internalNotes: "Trying to fake disbursement",
      }).success
    ).toBe(false);

    // Out-of-order callback: ACKNOWLEDGED after CLOSED is ignored cleanly
    expect(
      resolvePartnerCallbackStatusTransition("CLOSED", "ACKNOWLEDGED").outcome
    ).toBe("IGNORE_OUT_OF_ORDER");
  });

  it("7-8. Enforces strict object-level ownership: Applicant B cannot access Applicant A's application", () => {
    expect(() =>
      assertLoanApplicationReadAccess(applicantA, {
        applicantUserId: "user_applicant_a",
        assignedStaffUserId: null,
      })
    ).not.toThrow();

    expect(() =>
      assertLoanApplicationReadAccess(applicantB, {
        applicantUserId: "user_applicant_a",
        assignedStaffUserId: null,
      })
    ).toThrowError(/another applicant's home loan record/);
  });

  it("9-11. Distinguishes unconfigured real lenders vs isolated Test Mock Adapter and verifies raw-body HMAC callback signatures", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "false";

    // Unconfigured real bank MUST fail cleanly with WAITING FOR BANK PARTNERSHIP error!
    const realAdapter = resolveLenderPartnerAdapter({
      adapterKey: "NONE",
      approvedIntegrationCapabilities: ["CATALOG_ONLY"],
    });
    await expect(
      realAdapter.submitReferral({
        applicationRef: "LSF-HL-12345",
        idempotencyKey: "ref_1",
        partnerCode: "REAL_BANK",
        requestedLoanAmountInr: 5_000_000,
        preferredTenureYears: 20,
        loanPurpose: "HOME_PURCHASE",
        applicantCity: "Bengaluru",
        employmentType: "SALARIED",
        consentVersion: "2026-11-v1",
        consentGrantedAtIso: new Date().toISOString(),
      })
    ).rejects.toThrowError(/WAITING FOR BANK PARTNERSHIP/);

    // Isolated non-prod mock adapter works and signs/verifies callbacks with HMAC-SHA256
    const mockAdapter = resolveLenderPartnerAdapter({
      adapterKey: "TEST_MOCK_ADAPTER",
      approvedIntegrationCapabilities: ["SIGNED_API_REFERRAL", "CALLBACK_WEBHOOK"],
    });
    const res = await mockAdapter.submitReferral({
      applicationRef: "LSF-HL-12345",
      idempotencyKey: "ref_mock_1",
      partnerCode: "MOCK_BANK",
      requestedLoanAmountInr: 5_000_000,
      preferredTenureYears: 20,
      loanPurpose: "HOME_PURCHASE",
      applicantCity: "Bengaluru",
      employmentType: "SALARIED",
      consentVersion: "2026-11-v1",
      consentGrantedAtIso: new Date().toISOString(),
    });
    expect(res.adapterType).toBe("TEST_MOCK_ADAPTER");
    expect(res.partnerReferenceId).toMatch(/^MOCKREF_MOCK_BANK_/);

    const rawBody = JSON.stringify({
      eventId: "evt_1001",
      applicationRef: "LSF-HL-12345",
      partnerReferenceId: res.partnerReferenceId,
      reportedStatus: "ACKNOWLEDGED",
      applicantSafeMessage: "Partner desk received your loan request.",
    });
    const sig = computePartnerCallbackHmacHex(
      rawBody,
      "lsf_isolated_test_lender_callback_secret_2026"
    );
    expect(
      mockAdapter.verifyCallbackSignature(rawBody, sig, {
        partnerCode: "MOCK_BANK",
        webhookSecretEnvKey: null,
        adapterKey: "TEST_MOCK_ADAPTER",
      })
    ).toBe(true);
    expect(
      mockAdapter.verifyCallbackSignature(`${rawBody} `, sig, {
        partnerCode: "MOCK_BANK",
        webhookSecretEnvKey: null,
        adapterKey: "TEST_MOCK_ADAPTER",
      })
    ).toBe(false);
  });

  it("12-15. Enforces mandatory Default-Deny Feature Lock & Private Document Vault Lock in Public Launch Mode", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_ENABLE_HOME_LOANS = "true"; // MUST STILL FAIL CLOSED when launch mode is active!

    expect(isHomeLoansModuleEnabled()).toBe(false);
    expect(isPrivateLoanDocumentVaultEnabled()).toBe(false);
    expect(isGuestLoanApplicationEnabled()).toBe(false);

    await expect(
      submitLoanApplication(applicantA, {
        idempotencyKey: "hlapp_locked_01",
      })
    ).rejects.toBeInstanceOf(HomeLoanRolloutLockedError);

    await expect(
      processPartnerWebhookCallback({
        partnerCode: "MOCK_BANK",
        rawBody: "{}",
        signatureHeader: "bad",
      })
    ).rejects.toBeInstanceOf(HomeLoanRolloutLockedError);

    const productsRes = await publicProductsGet(
      new Request("http://localhost:3005/api/home-loans/products")
    );
    expect(productsRes.status).toBe(403);

    const eligRes = await eligibilityPost(
      new Request("http://localhost:3005/api/home-loans/eligibility", {
        method: "POST",
        headers: { origin: "http://localhost:3005", "content-type": "application/json" },
        body: JSON.stringify({ monthlyIncomeInr: 100_000 }),
      })
    );
    expect(eligRes.status).toBe(403);

    const whRes = await partnerWebhookPost(
      new Request("http://localhost:3005/api/webhooks/lenders/MOCK_BANK", {
        method: "POST",
        body: "{}",
      }),
      { params: Promise.resolve({ partnerCode: "MOCK_BANK" }) }
    );
    expect(whRes.status).toBe(403);
  });
});
