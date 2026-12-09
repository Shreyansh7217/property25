vi.mock("@/modules/accounts/leads", () => ({capturePotentialLead:vi.fn(async()=>{}),recordUserInterest:vi.fn(async()=>{})}));
import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockedPrisma,
  databaseConfigured,
  mockedGetCurrentActor,
  mockedDeliverCrmEmail,
} = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    crmPlatformSettings: { findUnique: vi.fn(), upsert: vi.fn() },
    property: { findFirst: vi.fn(), count: vi.fn() },
    user: { findFirst: vi.fn(), findUnique: vi.fn() },
    enquiry: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    lead: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    leadNote: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    leadActivity: { findMany: vi.fn(), create: vi.fn() },
    leadFollowUp: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    siteVisit: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    enquiryAssignment: { findMany: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
    contactConsentRecord: { create: vi.fn() },
    contactRevealLog: { create: vi.fn() },
    notification: { create: vi.fn() },
    notificationOutboxEvent: {
      upsert: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    organization: { findFirst: vi.fn() },
    organizationMembership: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    auditLog: { create: vi.fn() },
  },
  databaseConfigured: vi.fn(),
  mockedGetCurrentActor: vi.fn(),
  mockedDeliverCrmEmail: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    getCurrentActor: mockedGetCurrentActor,
  };
});

vi.mock("@/modules/auth/rate-limit", () => ({
  consumeRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
}));

vi.mock("@/modules/auth/email", () => ({
  deliverCrmNotificationEmail: mockedDeliverCrmEmail,
  getAuthBaseUrl: vi.fn().mockReturnValue("http://localhost:3000"),
}));

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { POST as publicEnquiryPost } from "@/app/api/enquiries/route";
import { POST as contactRevealPost } from "@/app/api/properties/[slug]/contact-reveal/route";
import { GET as buyerEnquiriesGet } from "@/app/api/buyer/enquiries/route";
import { PATCH as buyerVisitPatch } from "@/app/api/buyer/site-visits/[visitId]/route";
import { PATCH as ownerEnquiryPatch } from "@/app/api/owner/enquiries/[id]/route";
import { PATCH as brokerLeadPatch } from "@/app/api/broker/leads/[id]/route";
import { POST as brokerNotePost } from "@/app/api/broker/leads/[id]/notes/route";
import { PATCH as brokerVisitPatch } from "@/app/api/broker/site-visits/[visitId]/route";
import { POST as adminCrmPost } from "@/app/api/admin/crm/route";
import { PUT as adminCrmSettingsPut } from "@/app/api/admin/crm/settings/route";
import { GET as whatsappWebhookGet, POST as whatsappWebhookPost } from "@/app/api/webhooks/whatsapp/route";
import { dispatchDueFollowUpReminders } from "@/modules/crm/notifications-outbox";
import { sendWhatsappTemplateMessage, verifyWhatsappWebhookSignature } from "@/modules/crm/whatsapp";
import { cmsSectionSchema } from "@/validations/cms";
import { DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG, DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

function makeActor(overrides: Partial<AuthorizationActor>): AuthorizationActor {
  return {
    userId: "user_1",
    isAuthenticated: true,
    roles: ["BUYER"],
    organizations: [],
    ...overrides,
  };
}

const BUYER_ACTOR = makeActor({ userId: "buyer_1", roles: ["BUYER"] });
const OTHER_BUYER_ACTOR = makeActor({ userId: "buyer_2", roles: ["BUYER"] });
const OWNER_ACTOR = makeActor({ userId: "owner_1", roles: ["OWNER"] });
const OTHER_OWNER_ACTOR = makeActor({ userId: "owner_2", roles: ["OWNER"] });
const BROKER_OWNER_ACTOR = makeActor({ userId: "broker_owner_1", roles: ["BROKER"] });
const BROKER_STAFF_ACTOR = makeActor({ userId: "staff_1", roles: ["BROKER"] });
const SUPER_ADMIN_ACTOR = makeActor({
  userId: "super_1",
  roles: ["SUPER_ADMIN"],
});

const PROP_ID = "cm1000000000000000000001";
const ENQ_ID = "cm2000000000000000000001";
const LEAD_ID = "cm3000000000000000000001";
const VISIT_ID = "cm4000000000000000000001";
const NOTE_ID = "cm5000000000000000000001";

function activePropertyRecord(overrides?: Record<string, unknown>) {
  return {
    id: PROP_ID,
    slug: "dlf-phase-4-sky-residence",
    referenceCode: "BHM-101",
    title: "DLF Phase 4 Sky Residence",
    status: "ACTIVE",
    ownerId: OWNER_ACTOR.userId,
    listedById: OWNER_ACTOR.userId,
    organizationId: null,
    contactPreference: "BUSINESS_PHONE",
    advertiserDisplayName: "Apex Properties",
    location: { city: "Gurugram", locality: "DLF Phase 4" },
    owner: { id: OWNER_ACTOR.userId, fullName: "Owner One", email: "owner@example.com", phone: "+919811111111" },
    listedBy: {
      id: OWNER_ACTOR.userId,
      fullName: "Owner One",
      email: "owner@example.com",
      phone: "+919811111111",
      brokerProfile: { businessPhone: "+919822222222", displayName: "Apex Properties" },
    },
    organization: null,
    assignments: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  databaseConfigured.mockReturnValue(true);
  mockedGetCurrentActor.mockResolvedValue(BUYER_ACTOR);
  mockedPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockedPrisma) => unknown) =>
    fn(mockedPrisma)
  );
  mockedPrisma.crmPlatformSettings.findUnique.mockResolvedValue(null);
  mockedPrisma.organizationMembership.count.mockResolvedValue(2);
  mockedPrisma.property.count.mockResolvedValue(2);
  mockedDeliverCrmEmail.mockResolvedValue({
    status: "DEV_CAPTURED",
    providerMessageId: null,
    error: null,
  });
});

