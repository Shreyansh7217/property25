// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { EarlyAccessLead } from "@/modules/accounts/models";
import { listEarlyAccessLeads, recordEarlyAccessRegistration, updateEarlyAccessLead } from "@/modules/accounts/early-access";
import { invalidateEarlyAccessCampaignConfigCache } from "@/lib/config/early-access";
import { enqueueOutboxEvents } from "@/modules/crm/notifications-outbox";

const mail = vi.hoisted(() => ({ deliver: vi.fn() }));
vi.mock("@/modules/auth/email", () => ({
  deliverCrmNotificationEmail: mail.deliver,
  getAuthBaseUrl: () => "http://localhost:3100",
}));

let mongo: MongoMemoryServer;
const admin = { userId: "claim-test-admin", isAuthenticated: true, roles: ["SUPER_ADMIN" as const], organizations: [] };

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  vi.stubEnv("MONGODB_URI", mongo.getUri());
  vi.stubEnv("MONGODB_DB_NAME", "claim_delivery_test");
  vi.stubEnv("AUTH_SECRET", "claim-test-secret-used-only-in-this-ephemeral-database");
  vi.stubEnv("PUBLIC_WAITLIST_MODE", "true");
  vi.stubEnv("EARLY_ACCESS_NOTIFICATION_EMAILS", "");
  vi.stubEnv("EMAIL_PROVIDER", "brevo");
  await connectToMongoDB();
  await EarlyAccessLead.init();
  invalidateEarlyAccessCampaignConfigCache();
  await prisma.user.create({ data: { id: admin.userId, fullName: "Claim Test Admin", email: "claims@property25.in", status: "ACTIVE", emailVerifiedAt: new Date() } });
  await prisma.roleAssignment.create({ data: { userId: admin.userId, role: "SUPER_ADMIN", status: "ACTIVE" } });
  mail.deliver.mockResolvedValue({ status: "sent", providerMessageId: "test-delivery", error: null });
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  vi.unstubAllEnvs();
  invalidateEarlyAccessCampaignConfigCache();
});

describe("claim persistence and admin delivery against MongoDB", () => {
  it("saves every field, exposes it to the admin, and records the email delivery", async () => {
    await enqueueOutboxEvents([{
      idempotencyKey: "unrelated-email", channel: "EMAIL", eventType: "UNRELATED_EVENT",
      recipientEmail: "unrelated@property25.in", entityType: "Enquiry", entityId: "unrelated-enquiry", payload: {},
    }]);
    const submission = {
      name: "Database Claim Tester", phone: "9876543218", countryCode: "+91", propertiesCount: "6–10 Properties",
      profession: "Builder / Developer", city: "Bengaluru", contactConsent: true,
      landingPage: "/", utmSource: "hercules", utmMedium: "qa", utmCampaign: "claim-delivery", website: "",
    };
    await expect(recordEarlyAccessRegistration(submission)).resolves.toEqual({ success: true, created: true });
    const result = await listEarlyAccessLeads(admin, new URLSearchParams());
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({
      name: submission.name, phone: "+919876543218", propertiesCount: submission.propertiesCount,
      profession: submission.profession, city: submission.city, consentStatus: true,
      landingPage: "/", utmSource: "hercules", utmMedium: "qa", utmCampaign: "claim-delivery", submissionCount: 1,
    });
    expect(mail.deliver).toHaveBeenCalledWith(expect.objectContaining({
      to: "claims@property25.in", subject: "New Property25 ₹25 Offer Registration",
      body: expect.stringContaining("Mobile: +919876543218"),
      actionUrl: "http://localhost:3100/admin/leads/early-access",
    }));
    const email = await prisma.notificationOutboxEvent.findFirst({ where: { recipientEmail: "claims@property25.in" } });
    expect(email).toMatchObject({ status: "SENT", providerName: "brevo", providerMessageId: "test-delivery" });
    expect(mail.deliver).toHaveBeenCalledTimes(1);
    const unrelated = await prisma.notificationOutboxEvent.findFirst({ where: { idempotencyKey: "unrelated-email" } });
    expect(unrelated?.status).toBe("PENDING");

    const lead = result.items[0]!;
    await updateEarlyAccessLead(admin, String(lead._id), { action: "status", leadStatus: "CONTACTED" });
    await expect(recordEarlyAccessRegistration({ ...submission, city: "Pune" })).resolves.toEqual({ success: true, created: false });
    const updated = await listEarlyAccessLeads(admin, new URLSearchParams());
    expect(updated.total).toBe(1);
    expect(updated.items[0]).toMatchObject({ city: "Pune", leadStatus: "CONTACTED", submissionCount: 2 });
    expect(mail.deliver).toHaveBeenLastCalledWith(expect.objectContaining({
      subject: "Updated Property25 ₹25 Offer Registration", body: expect.stringContaining("City: Pune"),
    }));
  });
});
