import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateLead: vi.fn(),
  findAdmins: vi.fn(),
  connect: vi.fn(),
  createNotification: vi.fn(),
  enqueueEmail: vi.fn(),
  processEmails: vi.fn(),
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
vi.mock("@/modules/crm/notifications-outbox", () => ({
  enqueueOutboxEvents: mocks.enqueueEmail,
  processNotificationOutboxBatch: mocks.processEmails,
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
    vi.stubEnv("EARLY_ACCESS_NOTIFICATION_EMAILS", "");
    mocks.findAdmins.mockResolvedValue([]);
    mocks.updateLead.mockResolvedValue({ acknowledged: true, upsertedCount: 1, matchedCount: 0 });
    mocks.enqueueEmail.mockResolvedValue(undefined);
    mocks.processEmails.mockResolvedValue({ sent: 1 });
  });

  afterEach(() => vi.unstubAllEnvs());

  it("normalizes and stores an explicitly consented registration", async () => {
    const result = await recordEarlyAccessRegistration(validRegistration());

    expect(result).toEqual({ success: true, created: true });
    expect(mocks.updateLead).toHaveBeenCalledTimes(1);
    const [selector, update, options] = mocks.updateLead.mock.calls[0] as [
      { phone: string },
      { $set: Record<string, unknown>; $setOnInsert: Record<string, unknown>; $addToSet: Record<string, unknown> },
      { upsert: boolean },
    ];
    expect(selector.phone).toBe("+919876543210");
    expect(update.$setOnInsert._id).toContain("early_");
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
      .mockResolvedValueOnce({ acknowledged: true, upsertedCount: 1, matchedCount: 0 })
      .mockResolvedValueOnce({ acknowledged: true, upsertedCount: 0, matchedCount: 1 });

    const first = await recordEarlyAccessRegistration(validRegistration());
    const second = await recordEarlyAccessRegistration(validRegistration({
      phone: "+91 98765 43210",
      city: "Pune",
      utmCampaign: "new-campaign",
    }));

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(mocks.updateLead).toHaveBeenCalledTimes(2);
    const [firstSelector] = mocks.updateLead.mock.calls[0] as [{ phone: string }];
    const [secondSelector, secondUpdate] = mocks.updateLead.mock.calls[1] as [
      { phone: string },
      { $set: Record<string, unknown>; $addToSet: Record<string, unknown>; $inc: Record<string, number> },
    ];
    expect(secondSelector.phone).toBe(firstSelector.phone);
    expect(secondUpdate.$set.phone).toBe("+919876543210");
    expect(secondUpdate.$inc.submissionCount).toBe(1);
    expect(secondUpdate.$addToSet.registeredCampaignIds).toBe("property25-early-access");
  });

  it("queues all claim details for admins and a deduplicated team inbox, then delivers only those emails", async () => {
    mocks.findAdmins.mockResolvedValue([
      { id: "admin-1", email: "admin@property25.in" },
      { id: "admin-2", email: "ADMIN@property25.in" },
      { id: "admin-3", email: null },
    ]);
    vi.stubEnv("EARLY_ACCESS_NOTIFICATION_EMAILS", " admin@property25.in, sales@property25.in, invalid-address ");

    await recordEarlyAccessRegistration(validRegistration());

    const [events] = mocks.enqueueEmail.mock.calls[0]!;
    expect(events).toHaveLength(2);
    expect(events.map((event: { recipientEmail: string }) => event.recipientEmail)).toEqual(["admin@property25.in", "sales@property25.in"]);
    const email = events[0];
    expect(email).toMatchObject({ channel: "EMAIL", entityType: "EarlyAccessLead" });
    for (const detail of ["Aarav Mehta", "+919876543210", "6–10 Properties", "Builder / Developer", "Bengaluru", "₹25", "Consent: Received", "Campaign: property25-early-access", "Landing Page: /", "UTM Source: newsletter", "UTM Medium: email", "UTM Campaign: early-access"]) {
      expect(email.payload.body).toContain(detail);
    }
    expect(email.payload.actionPath).toBe("/admin/leads/early-access");
    expect(mocks.processEmails).toHaveBeenCalledWith(2, { idempotencyKeys: events.map((event: { idempotencyKey: string }) => event.idempotencyKey) });
    expect(mocks.createNotification).toHaveBeenCalledTimes(3);
  });

  it("alerts admins again when an existing claimant updates their details", async () => {
    mocks.findAdmins.mockResolvedValue([{ id: "admin-1", email: "admin@property25.in" }]);
    mocks.updateLead.mockResolvedValue({ acknowledged: true, upsertedCount: 0, matchedCount: 1 });

    await recordEarlyAccessRegistration(validRegistration({ city: "Pune" }));
    await recordEarlyAccessRegistration(validRegistration({ city: "Mumbai" }));

    const first = mocks.enqueueEmail.mock.calls[0]![0][0];
    const second = mocks.enqueueEmail.mock.calls[1]![0][0];
    expect(first.payload.subject).toContain("Updated Property25");
    expect(first.payload.body).toContain("City: Pune");
    expect(second.payload.body).toContain("City: Mumbai");
    expect(first.idempotencyKey).not.toBe(second.idempotencyKey);
  });

  it("preserves a saved claim when email delivery fails", async () => {
    mocks.findAdmins.mockResolvedValue([{ id: "admin-1", email: "admin@property25.in" }]);
    mocks.processEmails.mockRejectedValueOnce(new Error("Temporary provider failure"));
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      await expect(recordEarlyAccessRegistration(validRegistration())).resolves.toEqual({ success: true, created: true });
      expect(mocks.enqueueEmail).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it("can schedule queued email delivery after the HTTP response", async () => {
    mocks.findAdmins.mockResolvedValue([{ id: "admin-1", email: "admin@property25.in" }]);
    const schedule = vi.fn();
    await recordEarlyAccessRegistration(validRegistration(), schedule);
    expect(schedule).toHaveBeenCalledWith([mocks.enqueueEmail.mock.calls[0]![0][0].idempotencyKey]);
    expect(mocks.processEmails).not.toHaveBeenCalled();
  });

  it("does not confirm or notify a claim if the database did not acknowledge the write", async () => {
    mocks.updateLead.mockResolvedValue({ acknowledged: false, upsertedCount: 0, matchedCount: 0 });
    await expect(recordEarlyAccessRegistration(validRegistration())).rejects.toMatchObject({ code: "REGISTRATION_NOT_SAVED" });
    expect(mocks.enqueueEmail).not.toHaveBeenCalled();
    expect(mocks.createNotification).not.toHaveBeenCalled();
  });

  it("recovers a concurrent phone-number insert by updating the existing lead", async () => {
    mocks.updateLead.mockRejectedValueOnce({ code: 11000 }).mockResolvedValueOnce({ acknowledged: true, matchedCount: 1 });
    await expect(recordEarlyAccessRegistration(validRegistration())).resolves.toEqual({ success: true, created: false });
    expect(mocks.updateLead.mock.calls[1]![0]).toEqual({ phone: "+919876543210" });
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
