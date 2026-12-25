import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/modules/auth/broker-access",()=>({approveDefaultBrokerAccess:vi.fn(async()=>({approved:true,changed:false}))}));

const {
  mockedPrisma,
  databaseConfigured,
  mockedGetCurrentActor,
  mockedDeliverAgencyInviteEmail,
  mockedMailStatus,
} = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    user: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    userProfile: { upsert: vi.fn() },
    brokerProfile: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), update:vi.fn() },
    businessVerification: { findUnique: vi.fn(), updateMany: vi.fn() },
    roleAssignment: { updateMany: vi.fn() },
    userNotificationPreference: { upsert: vi.fn() },
    organization: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    organizationMembership: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    },
    organizationInvitation: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    propertyAssignment: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      groupBy: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    enquiryAssignment: {
      updateMany: vi.fn(),
      create: vi.fn(),
    },
    propertyPostingSettings: { findUnique: vi.fn() },
    property: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      update: vi.fn(),
    },
    propertyAnalyticsDaily: { findMany: vi.fn() },
    enquiry: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), update: vi.fn() },
    notification: { findMany: vi.fn(), count: vi.fn(), create: vi.fn() },
    cmsPage: { findFirst: vi.fn() },
    auditLog: { create: vi.fn(), findMany: vi.fn() },
  },
  databaseConfigured: vi.fn(),
  mockedGetCurrentActor: vi.fn(),
  mockedDeliverAgencyInviteEmail: vi.fn(),
  mockedMailStatus: vi.fn(),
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

vi.mock("@/modules/auth/email", () => ({
  deliverAgencyInvitationEmail: mockedDeliverAgencyInviteEmail,
  getAuthBaseUrl: vi.fn().mockReturnValue("http://localhost:3000"),
  getEmailConfigurationStatus: mockedMailStatus,
}));

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { GET as brokerOverviewGet } from "@/app/api/broker/overview/route";
import { POST as agencyPost } from "@/app/api/broker/agency/route";
import { GET as agencyTeamGet } from "@/app/api/broker/agency/team/route";
import { POST as agencyInvitePost } from "@/app/api/broker/agency/invitations/route";
import { POST as agencyAcceptPost } from "@/app/api/broker/agency/invitations/accept/route";
import { PATCH as agencyMemberPatch } from "@/app/api/broker/agency/members/[memberId]/route";
import { POST as agencyAssignPost } from "@/app/api/broker/agency/assignments/route";
import { GET as brokerPropertyDetailGet } from "@/app/api/broker/properties/[id]/route";
import { GET as brokerLeadsGet, PATCH as brokerLeadsPatch } from "@/app/api/broker/leads/route";
import { GET as brokerAnalyticsGet } from "@/app/api/broker/analytics/route";
import { PUT as brokerProfilePut } from "@/app/api/broker/profile/route";
import { GET as adminBrokersGet } from "@/app/api/admin/users/brokers/route";
import { GET as adminAgenciesGet } from "@/app/api/admin/agencies/route";
import { PATCH as adminAgencyStatusPatch } from "@/app/api/admin/agencies/[id]/status/route";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import { DEFAULT_BROKER_DASHBOARD_CMS_CONFIG } from "@/validations/broker-dashboard";

