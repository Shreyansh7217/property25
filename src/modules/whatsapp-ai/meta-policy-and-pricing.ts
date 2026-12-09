import { createHmac, timingSafeEqual } from "node:crypto";
import {
  getWhatsappConfigStatus,
  normalizeWhatsappE164Digits,
  verifyWhatsappWebhookSignature,
} from "@/modules/crm/whatsapp";
import type { MetaBillingCategory } from "@/models/WhatsappAiCrm";

/**
 * property25 — BE-13 Official Meta WhatsApp Business Platform Cloud API
 * Policy, Webhook Security, 24-Hour Customer Service Window, Opt-Out Detection &
 * Configurable October 1, 2026 Per-Message Cost Control Engine
 * (Phases 04, 05, 07, 08, 15, 17, 19, 30, 47).
 */

export const CUSTOMER_SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Configurable reference per-delivered-message rates for India (+91) per Meta's
 * per-message billing transition (including October 1, 2026 service free-tier change).
 * Rates are configurable inputs — NEVER treated as permanent fixed Meta prices.
 */
export const META_INDIA_REFERENCE_RATES_INR: Record<MetaBillingCategory, number> = {
  SERVICE: 0.115, // Free for first 1,000 service messages/month per business number (Oct 1, 2026 rule)
  UTILITY: 0.115, // Charged per delivered template even inside open 24h window (Oct 1, 2026 rule)
  AUTHENTICATION: 0.115,
  MARKETING: 0.8631,
};

export interface MetaEnvironmentReadiness {
  metaAccountStatus: "META_ACCOUNT_NOT_CONFIGURED" | "META_PARTIALLY_CONFIGURED" | "META_CONFIGURED";
  aiProviderStatus: "AI_PROVIDER_NOT_CONFIGURED" | "AI_PROVIDER_CONFIGURED";
  graphApiVersion: string;
  hasAppId: boolean;
  hasAppSecret: boolean;
  hasWabaId: boolean;
  hasPhoneNumberId: boolean;
  hasAccessToken: boolean;
  hasVerifyToken: boolean;
  aiProviderName: string | null;
}

export function getMetaAndAiEnvironmentReadiness(): MetaEnvironmentReadiness {
  const existing = getWhatsappConfigStatus();
  const hasAppId = Boolean(process.env.META_APP_ID?.trim());
  const hasAppSecret =
    existing.hasAppSecret || Boolean(process.env.META_APP_SECRET?.trim());
  const hasWabaId = Boolean(process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim());
  const hasAccessToken =
    existing.hasAccessToken || Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim());
  const hasPhoneNumberId = existing.hasPhoneNumberId;
  const hasVerifyToken = existing.hasVerifyToken;

  const metaAccountStatus =
    hasAccessToken && hasPhoneNumberId && hasAppSecret && hasVerifyToken
      ? "META_CONFIGURED"
      : hasAccessToken || hasPhoneNumberId || hasAppSecret || hasVerifyToken
        ? "META_PARTIALLY_CONFIGURED"
        : "META_ACCOUNT_NOT_CONFIGURED";

  const aiProviderName = process.env.GEMINI_API_KEY?.trim()
    ? "GOOGLE_GEMINI"
    : process.env.OPENAI_API_KEY?.trim()
      ? "OPENAI"
      : process.env.ANTHROPIC_API_KEY?.trim()
        ? "ANTHROPIC"
        : null;

  return {
    metaAccountStatus,
    aiProviderStatus: aiProviderName
      ? "AI_PROVIDER_CONFIGURED"
      : "AI_PROVIDER_NOT_CONFIGURED",
    graphApiVersion: process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v22.0",
    hasAppId,
    hasAppSecret,
    hasWabaId,
    hasPhoneNumberId,
    hasAccessToken,
    hasVerifyToken,
    aiProviderName,
  };
}

/**
 * Phase 07 — Official Meta Webhook Verification Handshake (`GET /api/webhooks/whatsapp/meta`).
 */
export function verifyMetaWebhookHandshake(input: {
  mode: string | null;
  verifyToken: string | null;
  challenge: string | null;
  expectedVerifyTokenOverride?: string | null;
}): { ok: true; challenge: string } | { ok: false; status: number; error: string } {
  const expected =
    input.expectedVerifyTokenOverride ??
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim() ??
    (process.env.NODE_ENV !== "production" &&
    process.env.LSF_TEST_WHATSAPP_MOCK_WEBHOOK === "true"
      ? "lsf_isolated_test_meta_verify_token_2026"
      : "");

  if (!expected) {
    return {
      ok: false,
      status: 503,
      error: "META_ACCOUNT_NOT_CONFIGURED: Webhook verify token is not set.",
    };
  }
  if (input.mode !== "subscribe" || !input.verifyToken || !input.challenge) {
    return { ok: false, status: 400, error: "Invalid Meta webhook verification query." };
  }

  const a = Buffer.from(input.verifyToken, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 403, error: "Invalid Meta webhook verify token." };
  }

  return { ok: true, challenge: input.challenge };
}

/**
 * Phase 08 — Official Meta `X-Hub-Signature-256` Raw Body HMAC Verification.
 * Reuses existing `verifyWhatsappWebhookSignature` when production secret is configured,
 * and supports explicit isolated non-prod secret without ever bypassing HMAC math!
 */