describe("Prompt 13 Real Estate Enquiry, Lead & CRM Suite", () => {
  it("Test A & B: creates canonical Enquiry + Lead + Consent + Outbox, enforces Indian phone normalization, idempotency replay, duplicate cooldown & blocks Demo/Draft/Self enquiries", async () => {
    // 1. Valid buyer enquiry with 10-digit Indian phone & WhatsApp opt-in
    mockedPrisma.enquiry.findUnique.mockResolvedValueOnce(null); // idempotency check
    mockedPrisma.property.findFirst.mockResolvedValueOnce(activePropertyRecord());
    mockedPrisma.enquiry.findFirst.mockResolvedValueOnce(null); // no recent duplicate
    mockedPrisma.user.findFirst.mockResolvedValueOnce({
      id: BUYER_ACTOR.userId,
      fullName: "Aarav Verma",
      email: "aarav@example.com",
    });
    mockedPrisma.enquiry.create.mockResolvedValueOnce({ id: ENQ_ID, status: "NEW" });
    mockedPrisma.lead.create.mockResolvedValueOnce({ id: LEAD_ID, status: "NEW" });
    mockedPrisma.notificationOutboxEvent.findMany.mockResolvedValueOnce([]);

    const createReq = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: PROP_ID,
        fullName: "Aarav Verma",
        email: "aarav@example.com",
        phone: "9876543210",
        intent: "BUY_ENQUIRY",
        preferredContactMethod: "PHONE",
        message: "Interested in 4 BHK pricing breakup and society handover schedule.",
        consentAccepted: true,
        whatsappOptIn: true,
        idempotencyKey: "idem-key-12345678",
      }),
    });

    const createRes = await publicEnquiryPost(createReq);
    expect(createRes.status).toBe(201);
    const createdJson = await createRes.json();
    expect(createdJson.enquiryId).toBe(ENQ_ID);
    expect(createdJson.leadId).toBe(LEAD_ID);
    expect(createdJson.deduplicated).toBe(false);

    // Normalized phone & consent record persisted
    expect(mockedPrisma.enquiry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          guestPhone: "+919876543210",
          consentAccepted: true,
          recipientUserId: OWNER_ACTOR.userId,
        }),
      })
    );
    expect(mockedPrisma.contactConsentRecord.create).toHaveBeenCalledTimes(2); // ENQUIRY_CONTACT + WHATSAPP_TRANSACTIONAL

    // 2. Idempotency replay returns existing record cleanly without creating new row
    mockedPrisma.enquiry.findUnique.mockResolvedValueOnce({
      id: ENQ_ID,
      status: "NEW",
      lead: { id: LEAD_ID },
      siteVisits: [],
    });
    const replayRes = await publicEnquiryPost(
      new Request("http://localhost:3000/api/enquiries", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: PROP_ID,
          fullName: "Aarav Verma",
          email: "aarav@example.com",
          phone: "9876543210",
          intent: "BUY_ENQUIRY",
          message: "Interested in 4 BHK pricing breakup and society handover schedule.",
          consentAccepted: true,
          idempotencyKey: "idem-key-12345678",
        }),
      })
    );
    expect(replayRes.status).toBe(200);
    const replayBody = await replayRes.json();
    expect(replayBody.deduplicated).toBe(true);

    // 3. Duplicate window detection rejects duplicate enquiry within cooldown window (409)
    mockedPrisma.property.findFirst.mockResolvedValueOnce(activePropertyRecord());
    mockedPrisma.enquiry.findFirst.mockResolvedValueOnce({
      id: ENQ_ID,
      createdAt: new Date(),
    });
    const dedupeRes = await publicEnquiryPost(
      new Request("http://localhost:3000/api/enquiries", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: PROP_ID,
          fullName: "Aarav Verma",
          email: "aarav@example.com",
          phone: "9876543210",
          intent: "BUY_ENQUIRY",
          message: "Sending another quick follow up note on same apartment.",
          consentAccepted: true,
        }),
      })
    );
    expect(dedupeRes.status).toBe(409);

    // 4. Draft / Demo / Inactive listing rejected (404)
    mockedPrisma.property.findFirst.mockResolvedValueOnce(null);
    const inactiveRes = await publicEnquiryPost(
      new Request("http://localhost:3000/api/enquiries", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: PROP_ID,
          fullName: "Aarav Verma",
          email: "aarav@example.com",
          phone: "9876543210",
          intent: "BUY_ENQUIRY",
          message: "Attempting enquiry on draft or demo property preview.",
          consentAccepted: true,
        }),
      })
    );
    expect(inactiveRes.status).toBe(404);

    // 5. Self-enquiry by listing owner rejected (400)
    mockedGetCurrentActor.mockResolvedValueOnce(OWNER_ACTOR);
    mockedPrisma.property.findFirst.mockResolvedValueOnce(activePropertyRecord());
    const selfRes = await publicEnquiryPost(
      new Request("http://localhost:3000/api/enquiries", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          propertyId: PROP_ID,
          fullName: "Owner One",
          email: "owner@example.com",
          phone: "9811111111",
          intent: "BUY_ENQUIRY",
          message: "Trying to enquire on my own listing.",
          consentAccepted: true,
        }),
      })
    );
    expect(selfRes.status).toBe(400);
  });

  it("Test C: authorized phone reveal enforces consent & Property.contactPreference and logs ContactRevealLog", async () => {
    mockedGetCurrentActor.mockResolvedValue(BUYER_ACTOR);

    // 1. IN_APP_ONLY listing hides direct phone line cleanly
    mockedPrisma.property.findFirst.mockResolvedValueOnce(
      activePropertyRecord({ contactPreference: "IN_APP_ONLY" })
    );
    const hiddenRes = await contactRevealPost(
      new Request(`http://localhost:3000/api/properties/${PROP_ID}/contact-reveal`, {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ consentAccepted: true }),
      }),
      { params: Promise.resolve({ slug: PROP_ID }) }
    );
    expect(hiddenRes.status).toBe(200);
    const hiddenBody = await hiddenRes.json();
    expect(hiddenBody.available).toBe(false);
    expect(hiddenBody.phone).toBeNull();
    expect(mockedPrisma.contactRevealLog.create).not.toHaveBeenCalled();

    // 2. BUSINESS_PHONE listing reveals verified desk phone and writes ContactRevealLog + AuditLog
    mockedPrisma.property.findFirst.mockResolvedValueOnce(
      activePropertyRecord({
        contactPreference: "BUSINESS_PHONE",
        organization: { id: "org_a", name: "Apex Agency", status: "VERIFIED", contactPhone: "+919833333333" },
      })
    );
    const revealedRes = await contactRevealPost(
      new Request(`http://localhost:3000/api/properties/${PROP_ID}/contact-reveal`, {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ consentAccepted: true }),
      }),
      { params: Promise.resolve({ slug: PROP_ID }) }
    );
    expect(revealedRes.status).toBe(200);
    const revealedBody = await revealedRes.json();
    expect(revealedBody.available).toBe(true);
    expect(revealedBody.phone).toBe("+919833333333");
    expect(mockedPrisma.contactRevealLog.create).toHaveBeenCalledTimes(1);
    expect(mockedPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it("Test D: Owner Enquiry Inbox updates status cleanly and blocks Cross-Owner IDOR access", async () => {
    // 1. Cross-owner trying to update someone else's enquiry -> 403 (findFirst scoped by owner returns null)
    mockedGetCurrentActor.mockResolvedValueOnce(OTHER_OWNER_ACTOR);
    mockedPrisma.enquiry.findFirst.mockResolvedValueOnce(null);

    const idorRes = await ownerEnquiryPatch(
      new Request(`http://localhost:3000/api/owner/enquiries/${ENQ_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_STATUS", status: "CONTACTED" }),
      }),
      { params: Promise.resolve({ id: ENQ_ID }) }
    );
    expect(idorRes.status).toBe(403);

    // 2. Actual owner marks enquiry CONTACTED
    mockedGetCurrentActor.mockResolvedValueOnce(OWNER_ACTOR);
    mockedPrisma.enquiry.findFirst.mockResolvedValueOnce({
      id: ENQ_ID,
      recipientUserId: OWNER_ACTOR.userId,
      senderId: BUYER_ACTOR.userId,
      guestName: "Aarav",
      propertyId: PROP_ID,
      respondedAt: null,
      property: {
        id: PROP_ID,
        title: "DLF Phase 4 Sky Residence",
        referenceCode: "BHM-101",
      },
      lead: { id: LEAD_ID, status: "NEW" },
    });

    const okRes = await ownerEnquiryPatch(
      new Request(`http://localhost:3000/api/owner/enquiries/${ENQ_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_STATUS", status: "CONTACTED" }),
      }),
      { params: Promise.resolve({ id: ENQ_ID }) }
    );
    expect(okRes.status).toBe(200);
    expect(mockedPrisma.lead.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: LEAD_ID }, data: expect.objectContaining({ status: "CONTACTED" }) })
    );
  });

  it("Test E & F: Broker Agency CRM pipeline validation, close reason check, STAFF RBAC block, Cross-Agency IDOR, and Agent Assignment", async () => {
    const orgDetails = {
      id: "org_a",
      name: "Apex Agency",
      slug: "apex-agency",
      type: "BROKER_AGENCY",
      status: "VERIFIED",
      deletedAt: null,
      contactEmail: "desk@apex.in",
    };
    const brokerOwnerUserMock = {
      id: BROKER_OWNER_ACTOR.userId,
      fullName: "Boss",
      email: "boss@apex.in",
      status: "ACTIVE",
      emailVerifiedAt: new Date("2026-11-01T00:00:00Z"),
      roles: [],
      profile: { accountType: "BROKER" },
      memberships: [
        {
          id: "mem_owner",
          organizationId: "org_a",
          role: "OWNER",
          status: "ACTIVE",
          organization: orgDetails,
        },
      ],
    };
    const brokerStaffUserMock = {
      id: BROKER_STAFF_ACTOR.userId,
      fullName: "Staff",
      email: "staff@apex.in",
      status: "ACTIVE",
      emailVerifiedAt: new Date("2026-11-01T00:00:00Z"),
      roles: [],
      profile: { accountType: "BROKER" },
      memberships: [
        {
          id: "mem_staff",
          organizationId: "org_a",
          role: "STAFF",
          status: "ACTIVE",
          organization: orgDetails,
        },
      ],
    };
    const leadRecord = {
      id: LEAD_ID,
      enquiryId: ENQ_ID,
      propertyId: PROP_ID,
      advertiserUserId: BROKER_OWNER_ACTOR.userId,
      organizationId: "org_a",
      assignedAgentId: null,
      status: "NEW",
      priority: "WARM",
      version: 1,
      organization: { id: "org_a", name: "Apex Agency", status: "VERIFIED" },
      property: {
        id: PROP_ID,
        title: "Sky Residence",
        referenceCode: "BHM-101",
        ownerId: OWNER_ACTOR.userId,
        listedById: BROKER_OWNER_ACTOR.userId,
        organizationId: "org_a",
        location: { city: "Gurugram", locality: "DLF", state: "Haryana" },
        media: [],
      },
      enquiry: {
        id: ENQ_ID,
        senderId: BUYER_ACTOR.userId,
        guestName: "Aarav",
        guestEmail: "aarav@example.com",
        assignments: [],
        consents: [],
      },
    };

    // 1. STAFF member cannot edit lead status -> 403
    mockedGetCurrentActor.mockResolvedValueOnce(BROKER_STAFF_ACTOR);
    mockedPrisma.user.findFirst.mockResolvedValue(brokerStaffUserMock);
    mockedPrisma.lead.findUnique.mockResolvedValueOnce(leadRecord);

    const staffRes = await brokerLeadPatch(
      new Request(`http://localhost:3000/api/broker/leads/${LEAD_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "STATUS", status: "CONTACTED" }),
      }),
      { params: Promise.resolve({ id: LEAD_ID }) }
    );
    expect(staffRes.status).toBe(403);

    // 2. CLOSED_LOST without close reason fails Zod validation -> 400
    mockedGetCurrentActor.mockResolvedValueOnce(BROKER_OWNER_ACTOR);
    mockedPrisma.user.findFirst.mockResolvedValue(brokerOwnerUserMock);
    mockedPrisma.lead.findUnique.mockResolvedValueOnce(leadRecord);
    const noReasonRes = await brokerLeadPatch(
      new Request(`http://localhost:3000/api/broker/leads/${LEAD_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "STATUS", status: "CLOSED_LOST" }),
      }),
      { params: Promise.resolve({ id: LEAD_ID }) }
    );
    expect(noReasonRes.status).toBe(400);

    // 3. Valid agency note creation succeeds
    mockedGetCurrentActor.mockResolvedValueOnce(BROKER_OWNER_ACTOR);
    mockedPrisma.user.findFirst.mockResolvedValue(brokerOwnerUserMock);
    mockedPrisma.lead.findUnique.mockResolvedValueOnce(leadRecord);
    mockedPrisma.leadNote.create.mockResolvedValueOnce({
      id: NOTE_ID,
      content: "Spoke to buyer, pre-approved HDFC loan.",
      createdAt: new Date("2026-11-16T10:00:00Z"),
    });
    const noteRes = await brokerNotePost(
      new Request(`http://localhost:3000/api/broker/leads/${LEAD_ID}/notes`, {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ content: "Spoke to buyer, pre-approved HDFC loan." }),
      }),
      { params: Promise.resolve({ id: LEAD_ID }) }
    );
    expect(noteRes.status).toBe(201);

    // 4. Cross-agency assignment blocked (400 / not active member)
    mockedGetCurrentActor.mockResolvedValueOnce(BROKER_OWNER_ACTOR);
    mockedPrisma.user.findFirst.mockResolvedValue(brokerOwnerUserMock);
    mockedPrisma.organizationMembership.findFirst.mockResolvedValueOnce(null); // outsider agent not member of org_a!
    mockedPrisma.lead.findUnique.mockResolvedValueOnce(leadRecord);

    const crossAssignRes = await brokerLeadPatch(
      new Request(`http://localhost:3000/api/broker/leads/${LEAD_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "ASSIGN", assignedToUserId: "outsider_agent" }),
      }),
      { params: Promise.resolve({ id: LEAD_ID }) }
    );
    expect(crossAssignRes.status).toBe(400);
  });

  it("Test G & H: Follow-Up reminder idempotent dedupe + Site Visit confirmation by broker & cancellation by buyer", async () => {
    const orgDetails = {
      id: "org_a",
      name: "Apex Agency",
      slug: "apex-agency",
      type: "BROKER_AGENCY",
      status: "VERIFIED",
      deletedAt: null,
      contactEmail: "desk@apex.in",
    };
    const brokerOwnerUserMock = {
      id: BROKER_OWNER_ACTOR.userId,
      fullName: "Boss",
      email: "boss@apex.in",
      status: "ACTIVE",
      emailVerifiedAt: new Date("2026-11-01T00:00:00Z"),
      roles: [],
      profile: { accountType: "BROKER" },
      memberships: [
        {
          id: "mem_owner",
          organizationId: "org_a",
          role: "OWNER",
          status: "ACTIVE",
          organization: orgDetails,
        },
      ],
    };

    // 1. Follow-up due reminder atomic claim
    mockedPrisma.leadFollowUp.findMany.mockResolvedValueOnce([
      {
        id: "fu_1",
        leadId: LEAD_ID,
        assignedToUserId: BROKER_OWNER_ACTOR.userId,
        note: "Confirm token payment timeline",
        lead: {
          property: { title: "Sky Residence", referenceCode: "BHM-101" },
          enquiry: { guestName: "Aarav Verma" },
        },
        assignedTo: { id: BROKER_OWNER_ACTOR.userId, email: "broker@example.com", fullName: "Boss" },
      },
    ]);
    mockedPrisma.leadFollowUp.updateMany.mockResolvedValueOnce({ count: 1 });
    mockedPrisma.notificationOutboxEvent.findMany.mockResolvedValueOnce([]);

    const reminderStats = await dispatchDueFollowUpReminders(10);
    expect(reminderStats.dispatched).toBe(1);
    expect(mockedPrisma.notification.create).toHaveBeenCalledTimes(1);

    // 2. Broker confirms REQUESTED site visit cleanly -> CONFIRMED
    mockedGetCurrentActor.mockResolvedValueOnce(BROKER_OWNER_ACTOR);
    mockedPrisma.siteVisit.findUnique.mockResolvedValueOnce({
      id: VISIT_ID,
      leadId: LEAD_ID,
      enquiryId: ENQ_ID,
      propertyId: PROP_ID,
      visitorId: BUYER_ACTOR.userId,
      status: "REQUESTED",
      scheduledAt: new Date("2026-11-20T05:00:00Z"),
      enquiry: {
        id: ENQ_ID,
        senderId: BUYER_ACTOR.userId,
        guestName: "Aarav",
        guestEmail: "aarav@example.com",
        guestPhone: "+919876543210",
        whatsappOptIn: true,
      },
      property: {
        id: PROP_ID,
        slug: "sky-residence",
        title: "Sky Residence",
        referenceCode: "BHM-101",
        organizationId: "org_a",
      },
    });
    mockedPrisma.user.findFirst.mockResolvedValue(brokerOwnerUserMock);
    mockedPrisma.lead.findUnique.mockResolvedValueOnce({
      id: LEAD_ID,
      enquiryId: ENQ_ID,
      propertyId: PROP_ID,
      advertiserUserId: BROKER_OWNER_ACTOR.userId,
      organizationId: "org_a",
      assignedAgentId: null,
      status: "NEW",
      priority: "HOT",
      version: 1,
      organization: { id: "org_a", name: "Apex Agency", status: "VERIFIED" },
      property: {
        id: PROP_ID,
        title: "Sky Residence",
        referenceCode: "BHM-101",
        ownerId: OWNER_ACTOR.userId,
        listedById: BROKER_OWNER_ACTOR.userId,
        organizationId: "org_a",
        location: { city: "Gurugram", locality: "DLF", state: "Haryana" },
        media: [],
      },
      enquiry: {
        id: ENQ_ID,
        senderId: BUYER_ACTOR.userId,
        assignments: [],
        consents: [],
      },
    });
    mockedPrisma.siteVisit.update.mockResolvedValueOnce({
      id: VISIT_ID,
      status: "CONFIRMED",
      scheduledAt: new Date("2026-11-20T05:00:00Z"),
    });
    mockedPrisma.notificationOutboxEvent.findMany.mockResolvedValueOnce([]);

    const confirmVisitRes = await brokerVisitPatch(
      new Request(`http://localhost:3000/api/broker/site-visits/${VISIT_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "CONFIRM", agentNotes: "Confirmed at Lobby Reception." }),
      }),
      { params: Promise.resolve({ visitId: VISIT_ID }) }
    );
    expect(confirmVisitRes.status).toBe(200);
    expect((await confirmVisitRes.json()).status).toBe("CONFIRMED");

    // 3. Cross-buyer cannot cancel another buyer's site visit -> 403
    mockedGetCurrentActor.mockResolvedValueOnce(OTHER_BUYER_ACTOR);
    mockedPrisma.siteVisit.findUnique.mockResolvedValueOnce({
      id: VISIT_ID,
      visitorId: BUYER_ACTOR.userId,
      status: "CONFIRMED",
      property: { id: PROP_ID, title: "Sky Residence", referenceCode: "BHM-101", ownerId: OWNER_ACTOR.userId, listedById: BROKER_OWNER_ACTOR.userId, organizationId: "org_a" },
      enquiry: { id: ENQ_ID, senderId: BUYER_ACTOR.userId, recipientUserId: BROKER_OWNER_ACTOR.userId },
    });
    const wrongBuyerCancel = await buyerVisitPatch(
      new Request(`http://localhost:3000/api/buyer/site-visits/${VISIT_ID}`, {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ reason: "Trying unauthorized cancellation." }),
      }),
      { params: Promise.resolve({ visitId: VISIT_ID }) }
    );
    expect(wrongBuyerCancel.status).toBe(403);
  });

  it("Test I: Meta WhatsApp adapter honesty (NOT_CONFIGURED when keys absent) & signed webhook HMAC verification", async () => {
    delete process.env.WHATSAPP_CLOUD_ACCESS_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;

    const waResult = await sendWhatsappTemplateMessage({
      toPhone: "+919876543210",
      templateName: "bhumisetu_enquiry_ack",
      bodyParams: ["Aarav", "Sky Residence"],
    });
    expect(waResult.status).toBe("NOT_CONFIGURED");
    expect(waResult.providerMessageId).toBeNull();

    // Challenge verification GET
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = "verify-secret-123";
    const challengeRes = await whatsappWebhookGet(
      new Request(
        "http://localhost:3000/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-secret-123&hub.challenge=chal_ok"
      )
    );
    expect(challengeRes.status).toBe(200);
    expect(await challengeRes.text()).toBe("chal_ok");

    // Signed webhook POST succeeds only with valid HMAC-SHA256
    process.env.WHATSAPP_APP_SECRET = "wa-app-secret-xyz";
    const rawBody = JSON.stringify({
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [{ id: "wamid.123", status: "delivered" }],
              },
            },
          ],
        },
      ],
    });
    const validSig =
      "sha256=" + createHmac("sha256", "wa-app-secret-xyz").update(rawBody, "utf8").digest("hex");

    expect(verifyWhatsappWebhookSignature(rawBody, "sha256=deadbeef")).toBe(false);
    expect(verifyWhatsappWebhookSignature(rawBody, validSig)).toBe(true);

    mockedPrisma.notificationOutboxEvent.updateMany.mockResolvedValueOnce({ count: 1 });
    const hookRes = await whatsappWebhookPost(
      new Request("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "x-hub-signature-256": validSig },
        body: rawBody,
      })
    );
    expect(hookRes.status).toBe(200);
    expect((await hookRes.json()).updated).toBe(1);
  });

  it("Test J: Buyer-safe status isolation hides internal notes, Admin CRM Contact Reveal logs audit, CRM Settings & CMS sections validate cleanly", async () => {
    // 1. Buyer Enquiries API exposes buyer-safe label only and NEVER internal agency notes
    mockedGetCurrentActor.mockResolvedValueOnce(BUYER_ACTOR);
    mockedPrisma.enquiry.findMany.mockResolvedValueOnce([
      {
        id: ENQ_ID,
        intent: "BUY_ENQUIRY",
        message: "Seeking ready possession 4 BHK.",
        preferredContactMethod: "PHONE",
        preferredCallbackTime: "5 PM IST",
        status: "CLOSED_LOST",
        createdAt: new Date("2026-11-16T08:00:00Z"),
        respondedAt: new Date("2026-11-16T09:00:00Z"),
        property: {
          id: PROP_ID,
          slug: "dlf-phase-4-sky-residence",
          referenceCode: "BHM-101",
          title: "DLF Phase 4 Sky Residence",
          status: "ACTIVE",
          price: { toString: () => "24500000" },
          priceFrequency: "TOTAL",
          advertiserDisplayName: "Apex Properties",
          location: { city: "Gurugram", locality: "DLF Phase 4" },
          organization: null,
          media: [],
        },
        siteVisits: [],
      },
    ]);
    const buyerRes = await buyerEnquiriesGet();
    expect(buyerRes.status).toBe(200);
    const buyerJson = await buyerRes.json();
    expect(buyerJson.items[0].buyerStatusLabel).toBe("Closed");
    expect(JSON.stringify(buyerJson)).not.toContain("notes");

    // 2. SUPER_ADMIN audited contact reveal records immutable AuditLog
    mockedGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    mockedPrisma.enquiry.findUnique.mockResolvedValueOnce({
      id: ENQ_ID,
      guestName: "Aarav Verma",
      guestEmail: "aarav@example.com",
      guestPhone: "+919876543210",
      organizationId: null,
    });
    const revealRes = await adminCrmPost(
      new Request("http://localhost:3000/api/admin/crm", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ action: "REVEAL_CONTACT", enquiryId: ENQ_ID }),
      })
    );
    expect(revealRes.status).toBe(200);
    expect(mockedPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "admin.crm.contact_revealed" }),
      })
    );

    // 3. Unauthenticated guest blocked cleanly from admin settings (401)
    mockedGetCurrentActor.mockResolvedValueOnce(GUEST_ACTOR);
    const unauthSettingsRes = await adminCrmSettingsPut(
      new Request("http://localhost:3000/api/admin/crm/settings", {
        method: "PUT",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(unauthSettingsRes.status).toBe(401);

    // 4. CMS validation passes cleanly for CONTACT_ADVERTISER_CONFIG & CRM_PORTALS_CONFIG
    expect(
      cmsSectionSchema.parse({
        key: "contact-advertiser-config",
        type: "CONTACT_ADVERTISER_CONFIG",
        sortOrder: 0,
        isEnabled: true,
        payload: DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
      }).type
    ).toBe("CONTACT_ADVERTISER_CONFIG");
    expect(
      cmsSectionSchema.parse({
        key: "crm-portals-config",
        type: "CRM_PORTALS_CONFIG",
        sortOrder: 0,
        isEnabled: true,
        payload: DEFAULT_CRM_PORTALS_CMS_CONFIG,
      }).type
    ).toBe("CRM_PORTALS_CONFIG");
  });
});
