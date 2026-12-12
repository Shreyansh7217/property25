import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateLead: vi.fn(),
  findAdmins: vi.fn(),
  connect: vi.fn(),
  createNotification: vi.fn(),
  deliverEmail: vi.fn(),
  hashRateLimitKey: vi.fn((_scope: string, identifier: string) => identifier.replace(/\D/g, "").slice(-10)),
}));

vi.mock("@/modules/accounts/models", () => ({
  EarlyAccessCampaignSettings: { findOneAndUpdate: vi.fn() },
  EarlyAccessEvent: { aggregate: vi.fn(), updateOne: vi.fn() },
  EarlyAccessLead: { updateOne: mocks.updateLead, countDocuments: vi.fn(), distinct: vi.fn(), find: vi.fn(), findOneAndUpdate: vi.fn() },
}));
vi.mock("@/lib/db/client", () => ({
  isDatabaseConfigured: () => true,
  prisma: { user: { findMany: mocks.findAdmins } },
}));
vi.mock("@/lib/db/mongodb", () => ({ connectToMongoDB: mocks.connect }));
vi.mock("@/lib/config/early-access", () => ({
  getEarlyAccessCampaignConfig: vi.fn(async () => ({
    enabled: true,
    campaignEnabled: true,
    displayDelayMs: 800,
    repeatFrequencyDays: 1,
    headline: "Early access",
    offerPrice: 25,
    ctaText: "Unlock ₹25 Offer",
    campaignId: "property25-early-access",
    startsAt: null,
    endsAt: null,
  })),
  invalidateEarlyAccessCampaignConfigCache: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ assertPermission: vi.fn() }));
vi.mock("@/lib/auth/crypto", () => ({ hashRateLimitKey: mocks.hashRateLimitKey }));
vi.mock("@/modules/notifications/service", () => ({ createUserNotification: mocks.createNotification }));
vi.mock("@/modules/auth/email", () => ({
  deliverCrmNotificationEmail: mocks.deliverEmail,
  getEmailConfigurationStatus: () => ({ configured: false }),
}));

import { earlyAccessRegistrationSchema } from "@/validations/early-access";
import { recordEarlyAccessRegistration } from "@/modules/accounts/early-access";

function validRegistration(overrides: Record<string, unknown> = {}) {
  return {
    name: "Aarav Mehta",
    phone: "98765 43210",
    countryCode: "+91",
    propertiesCount: "6–10 Properties",
    profession: "Builder / Developer",
    city: "Bengaluru",
    contactConsent: true,
    landingPage: "/",
    utmSource: "newsletter",
    utmMedium: "email",
    utmCampaign: "early-access",
    website: "",
    ...overrides,
  };
}

describe("Property25 early access lead capture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findAdmins.mockResolvedValue([]);
    mocks.updateLead.mockResolvedValue({ upsertedCount: 1 });
  });

  it("normalizes and stores an explicitly consented registration", async () => {
    const result = await recordEarlyAccessRegistration(validRegistration());

    expect(result).toEqual({ success: true, created: true });
    expect(mocks.updateLead).toHaveBeenCalledTimes(1);
    const [selector, update, options] = mocks.updateLead.mock.calls[0] as [
      { _id: string },
      { $set: Record<string, unknown>; $setOnInsert: Record<string, unknown>; $addToSet: Record<string, unknown> },
      { upsert: boolean },
    ];
    expect(selector._id).toContain("early_");
    expect(update.$set).toMatchObject({
      name: "Aarav Mehta",
      phone: "+919876543210",
      countryCode: "+91",
      propertiesCount: "6–10 Properties",
      profession: "Builder / Developer",
      city: "Bengaluru",
      offerPrice: 25,
      consentStatus: true,
      consentTextVersion: "property25-early-access-v1",
      source: "homepage_welcome_popup",
      campaignId: "property25-early-access",
      utmSource: "newsletter",
      utmMedium: "email",
      utmCampaign: "early-access",
    });
    expect(update.$set.consentText).toContain("₹25 offer");
    expect(update.$setOnInsert.leadStatus).toBe("NEW");
    expect(update.$addToSet.registeredCampaignIds).toBe("property25-early-access");
    expect(options.upsert).toBe(true);
  });

  it("updates the same lead for a duplicate Indian mobile number", async () => {
    mocks.updateLead
      .mockResolvedValueOnce({ upsertedCount: 1 })
      .mockResolvedValueOnce({ upsertedCount: 0 });

    const first = await recordEarlyAccessRegistration(validRegistration());
    const second = await recordEarlyAccessRegistration(validRegistration({
      phone: "+91 98765 43210",
      city: "Pune",
      utmCampaign: "new-campaign",
    }));

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(mocks.updateLead).toHaveBeenCalledTimes(2);
    const [firstSelector] = mocks.updateLead.mock.calls[0] as [{ _id: string }];
    const [secondSelector, secondUpdate] = mocks.updateLead.mock.calls[1] as [
      { _id: string },
      { $set: Record<string, unknown>; $addToSet: Record<string, unknown>; $inc: Record<string, number> },
    ];
    expect(secondSelector._id).toBe(firstSelector._id);
    expect(secondUpdate.$set.phone).toBe("+919876543210");
    expect(secondUpdate.$inc.submissionCount).toBe(1);
    expect(secondUpdate.$addToSet.registeredCampaignIds).toBe("property25-early-access");
  });

  it("rejects missing consent, short names, and invalid Indian mobile numbers", () => {
    expect(() => earlyAccessRegistrationSchema.parse(validRegistration({ contactConsent: false }))).toThrow();
    expect(() => earlyAccessRegistrationSchema.parse(validRegistration({ name: "A" }))).toThrow();
    expect(() => earlyAccessRegistrationSchema.parse(validRegistration({ phone: "1234567890" }))).toThrow();
  });

  it("drops email addresses and phone-like strings from campaign UTM analytics", () => {
    const input = earlyAccessRegistrationSchema.parse(validRegistration({
      utmSource: "aarav@example.com",
      utmMedium: "+91 98765 43210",
    }));
    expect(input.utmSource).toBeUndefined();
    expect(input.utmMedium).toBeUndefined();
    expect(input.utmCampaign).toBe("early-access");
  });
});