export function verifyMetaHubSignature256(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string | null
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;

  if (!secretOverride && process.env.WHATSAPP_APP_SECRET?.trim()) {
    return verifyWhatsappWebhookSignature(rawBody, signatureHeader);
  }

  const secret =
    secretOverride?.trim() ||
    process.env.META_APP_SECRET?.trim() ||
    (process.env.NODE_ENV !== "production" &&
    process.env.LSF_TEST_WHATSAPP_MOCK_WEBHOOK === "true"
      ? "lsf_isolated_test_meta_app_secret_2026"
      : "");

  if (!secret) return false;

  const providedHex = signatureHeader.slice("sha256=".length).trim().toLowerCase();
  const expectedHex = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  try {
    const a = Buffer.from(providedHex, "hex");
    const b = Buffer.from(expectedHex, "hex");
    return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function normalizeIndianE164Contact(rawPhone: string): {
  waId: string;
  e164Phone: string;
} {
  const waId = normalizeWhatsappE164Digits(rawPhone);
  if (waId.length < 10 || waId.length > 15) {
    throw new Error("Invalid WhatsApp recipient phone number format.");
  }
  return { waId, e164Phone: `+${waId}` };
}

/**
 * Phase 15 — Authoritative 24-Hour Customer Service Messaging Window Evaluator.
 */
export function evaluateCustomerServiceWindow(
  lastCustomerMessageAt: Date | null | undefined,
  now = new Date()
): {
  isOpen: boolean;
  state: "OPEN_FREE_FORM_ALLOWED" | "CLOSED_APPROVED_TEMPLATE_REQUIRED";
  expiresAtIso: string | null;
  remainingMinutes: number;
} {
  if (!lastCustomerMessageAt) {
    return {
      isOpen: false,
      state: "CLOSED_APPROVED_TEMPLATE_REQUIRED",
      expiresAtIso: null,
      remainingMinutes: 0,
    };
  }
  const expiresMs = lastCustomerMessageAt.getTime() + CUSTOMER_SERVICE_WINDOW_MS;
  const remainingMs = expiresMs - now.getTime();
  if (remainingMs <= 0) {
    return {
      isOpen: false,
      state: "CLOSED_APPROVED_TEMPLATE_REQUIRED",
      expiresAtIso: new Date(expiresMs).toISOString(),
      remainingMinutes: 0,
    };
  }
  return {
    isOpen: true,
    state: "OPEN_FREE_FORM_ALLOWED",
    expiresAtIso: new Date(expiresMs).toISOString(),
    remainingMinutes: Math.ceil(remainingMs / 60_000),
  };
}

/**
 * Phase 47 — Meta October 1, 2026 Per-Message Cost Estimation & Budget Cap Fail-Safe.
 */
export function estimateMetaMessageCostInr(input: {
  billingCategory: MetaBillingCategory;
  currentMonthServiceCount: number;
  monthlyFreeServiceQuota?: number;
  customRateOverrideInr?: number;
}): {
  estimatedCostInr: number;
  coveredByFreeServiceTier: boolean;
  pricingRuleNote: string;
} {
  const freeQuota = input.monthlyFreeServiceQuota ?? 1000;
  if (
    input.billingCategory === "SERVICE" &&
    input.currentMonthServiceCount < freeQuota
  ) {
    return {
      estimatedCostInr: 0,
      coveredByFreeServiceTier: true,
      pricingRuleNote: `Covered by Meta's monthly free service tier (${input.currentMonthServiceCount + 1}/${freeQuota} per business phone number effective Oct 1, 2026).`,
    };
  }

  const rate =
    input.customRateOverrideInr ??
    META_INDIA_REFERENCE_RATES_INR[input.billingCategory];

  return {
    estimatedCostInr: Number(rate.toFixed(4)),
    coveredByFreeServiceTier: false,
    pricingRuleNote: `Configurable per-delivered-message estimate for ${input.billingCategory} (Meta charges per delivered message by recipient market; verify live Meta Business Manager rate card).`,
  };
}

const OPT_OUT_PATTERNS = [
  /^\s*(stop|unsubscribe|opt\s*out|cancel\s*messages|end|quit)\s*[!.]*$/i,
  /\b(unsubscribe|stop\s+messaging|do\s+not\s+message|opt\s+me\s+out|band\s+karo|message\s+mat\s+bhejo)\b/i,
  /मैसेज\s*बंद\s*करो|बंद\s*करें|रोकें/,
];

export function detectCustomerOptOutRequest(text: string): boolean {
  return OPT_OUT_PATTERNS.some((re) => re.test(text));
}

/**
 * Phase 30 — Meta WhatsApp Business Platform AI Chatbot Policy Compliance Record
 * (Effective Oct 15, 2025 / Jan 15, 2026 — Section 4.7).
 */
export function getMetaAiCompliancePolicySummary() {
  return {
    policyReference: "Meta WhatsApp Business Platform Terms (AI Providers Clause, effective Jan 15, 2026)",
    generalPurposeAiBotAllowed: false,
    narrowDomainBusinessSupportAiAllowed: true,
    enforcedGuardrails: [
      "Strictly restricted to property25 property browsing, lead qualification, verified locality/project Q&A, and site-visit intake.",
      "Off-topic general-purpose AI prompts (coding, essays, trivia, general chat) are declined/redirected.",
      "Explicit customer-facing AI transparency notice and zero impersonation of human agents.",
      "Mandatory instant human agent handoff & atomic bot pause upon handoff or takeover.",
      "Zero training of external public LLMs on customer WhatsApp chat history.",
    ],
  };
}