const brokerOwnerActor: AuthorizationActor = {
  userId: "user_broker_owner_1",
  roles: ["BROKER"],
  organizations: [{ organizationId: "org_a", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

const independentBrokerActor: AuthorizationActor = {
  userId: "user_broker_indep",
  roles: ["BROKER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BROKER",
};

const agentActor: AuthorizationActor = {
  userId: "user_agent_a",
  roles: ["BUYER"],
  organizations: [{ organizationId: "org_a", role: "AGENT", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const viewerStaffActor: AuthorizationActor = {
  userId: "user_staff_a",
  roles: ["BUYER"],
  organizations: [{ organizationId: "org_a", role: "STAFF", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const agencyBManagerActor: AuthorizationActor = {
  userId: "user_broker_b",
  roles: ["BROKER"],
  organizations: [{ organizationId: "org_b", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

const buyerActor: AuthorizationActor = {
  userId: "user_buyer_1",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const adminActor: AuthorizationActor = {
  userId: "user_admin_1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "SUPER_ADMIN",
};

function orgRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: "org_a",
    name: "Apex Realty Consultants",
    slug: "apex-realty-abc123",
    publicIdentifier: "apex-realty",
    legalName: "Apex Realty LLP",
    description: "Luxury brokerage across NCR",
    logoUrl: null,
    websiteUrl: "https://apexrealty.example.in",
    contactEmail: "desk@apexrealty.in",
    contactPhone: "+919876543210",
    reraRegistrationNo: "RERA-GRG-2026-001",
    gstin: "06AABCA1234F1Z5",
    headquartersCity: "Gurugram",
    address: "Cyber Hub Tower B",
    establishedYear: 2018,
    status: "VERIFIED",
    verificationReason: null,
    verifiedAt: new Date("2026-10-01T10:00:00Z"),
    createdAt: new Date("2026-09-15T10:00:00Z"),
    version: 1,
    deletedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.AUTH_SECRET = "prompt12-test-secret-key-minimum-32-bytes-long!";
  databaseConfigured.mockReturnValue(true);
  mockedPrisma.$transaction.mockImplementation(
    async (fn: (tx: typeof mockedPrisma) => unknown) => fn(mockedPrisma)
  );
  mockedPrisma.propertyPostingSettings.findUnique.mockResolvedValue({
    id: "default",
    allowAgencyCreation: true,
    agencyInvitationExpiryDays: 7,
    maxAgencyMembers: 50,
    requireAgencyVerificationForPosting: true,
    showBrokerAnalytics: true,
  });
  mockedPrisma.cmsPage.findFirst.mockResolvedValue(null);
  mockedPrisma.businessVerification.findUnique.mockResolvedValue(null);
  mockedPrisma.brokerProfile.findUnique.mockResolvedValue(null);
  mockedPrisma.organizationMembership.count.mockResolvedValue(1);
  mockedPrisma.auditLog.create.mockResolvedValue({ id: "audit_1" });
  mockedPrisma.notification.create.mockResolvedValue({ id: "notif_1" });
  mockedMailStatus.mockReturnValue({ configured: false, provider: "none" });
  mockedDeliverAgencyInviteEmail.mockResolvedValue({
    delivered: false,
    mode: "not_configured",
  });
});

describe("Prompt 12 Broker & Agency Management APIs & Security Controls", () => {
  it("Test A: blocks unauthenticated & non-broker Buyer accounts while rendering Independent Broker workspace", async () => {
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    const guestRes = await brokerOverviewGet();
    expect(guestRes.status).toBe(401);

    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: buyerActor.userId,
      fullName: "Neha Buyer",
      email: "neha@example.com",
      status: "ACTIVE",
      roles: ["BUYER"],
      profile: { accountType: "BUYER" },
      brokerProfile: null,
      businessVerification: [],
      memberships: [],
    });
    const buyerRes = await brokerOverviewGet();
    expect(buyerRes.status).toBe(403);

    mockedGetCurrentActor.mockResolvedValue(independentBrokerActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: independentBrokerActor.userId,
      fullName: "Vikram Malhotra",
      email: "vikram@example.com",
      status: "ACTIVE",
      roles: ["BROKER"],
      profile: { accountType: "BROKER" },
      brokerProfile: { agencyName: null, city: "Mumbai", reraRegistrationNo: "MHA-RERA-1", showPublicProfile: false },
      businessVerification: [{ status: "VERIFIED", decisionReason: null }],
      memberships: [],
    });
    mockedPrisma.brokerProfile.findUnique.mockResolvedValue({
      agencyName: null,
      businessEmail: "vikram@example.com",
      businessPhone: "+919876543210",
      city: "Mumbai",
      reraRegistrationNo: "MHA-RERA-1",
      displayName: "Vikram Malhotra",
      publicIdentifier: null,
      showPublicProfile: false,
    });
    mockedPrisma.businessVerification.findUnique.mockResolvedValue({
      status: "VERIFIED",
      submittedAt: new Date(),
      reviewedAt: new Date(),
      decisionReason: null,
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue(null);
    mockedPrisma.property.findMany.mockResolvedValue([]);
    mockedPrisma.property.groupBy.mockResolvedValue([]);
    mockedPrisma.property.count.mockResolvedValue(0);
    mockedPrisma.enquiry.count.mockResolvedValue(0);
    mockedPrisma.enquiry.findMany.mockResolvedValue([]);
    mockedPrisma.propertyAnalyticsDaily.findMany.mockResolvedValue([]);
    mockedPrisma.notification.findMany.mockResolvedValue([]);
    mockedPrisma.notification.count.mockResolvedValue(0);
    mockedPrisma.organizationInvitation.count.mockResolvedValue(0);

    const brokerRes = await brokerOverviewGet();
    expect(brokerRes.status).toBe(200);
    const body = await brokerRes.json();
    expect(body.mode).toBe("INDEPENDENT");
    expect(body.agency).toBeNull();
  });

  it("Test B: creates real estate agency with creator as OWNER and blocks duplicate active agency", async () => {
    mockedGetCurrentActor.mockResolvedValue(independentBrokerActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: independentBrokerActor.userId,
      fullName: "Vikram Malhotra",
      email: "vikram@example.com",
      status: "ACTIVE",
      roles: ["BROKER"],
      profile: { accountType: "BROKER" },
      memberships: [],
    });
    mockedPrisma.organization.create.mockResolvedValue({
      id: "org_new_1",
      name: "Vanguard Estates",
      slug: "vanguard-estates-abc",
      status: "PENDING_VERIFICATION",
    });
    mockedPrisma.organizationMembership.create.mockResolvedValue({ id: "mem_1" });
    mockedPrisma.brokerProfile.upsert.mockResolvedValue({ userId: independentBrokerActor.userId });

    const createRes = await agencyPost(
      new Request("http://localhost:3000/api/broker/agency", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          name: "Vanguard Estates",
          headquartersCity: "Gurugram",
          contactEmail: "contact@vanguardestates.in",
          contactPhone: "+919876543210",
          publicIdentifier: "vanguard-estates",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.status).toBe("PENDING_VERIFICATION");
    expect(mockedPrisma.organizationMembership.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          role: "OWNER",
          status: "ACTIVE",
        }),
      })
    );

    // Attempting second agency while already member returns 409 Conflict
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: independentBrokerActor.userId,
      fullName: "Vikram Malhotra",
      email: "vikram@example.com",
      status: "ACTIVE",
      roles: ["BROKER"],
      profile: { accountType: "BROKER" },
      memberships: [{ id: "mem_1", organizationId: "org_new_1", role: "OWNER" }],
    });
    const dupRes = await agencyPost(
      new Request("http://localhost:3000/api/broker/agency", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          name: "Second Agency",
          headquartersCity: "Noida",
          contactEmail: "desk@second.in",
          contactPhone: "+919876543211",
        }),
      })
    );
    expect(dupRes.status).toBe(409);
  });

  it("Test C: enforces invitation delivery honesty, email match, expiration, and single-use accept", async () => {
    // 1. Invite created cleanly by OWNER
    mockedGetCurrentActor.mockResolvedValue(brokerOwnerActor);
    mockedPrisma.user.findFirst.mockImplementation(async (args?: { where?: { id?: string } }) => {
      if (args?.where?.id === brokerOwnerActor.userId) {
        return {
          id: brokerOwnerActor.userId,
          fullName: "Owner A",
          email: "owner@apexrealty.in",
          status: "ACTIVE",
          roles: ["BROKER"],
          profile: { accountType: "BROKER" },
          memberships: [
            {
              id: "mem_owner",
              organizationId: "org_a",
              role: "OWNER",
              status: "ACTIVE",
              organization: orgRecord(),
            },
          ],
        };
      }
      return null;
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValueOnce(null);
    mockedPrisma.organizationMembership.count.mockResolvedValue(1);
    mockedPrisma.organizationInvitation.findFirst.mockResolvedValue(null);
    mockedPrisma.organizationInvitation.create.mockResolvedValue({
      id: "inv_1",
      inviteeEmail: "agent.new@apexrealty.in",
      intendedRole: "AGENT",
      expiresAt: new Date(Date.now() + 86_400_000),
      deliveryStatus: "NOT_CONFIGURED",
    });
    mockedPrisma.user.findUnique.mockResolvedValue(null);

    const inviteRes = await agencyInvitePost(
      new Request("http://localhost:3000/api/broker/agency/invitations", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          inviteeEmail: "agent.new@apexrealty.in",
          intendedRole: "AGENT",
        }),
      })
    );
    expect(inviteRes.status).toBe(201);
    const inviteJson = await inviteRes.json();
    expect(inviteJson.deliveryStatus).toBe("NOT_CONFIGURED");
    expect(inviteJson.mailConfigured).toBe(false);

    // 2. Wrong email user cannot claim invitation -> 403
    const rawToken = "secure-invite-token-123456";
    const tokenHash = hashOpaqueToken(rawToken);
    mockedGetCurrentActor.mockResolvedValue({
      userId: "user_wrong_email",
      roles: ["BUYER"],
      organizations: [],
      isAuthenticated: true,
      activeRole: "BUYER",
    });
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: "user_wrong_email",
      email: "intruder@other.in",
      fullName: "Intruder",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    });
    mockedPrisma.organizationInvitation.findUnique.mockResolvedValue({
      id: "inv_1",
      organizationId: "org_a",
      inviteeEmail: "agent.new@apexrealty.in",
      intendedRole: "AGENT",
      invitedByUserId: brokerOwnerActor.userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 86_400_000),
      acceptedAt: null,
      revokedAt: null,
      organization: orgRecord(),
    });

    const wrongEmailRes = await agencyAcceptPost(
      new Request("http://localhost:3000/api/broker/agency/invitations/accept", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ token: rawToken }),
      })
    );
    expect(wrongEmailRes.status).toBe(403);

    // 3. Correct verified invitee accepts once -> 200; concurrent second claim -> 409
    mockedGetCurrentActor.mockResolvedValue({
      userId: "user_agent_joiner",
      roles: ["BUYER"],
      organizations: [],
      isAuthenticated: true,
      activeRole: "BUYER",
    });
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: "user_agent_joiner",
      email: "agent.new@apexrealty.in",
      fullName: "New Agent",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    });
    mockedPrisma.organizationInvitation.updateMany.mockResolvedValue({ count: 1 });
    mockedPrisma.organizationMembership.upsert.mockResolvedValue({
      id: "mem_agent_joiner",
      organizationId: "org_a",
      role: "AGENT",
      status: "ACTIVE",
    });

    const acceptOkRes = await agencyAcceptPost(
      new Request("http://localhost:3000/api/broker/agency/invitations/accept", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ token: rawToken }),
      })
    );
    expect(acceptOkRes.status).toBe(200);
    const acceptJson = await acceptOkRes.json();
    expect(acceptJson.role).toBe("AGENT");

    // Reused/already accepted invitation fails 409
    mockedPrisma.organizationInvitation.findUnique.mockResolvedValue({
      id: "inv_1",
      organizationId: "org_a",
      inviteeEmail: "agent.new@apexrealty.in",
      intendedRole: "AGENT",
      invitedByUserId: brokerOwnerActor.userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 86_400_000),
      acceptedAt: new Date(),
      revokedAt: null,
      organization: orgRecord(),
    });
    const replayRes = await agencyAcceptPost(
      new Request("http://localhost:3000/api/broker/agency/invitations/accept", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ token: rawToken }),
      })
    );
    expect(replayRes.status).toBe(409);
  });

  it("Test D & E: blocks AGENT/STAFF mutations and cascades assignment deactivation when revoking member", async () => {
    // 1. STAFF viewer cannot invite or assign
    mockedGetCurrentActor.mockResolvedValue(viewerStaffActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: viewerStaffActor.userId,
      fullName: "Viewer Staff",
      email: "viewer@apexrealty.in",
      status: "ACTIVE",
      roles: ["BUYER"],
      profile: { accountType: "BUYER" },
      memberships: [
        {
          id: "mem_staff",
          organizationId: "org_a",
          role: "STAFF",
          status: "ACTIVE",
          organization: orgRecord(),
        },
      ],
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_staff",
      role: "STAFF",
      status: "ACTIVE",
      organization: orgRecord(),
    });

    const staffAssignRes = await agencyAssignPost(
      new Request("http://localhost:3000/api/broker/agency/assignments", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ propertyId: "cm1000000000000000000001", assignedToUserId: "user_agent_a" }),
      })
    );
    expect(staffAssignRes.status).toBe(403);

    // 2. AGENT cannot inspect team pending invitations list (`invitations` hidden)
    mockedGetCurrentActor.mockResolvedValue(agentActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: agentActor.userId,
      fullName: "Agent A",
      email: "agent@apexrealty.in",
      status: "ACTIVE",
      roles: ["BUYER"],
      profile: { accountType: "BUYER" },
      memberships: [
        {
          id: "mem_agent",
          organizationId: "org_a",
          role: "AGENT",
          status: "ACTIVE",
          organization: orgRecord(),
        },
      ],
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_agent",
      role: "AGENT",
      status: "ACTIVE",
      organization: orgRecord(),
    });
    mockedPrisma.organizationMembership.findMany.mockResolvedValue([]);
    mockedPrisma.propertyAssignment.groupBy.mockResolvedValue([]);

    const agentTeamRes = await agencyTeamGet(
      new Request("http://localhost:3000/api/broker/agency/team")
    );
    expect(agentTeamRes.status).toBe(200);
    const agentTeamJson = await agentTeamRes.json();
    expect(agentTeamJson.invitations).toEqual([]);

    // 3. OWNER revoking member cascades PropertyAssignment + EnquiryAssignment deactivation
    mockedGetCurrentActor.mockResolvedValue(brokerOwnerActor);
    mockedPrisma.user.findFirst.mockImplementation(async (args?: { where?: { id?: string } }) => {
      if (args?.where?.id === brokerOwnerActor.userId) {
        return {
          id: brokerOwnerActor.userId,
          fullName: "Owner A",
          email: "owner@apexrealty.in",
          status: "ACTIVE",
          roles: ["BROKER"],
          profile: { accountType: "BROKER" },
          memberships: [
            {
              id: "mem_owner",
              organizationId: "org_a",
              role: "OWNER",
              status: "ACTIVE",
              organization: orgRecord(),
            },
          ],
        };
      }
      return null;
    });
    mockedPrisma.organizationMembership.findFirst
      .mockResolvedValueOnce({
        id: "mem_agent",
        userId: agentActor.userId,
        organizationId: "org_a",
        role: "AGENT",
        status: "ACTIVE",
        user: { fullName: "Agent A", email: "agent@apexrealty.in" },
      });
    mockedPrisma.organizationMembership.update.mockResolvedValue({
      id: "mem_agent",
      role: "AGENT",
      status: "REMOVED",
    });
    mockedPrisma.propertyAssignment.updateMany.mockResolvedValue({ count: 2 });
    mockedPrisma.enquiryAssignment.updateMany.mockResolvedValue({ count: 1 });

    const revokeRes = await agencyMemberPatch(
      new Request("http://localhost:3000/api/broker/agency/members/mem_agent", {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ status: "REVOKED" }),
      }),
      { params: Promise.resolve({ memberId: "mem_agent" }) }
    );
    expect(revokeRes.status).toBe(200);
    expect(mockedPrisma.propertyAssignment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ organizationId: "org_a", assignedToUserId: agentActor.userId, isActive: true }),
        data: expect.objectContaining({ isActive: false }),
      })
    );
    expect(mockedPrisma.enquiryAssignment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ organizationId: "org_a", assignedToUserId: agentActor.userId, isActive: true }),
        data: expect.objectContaining({ isActive: false }),
      })
    );
  });

  it("Test F & G: enforces strict Cross-Agency Isolation (IDOR) and Suspended Agency mutation blocks", async () => {
    // 1. Agency B manager tries to inspect or assign Agency A property -> 403
    mockedGetCurrentActor.mockResolvedValue(agencyBManagerActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: agencyBManagerActor.userId,
      fullName: "Manager B",
      email: "ownerb@otheragency.in",
      status: "ACTIVE",
      roles: ["BROKER"],
      profile: { accountType: "BROKER" },
      memberships: [
        {
          id: "mem_b",
          organizationId: "org_b",
          role: "OWNER",
          status: "ACTIVE",
          organization: orgRecord({ id: "org_b", name: "Beta Realty" }),
        },
      ],
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_b",
      role: "OWNER",
      status: "ACTIVE",
      organization: orgRecord({ id: "org_b", name: "Beta Realty" }),
    });
    mockedPrisma.property.findFirst.mockResolvedValue({
      id: "prop_org_a",
      slug: "luxury-flat-a",
      referenceCode: "BHM-111",
      title: "Luxury Flat Org A",
      description: "Org A listing",
      status: "ACTIVE",
      version: 1,
      ownerId: brokerOwnerActor.userId,
      listedById: brokerOwnerActor.userId,
      organizationId: "org_a",
      organization: { id: "org_a", name: "Apex Realty", status: "VERIFIED" },
      location: { city: "Gurugram", locality: "DLF Phase 4", state: "Haryana" },
      categoryDefinition: { name: "Residential" },
      propertyTypeDefinition: { name: "Apartment" },
      owner: { id: brokerOwnerActor.userId, fullName: "Owner A" },
      listedBy: { id: brokerOwnerActor.userId, fullName: "Owner A" },
      assignments: [],
      media: [],
      moderationHistory: [],
      price: 25_000_000,
      priceFrequency: "ONE_TIME",
      bedrooms: 3,
      carpetAreaSqft: 1800,
      isVerified: true,
      moderationReason: null,
      listingPurposeCode: "BUY",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "APARTMENT",
      _count: { enquiries: 0, savedBy: 0 },
    });

    const idorDetailRes = await brokerPropertyDetailGet(
      new Request("http://localhost:3000/api/broker/properties/prop_org_a"),
      { params: Promise.resolve({ id: "prop_org_a" }) }
    );
    expect(idorDetailRes.status).toBe(403);

    const idorAssignRes = await agencyAssignPost(
      new Request("http://localhost:3000/api/broker/agency/assignments", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ propertyId: "cm1000000000000000000001", assignedToUserId: agencyBManagerActor.userId }),
      })
    );
    expect(idorAssignRes.status).toBe(403);

    // 2. Suspended Agency A OWNER blocked from mutating assignments -> 403
    mockedGetCurrentActor.mockResolvedValue(brokerOwnerActor);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: brokerOwnerActor.userId,
      fullName: "Owner A",
      email: "owner@apexrealty.in",
      status: "ACTIVE",
      roles: ["BROKER"],
      profile: { accountType: "BROKER" },
      memberships: [
        {
          id: "mem_owner",
          organizationId: "org_a",
          role: "OWNER",
          status: "ACTIVE",
          organization: orgRecord({ status: "SUSPENDED" }),
        },
      ],
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_owner",
      role: "OWNER",
      status: "ACTIVE",
      organization: orgRecord({ status: "SUSPENDED" }),
    });
    const suspendedAssignRes = await agencyAssignPost(
      new Request("http://localhost:3000/api/broker/agency/assignments", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ propertyId: "cm1000000000000000000001", assignedToUserId: agentActor.userId }),
      })
    );
    expect(suspendedAssignRes.status).toBe(403);
  });

  it("Test H, I & J: scopes Broker Leads/Analytics, assigns Enquiry to agent, and keeps default broker access after credential edits without role escalation", async () => {
    mockedGetCurrentActor.mockResolvedValue(brokerOwnerActor);
    mockedPrisma.user.findFirst.mockImplementation(async (args?: { where?: { id?: string } }) => {
      if (args?.where?.id === brokerOwnerActor.userId) {
        return {
          id: brokerOwnerActor.userId,
          fullName: "Owner A",
          email: "owner@apexrealty.in",
          status: "ACTIVE",
          roles: ["BROKER"],
          profile: { accountType: "BROKER" },
          memberships: [
            {
              id: "mem_owner",
              organizationId: "org_a",
              role: "OWNER",
              status: "ACTIVE",
              organization: orgRecord(),
            },
          ],
        };
      }
      return null;
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_owner",
      role: "OWNER",
      status: "ACTIVE",
      organization: orgRecord(),
    });

    // Leads GET
    mockedPrisma.enquiry.findMany.mockResolvedValue([
      {
        id: "cm2000000000000000000001",
        propertyId: "cm1000000000000000000001",
        name: "Rohan Buyer",
        email: "rohan@buyer.in",
        phone: "+919811111111",
        message: "Interested in scheduling a visit this weekend.",
        status: "NEW",
        source: "PROPERTY_DETAIL",
        createdAt: new Date("2026-11-10T10:00:00Z"),
        property: { id: "cm1000000000000000000001", slug: "flat-a", title: "Luxury Flat Org A", referenceCode: "BHM-111" },
        assignments: [],
      },
    ]);
    mockedPrisma.enquiry.count.mockResolvedValue(1);

    const leadsRes = await brokerLeadsGet(
      new Request("http://localhost:3000/api/broker/leads")
    );
    expect(leadsRes.status).toBe(200);
    const leadsBody = await leadsRes.json();
    expect(leadsBody.items).toHaveLength(1);
    expect(leadsBody.canAssignLeads).toBe(true);

    // Lead assign PATCH
    mockedPrisma.enquiry.findFirst.mockResolvedValue({
      id: "cm2000000000000000000001",
      propertyId: "cm1000000000000000000001",
      organizationId: "org_a",
      status: "NEW",
      property: { id: "cm1000000000000000000001", title: "Luxury Flat Org A", organizationId: "org_a" },
    });
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      userId: agentActor.userId,
      user: { fullName: "Agent A" },
    });
    mockedPrisma.enquiryAssignment.updateMany.mockResolvedValue({ count: 0 });
    mockedPrisma.enquiryAssignment.create.mockResolvedValue({ id: "eqa_1" });
    mockedPrisma.enquiry.update.mockResolvedValue({ id: "cm2000000000000000000001", status: "CONTACTED" });

    const leadAssignRes = await brokerLeadsPatch(
      new Request("http://localhost:3000/api/broker/leads", {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          enquiryId: "cm2000000000000000000001",
          assignedToUserId: agentActor.userId,
          note: "Follow up scheduled",
        }),
      })
    );
    expect(leadAssignRes.status).toBe(200);

    // Analytics GET
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_owner",
      role: "OWNER",
      status: "ACTIVE",
      organization: orgRecord(),
    });
    mockedPrisma.property.findMany.mockResolvedValue([
      {
        id: "cm1000000000000000000001",
        slug: "flat-a",
        title: "Luxury Flat Org A",
        referenceCode: "BHM-111",
        status: "ACTIVE",
        viewsTotal: 42,
        uniqueViewsTotal: 31,
        assignments: [],
        _count: { enquiries: 2, savedBy: 4 },
      },
    ]);
    const recentAnalyticsDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    mockedPrisma.propertyAnalyticsDaily.findMany.mockResolvedValue([
      { date: recentAnalyticsDate, viewsCount: 12, uniqueViewsCount: 9, enquiriesCount: 1, favoritesCount: 2 },
    ]);
    const analyticsRes = await brokerAnalyticsGet(
      new Request("http://localhost:3000/api/broker/analytics?rangeDays=30")
    );
    expect(analyticsRes.status).toBe(200);
    const analyticsJson = await analyticsRes.json();
    expect(analyticsJson.totals.viewsTotal).toBe(42);
    expect(analyticsJson.totals.periodViews).toBe(12);

    // Profile edits keep default broker access and invalidate the old public credential badge.
    mockedPrisma.brokerProfile.findUnique.mockResolvedValue({
      userId: brokerOwnerActor.userId,
      agencyName: "Apex Realty",
      businessEmail: "desk@apexrealty.in",
      businessPhone: "+919876543210",
      city: "Gurugram",
      reraRegistrationNo: "RERA-GRG-OLD",
    });
    mockedPrisma.user.update.mockResolvedValue({ id: brokerOwnerActor.userId });
    mockedPrisma.brokerProfile.upsert.mockResolvedValue({ userId: brokerOwnerActor.userId });
    mockedPrisma.businessVerification.updateMany.mockResolvedValue({ count: 1 });

    const profileRes = await brokerProfilePut(
      new Request("http://localhost:3000/api/broker/profile", {
        method: "PUT",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({
          fullName: "Owner A Updated",
          displayName: "Owner A",
          agencyName: "Apex Realty",
          businessEmail: "desk@apexrealty.in",
          businessPhone: "+919876543210",
          city: "Gurugram",
          reraRegistrationNo: "RERA-GRG-NEW-999",
          bio: "Experienced channel partner",
          operatingAreas: ["DLF Cyber City"],
          publicIdentifier: "owner-a-broker",
          publicContactPreference: "ENQUIRY_ONLY",
          showPublicProfile: true,
        }),
      })
    );
    expect(profileRes.status).toBe(200);
    const profileJson = await profileRes.json();
    expect(profileJson.complianceReReviewTriggered).toBe(false);
    expect(mockedPrisma.roleAssignment.updateMany).not.toHaveBeenCalled();
    expect(mockedPrisma.brokerProfile.update).toHaveBeenCalledWith({where:{userId:brokerOwnerActor.userId},data:{verifiedAt:null}});
    expect(mockedPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { fullName: "Owner A Updated" },
      })
    );
  });

  it("Test K & L: validates Super Admin Brokers/Agencies moderation & Broker Dashboard CMS fallback", async () => {
    // Non-admin blocked from admin endpoints
    mockedGetCurrentActor.mockResolvedValue(brokerOwnerActor);
    const forbiddenBrokers = await adminBrokersGet(
      new Request("http://localhost:3000/api/admin/users/brokers")
    );
    expect(forbiddenBrokers.status).toBe(403);

    // Super admin inspects agencies and transitions VERIFIED / SUSPENDED cleanly
    mockedGetCurrentActor.mockResolvedValue(adminActor);
    mockedPrisma.organization.findMany.mockResolvedValue([
      {
        ...orgRecord({ status: "PENDING_VERIFICATION" }),
        _count: { memberships: 2, properties: 1, enquiries: 0 },
        createdBy: { id: brokerOwnerActor.userId, fullName: "Owner A", email: "owner@apexrealty.in" },
      },
    ]);
    mockedPrisma.organization.count.mockResolvedValue(1);
    const agenciesRes = await adminAgenciesGet(
      new Request("http://localhost:3000/api/admin/agencies?status=PENDING_VERIFICATION")
    );
    expect(agenciesRes.status).toBe(200);
    const agenciesJson = await agenciesRes.json();
    expect(agenciesJson.items).toHaveLength(1);

    mockedPrisma.organization.findFirst.mockResolvedValue({
      ...orgRecord({ status: "PENDING_VERIFICATION", createdByUserId: brokerOwnerActor.userId }),
      memberships: [{ userId: brokerOwnerActor.userId }],
    });
    mockedPrisma.organization.update.mockResolvedValue({
      id: "org_a",
      name: "Apex Realty Consultants",
      status: "VERIFIED",
    });
    const approveRes = await adminAgencyStatusPatch(
      new Request("http://localhost:3000/api/admin/agencies/org_a/status", {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ decision: "VERIFIED", reason: "Verified Haryana RERA registration" }),
      }),
      { params: Promise.resolve({ id: "org_a" }) }
    );
    expect(approveRes.status).toBe(200);
    const approveJson = await approveRes.json();
    expect(approveJson.status).toBe("VERIFIED");

    // Reject without reason blocked 400
    const badRejectRes = await adminAgencyStatusPatch(
      new Request("http://localhost:3000/api/admin/agencies/org_a/status", {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ decision: "SUSPENDED", reason: "no" }),
      }),
      { params: Promise.resolve({ id: "org_a" }) }
    );
    expect(badRejectRes.status).toBe(400);

    // Broker Dashboard CMS config falls back cleanly to defaults when unpublished
    const cms = await getPublishedBrokerDashboardCmsConfig();
    expect(cms.config.welcomeHeading).toBe(DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.welcomeHeading);
    expect(cms.config.crmEmptyDescription).toContain("Prompt 13");
  });
});
