import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  detectCustomerOptOutRequest,
  estimateMetaMessageCostInr,
  evaluateCustomerServiceWindow,
  normalizeIndianE164Contact,
  verifyMetaHubSignature256,
  verifyMetaWebhookHandshake,
} from "@/modules/whatsapp-ai/meta-policy-and-pricing";
import {
  assertWhatsappAiAdminAccess,
  assertWhatsappAiModuleEnabled,
  isBulkBroadcastCampaignEnabled,
  isLiveAiChatbotProductionEnabled,
  isLiveWhatsappDispatchEnabled,
  isWhatsappAiModuleEnabled,
} from "@/modules/whatsapp-ai/rollout-gate";
import {
  createAiPromptSchema,
  createTemplateSchema,
} from "@/validations/whatsapp-ai";

describe("BE-13 Phase 57 — Meta Webhook Handshake, HMAC Signature, Window, Cost & Opt-Out", () => {
  it("verifies valid Meta webhook handshake and rejects invalid verify token or mode", () => {
    const ok = verifyMetaWebhookHandshake({
      mode: "subscribe",
      verifyToken: "my_secret_verify_token",
      challenge: "1158201444",
      expectedVerifyTokenOverride: "my_secret_verify_token",
    });
    expect(ok).toEqual({ ok: true, challenge: "1158201444" });

    const badToken = verifyMetaWebhookHandshake({
      mode: "subscribe",
      verifyToken: "wrong_token",
      challenge: "1158201444",
      expectedVerifyTokenOverride: "my_secret_verify_token",
    });
    expect(badToken.ok).toBe(false);
    if (!badToken.ok) expect(badToken.status).toBe(403);
  });

  it("verifies raw-body X-Hub-Signature-256 timing-safely and rejects forged or tampered bodies", () => {
    const secret = "test_meta_app_secret_12345";
    const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
    const sig = `sha256=${createHmac("sha256", secret).update(body, "utf8").digest("hex")}`;

    expect(verifyMetaHubSignature256(body, sig, secret)).toBe(true);
    expect(verifyMetaHubSignature256(`${body} `, sig, secret)).toBe(false);
    expect(verifyMetaHubSignature256(body, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyMetaHubSignature256(body, null, secret)).toBe(false);
  });

  it("normalizes Indian E.164 WhatsApp numbers and rejects malformed recipients", () => {
    expect(normalizeIndianE164Contact("98765 43210")).toEqual({
      waId: "919876543210",
      e164Phone: "+919876543210",
    });
    expect(normalizeIndianE164Contact("+91-9876543210")).toEqual({
      waId: "919876543210",
      e164Phone: "+919876543210",
    });
    expect(() => normalizeIndianE164Contact("12345")).toThrow(/Invalid WhatsApp recipient/i);
  });

  it("enforces Meta 24-hour customer service window and October 1, 2026 per-message cost tiers", () => {
    const now = new Date("2026-11-26T12:00:00.000Z");
    const recent = new Date(now.getTime() - 2 * 3_600_000);
    const expired = new Date(now.getTime() - 25 * 3_600_000);

    expect(evaluateCustomerServiceWindow(recent, now).isOpen).toBe(true);
    expect(evaluateCustomerServiceWindow(expired, now).isOpen).toBe(false);
    expect(evaluateCustomerServiceWindow(null, now).state).toBe(
      "CLOSED_APPROVED_TEMPLATE_REQUIRED"
    );

    // Free tier first 1,000 service messages/mo; 1,001st billed
    expect(
      estimateMetaMessageCostInr({
        billingCategory: "SERVICE",
        currentMonthServiceCount: 50,
      }).estimatedCostInr
    ).toBe(0);
    expect(
      estimateMetaMessageCostInr({
        billingCategory: "SERVICE",
        currentMonthServiceCount: 1000,
      }).estimatedCostInr
    ).toBeGreaterThan(0);

    // Utility templates charged even within window (Oct 1, 2026 rule) & Marketing higher
    const utilCost = estimateMetaMessageCostInr({
      billingCategory: "UTILITY",
      currentMonthServiceCount: 0,
    }).estimatedCostInr;
    const mktCost = estimateMetaMessageCostInr({
      billingCategory: "MARKETING",
      currentMonthServiceCount: 0,
    }).estimatedCostInr;
    expect(utilCost).toBeGreaterThan(0);
    expect(mktCost).toBeGreaterThan(utilCost);
  });

  it("detects explicit opt-out commands across English, Hindi, and Hinglish", () => {
    expect(detectCustomerOptOutRequest("STOP")).toBe(true);
    expect(detectCustomerOptOutRequest("Please unsubscribe me")).toBe(true);
    expect(detectCustomerOptOutRequest("message band karo")).toBe(true);
    expect(detectCustomerOptOutRequest("मैसेज बंद करो")).toBe(true);
    expect(detectCustomerOptOutRequest("Looking for 3 BHK in Whitefield")).toBe(false);
  });

  it("blocks misclassified UTILITY marketing templates and blocks secrets inside AI prompts", () => {
    expect(() =>
      createTemplateSchema.parse({
        providerTemplateName: "promo_blast_v1",
        category: "UTILITY",
        allowedPurpose: "PROMOTIONAL_MARKETING",
        bodyTemplate: "Big festive discount on luxury flats today!",
      })
    ).toThrow(/Meta policy prohibits classifying promotional marketing templates as UTILITY/i);

    expect(() =>
      createAiPromptSchema.parse({
        name: "Unsafe Prompt",
        businessContext: "Use token EAAJZB1234567890ABCDEFGHIJKLMN to query Meta",
        responseStyle: "Concise",
      })
    ).toThrow(/NEVER be stored inside AI prompts/i);
  });
});

describe("BE-13 Phase 57 & 66 — Default-Deny Rollout Locks & Admin RBAC", () => {
  const prevLaunch = process.env.PUBLIC_LAUNCH_MODE;
  const prevTestLaunch = process.env.TEST_PUBLIC_LAUNCH_MODE;
  const prevEnable = process.env.TEST_ENABLE_WHATSAPP_AI;

  afterEach(() => {
    if (prevLaunch === undefined) delete process.env.PUBLIC_LAUNCH_MODE;
    else process.env.PUBLIC_LAUNCH_MODE = prevLaunch;
    if (prevTestLaunch === undefined) delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    else process.env.TEST_PUBLIC_LAUNCH_MODE = prevTestLaunch;
    if (prevEnable === undefined) delete process.env.TEST_ENABLE_WHATSAPP_AI;
    else process.env.TEST_ENABLE_WHATSAPP_AI = prevEnable;
  });

  it("stays locked in PUBLIC_LAUNCH_MODE=true and keeps live dispatch, AI prod bot, and bulk broadcasts disabled", () => {
    process.env.PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_ENABLE_WHATSAPP_AI = "true";

    expect(isWhatsappAiModuleEnabled()).toBe(false);
    expect(isLiveWhatsappDispatchEnabled()).toBe(false);
    expect(isLiveAiChatbotProductionEnabled()).toBe(false);
    expect(isBulkBroadcastCampaignEnabled()).toBe(false);
    expect(() => assertWhatsappAiModuleEnabled()).toThrow(/intentionally locked/i);
  });

  it("enforces SUPER_ADMIN RBAC on admin communication endpoints", () => {
    process.env.PUBLIC_LAUNCH_MODE = "false";
    process.env.TEST_PUBLIC_LAUNCH_MODE = "false";
    process.env.TEST_ENABLE_WHATSAPP_AI = "true";

    expect(() =>
      assertWhatsappAiAdminAccess({
        isAuthenticated: false,
        userId: null,
        roles: [],
        organizations: [],
      })
    ).toThrow(/authentication is required/i);

    expect(() =>
      assertWhatsappAiAdminAccess({
        isAuthenticated: true,
        userId: "broker-1",
        roles: ["BROKER"],
        organizations: [],
      })
    ).toThrow(/Only authorized Super Admin/i);
  });
});
