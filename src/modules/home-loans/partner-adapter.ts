import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import type { LendingPartnerDoc } from "@/models/HomeLoan";
import { HomeLoanValidationError } from "@/modules/home-loans/errors";

/**
 * property25 — BE-10 Lender Partner Integration Adapter Interface
 * (Phases 29, 30, 31).
 *
 * CRITICAL HONESTY & SECURITY GUARANTEES:
 * - ZERO invented bank API endpoints or hardcoded live lender credentials!
 * - Real bank integrations remain strictly `INTEGRATION_UNAVAILABLE` (WAITING FOR
 *   BANK PARTNERSHIP & PROVIDER CREDENTIALS) until official API contracts exist.
 * - `TestMockLenderAdapter` is strictly non-production (`NODE_ENV !== "production"` &&
 *   `!isPublicLaunchMode()`), clearly labeled `TEST_MOCK_ADAPTER`, and never represents
 *   itself as a live bank or real loan approval.
 */

export interface PartnerReferralTransmissionPayload {
  applicationRef: string;
  idempotencyKey: string;
  partnerCode: string;
  requestedLoanAmountInr: number;
  preferredTenureYears: number;
  loanPurpose: string;
  applicantCity: string;
  employmentType: string;
  consentVersion: string;
  consentGrantedAtIso: string;
}

export interface PartnerReferralSubmitResult {
  adapterType: "MANUAL_REVIEW_QUEUE" | "TEST_MOCK_ADAPTER";
  transmitted: boolean;
  partnerReferenceId: string | null;
  referralStatus: "QUEUED" | "TRANSMITTED" | "ACKNOWLEDGED";
  summary: string;
}

export interface LenderPartnerAdapter {
  readonly adapterType: "MANUAL_REVIEW_QUEUE" | "TEST_MOCK_ADAPTER";
  submitReferral(
    payload: PartnerReferralTransmissionPayload
  ): Promise<PartnerReferralSubmitResult>;
  verifyCallbackSignature(
    rawBody: string | Buffer,
    signatureHeader: string | null,
    partner: Pick<LendingPartnerDoc, "partnerCode" | "webhookSecretEnvKey" | "adapterKey">
  ): boolean;
}

const TEST_MOCK_PARTNER_CALLBACK_SECRET = "lsf_isolated_test_lender_callback_secret_2026";

export function computePartnerCallbackHmacHex(
  rawBody: string | Buffer,
  secret: string
): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

function safeEqualHex(expectedHex: string, receivedHex: string): boolean {
  const a = Buffer.from(expectedHex.trim().toLowerCase(), "utf8");
  const b = Buffer.from(receivedHex.trim().toLowerCase(), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function resolvePartnerWebhookSecret(
  partner: Pick<LendingPartnerDoc, "webhookSecretEnvKey" | "adapterKey">
): string | null {
  if (partner.webhookSecretEnvKey) {
    const fromEnv = process.env[partner.webhookSecretEnvKey]?.trim();
    if (fromEnv && fromEnv.length >= 16) {
      return fromEnv;
    }
  }

  // Strictly isolated non-production test secret for mock partner adapter ONLY!
  if (
    partner.adapterKey === "TEST_MOCK_ADAPTER" &&
    process.env.NODE_ENV !== "production" &&
    process.env.APP_ENV !== "production" &&
    process.env.VERCEL_ENV !== "production" &&
    !isPublicLaunchMode()
  ) {
    return (
      process.env.LSF_TEST_LENDER_WEBHOOK_SECRET || TEST_MOCK_PARTNER_CALLBACK_SECRET
    );
  }

  return null;
}

class UnconfiguredRealPartnerAdapter implements LenderPartnerAdapter {
  readonly adapterType = "MANUAL_REVIEW_QUEUE" as const;

  async submitReferral(): Promise<PartnerReferralSubmitResult> {
    throw new HomeLoanValidationError(
      "WAITING FOR BANK PARTNERSHIP & CREDENTIALS: This lending partner does not have a verified live API integration configured.",
      "PARTNER_INTEGRATION_UNAVAILABLE"
    );
  }

  verifyCallbackSignature(
    rawBody: string | Buffer,
    signatureHeader: string | null,
    partner: Pick<LendingPartnerDoc, "partnerCode" | "webhookSecretEnvKey" | "adapterKey">
  ): boolean {
    if (!signatureHeader) return false;
    const secret = resolvePartnerWebhookSecret(partner);
    if (!secret) return false;
    return safeEqualHex(computePartnerCallbackHmacHex(rawBody, secret), signatureHeader);
  }
}

class IsolatedTestMockLenderAdapter implements LenderPartnerAdapter {
  readonly adapterType = "TEST_MOCK_ADAPTER" as const;

  async submitReferral(
    payload: PartnerReferralTransmissionPayload
  ): Promise<PartnerReferralSubmitResult> {
    if (
      process.env.NODE_ENV === "production" ||
      process.env.APP_ENV === "production" ||
      process.env.VERCEL_ENV === "production" ||
      isPublicLaunchMode()
    ) {
      throw new HomeLoanValidationError(
        "Test mock lender adapter is permanently disabled in production and public launch mode.",
        "MOCK_ADAPTER_FORBIDDEN"
      );
    }

    const partnerRef = `MOCKREF_${payload.partnerCode}_${randomBytes(4).toString("hex").toUpperCase()}`;
    return {
      adapterType: "TEST_MOCK_ADAPTER",
      transmitted: true,
      partnerReferenceId: partnerRef,
      referralStatus: "TRANSMITTED",
      summary:
        "Transmitted to isolated non-production Test Mock Lender Adapter (NOT a real bank submission or loan approval).",
    };
  }

  verifyCallbackSignature(
    rawBody: string | Buffer,
    signatureHeader: string | null,
    partner: Pick<LendingPartnerDoc, "partnerCode" | "webhookSecretEnvKey" | "adapterKey">
  ): boolean {
    if (!signatureHeader) return false;
    const secret = resolvePartnerWebhookSecret(partner);
    if (!secret) return false;
    return safeEqualHex(computePartnerCallbackHmacHex(rawBody, secret), signatureHeader);
  }
}

const realUnconfiguredAdapter = new UnconfiguredRealPartnerAdapter();
const testMockAdapter = new IsolatedTestMockLenderAdapter();

export function resolveLenderPartnerAdapter(
  partner: Pick<LendingPartnerDoc, "adapterKey" | "approvedIntegrationCapabilities">
): LenderPartnerAdapter {
  if (
    partner.adapterKey === "TEST_MOCK_ADAPTER" &&
    process.env.NODE_ENV !== "production" &&
    !isPublicLaunchMode()
  ) {
    return testMockAdapter;
  }
  return realUnconfiguredAdapter;
}
