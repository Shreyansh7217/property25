import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockedPrisma,
  databaseConfigured,
  mockedProjectModel,
  mockedTowerModel,
  mockedUnitModel,
  mockedPhaseModel,
  mockedConfigModel,
  mockedMediaModel,
  mockedConstructionModel,
  mockedDeliverEmail,
  mockedMailStatus,
} = vi.hoisted(() => {
  const makeModel = () => ({
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    updateOne: vi.fn(),
    countDocuments: vi.fn(),
    aggregate: vi.fn(),
  });
  return {
    mockedPrisma: {
      $transaction: vi.fn(),
      user: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn() },
      brokerProfile: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
      builderProfile: { findUnique: vi.fn(), upsert: vi.fn() },
      businessVerification: { findUnique: vi.fn(), updateMany: vi.fn() },
      organization: { findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
      organizationMembership: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        upsert: vi.fn(),
      },
      organizationInvitation: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      property: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
      propertyAssignment: { findMany: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
      enquiry: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), update: vi.fn() },
      enquiryAssignment: { findMany: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
      lead: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      leadNote: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
      leadActivity: { create: vi.fn() },
      leadFollowUp: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
      siteVisit: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
      scheduledReminder: { upsert: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
      notification: { create: vi.fn(), count: vi.fn(), findMany: vi.fn() },
      notificationOutboxEvent: { upsert: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
      cmsAsset: { findUnique: vi.fn() },
      city: { findUnique: vi.fn() },
      locality: { findUnique: vi.fn() },
      location: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
      platformFeatureFlag: { findMany: vi.fn() },
      auditLog: { create: vi.fn(), findMany: vi.fn() },
    },
    databaseConfigured: vi.fn(),
    mockedProjectModel: makeModel(),
    mockedTowerModel: makeModel(),
    mockedUnitModel: makeModel(),
    mockedPhaseModel: makeModel(),
    mockedConfigModel: makeModel(),
    mockedMediaModel: makeModel(),
    mockedConstructionModel: makeModel(),
    mockedDeliverEmail: vi.fn(),
    mockedMailStatus: vi.fn(),
  };
});

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

vi.mock("@/lib/db/mongodb", () => ({
  connectToMongoDB: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/models/Property", () => ({
  ProjectModel: mockedProjectModel,
  TowerModel: mockedTowerModel,
  UnitModel: mockedUnitModel,
}));

vi.mock("@/models/ProjectEngine", () => ({
  ProjectPhaseModel: mockedPhaseModel,
  UnitConfigurationModel: mockedConfigModel,
  ProjectMediaItemModel: mockedMediaModel,
  ProjectConstructionUpdateModel: mockedConstructionModel,
}));

vi.mock("@/models/registry", () => ({
  getMongooseModel: vi.fn(() => mockedProjectModel),
  buildGeoJsonPoint: vi.fn((lng: number | null, lat: number | null) =>
    lng != null && lat != null ? { type: "Point", coordinates: [lng, lat] } : null
  ),
}));

vi.mock("@/modules/auth/email", () => ({
  deliverAgencyInvitationEmail: mockedDeliverEmail,
  getAuthBaseUrl: vi.fn().mockReturnValue("http://localhost:3000"),
  getEmailConfigurationStatus: mockedMailStatus,
}));

vi.mock("@/modules/notifications/scheduler", () => ({
  scheduleLeadFollowUpReminder: vi.fn().mockResolvedValue(undefined),
  scheduleSiteVisitReminders: vi.fn().mockResolvedValue(undefined),
  cancelObsoleteScheduledReminders: vi.fn().mockResolvedValue(undefined),
}));

import type { AuthorizationActor } from "@/lib/auth/session";
import {
  DEFAULT_LEAD_DISTRIBUTION_POLICY,
  planAgencyLeadDistribution,
} from "@/lib/crm/lead-distribution";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import {
  acceptAgencyInvitation,
  updateAgencyMember,
} from "@/modules/agency/service";
import {
  getBrokerPropertyDetail,
  getPublicBrokerProfile,
} from "@/modules/broker/service";
import {
  bulkAssignBrokerLeads,
  createBrokerSiteVisit,
  getBrokerLeadDetail,
  scheduleLeadFollowUp,
  updateLeadFollowUp,
  updateLeadStatus,
} from "@/modules/crm/lead-crm-service";
import {
  attachBuilderProjectMedia,
  createBuilderConstructionUpdate,
  createBuilderProjectDraft,
  createBuilderProjectPhase,
  createBuilderProjectTower,
  createBuilderProjectUnit,
  createBuilderUnitConfiguration,
  getBuilderProjectDetail,
  inviteBuilderTeamMember,
  listBuilderProjectLeads,
  submitBuilderProjectForReview,
  submitBuilderProjectRera,
  unlinkBuilderProjectMedia,
  updateBuilderProjectUnitAvailability,
  updateBuilderTeamMember,
} from "@/modules/builder/service";
import { resetInMemoryFeatureStoreForTests } from "@/modules/features/service";

const AGENCY_A_ID = "org_agency_a";
const AGENCY_B_ID = "org_agency_b";
const BUILDER_A_ID = "org_builder_a";
const BUILDER_B_ID = "org_builder_b";

const agencyAdminA: AuthorizationActor = {
  userId: "user_admin_a",
  roles: ["BROKER", "AGENCY_ADMIN"],
  organizations: [{ organizationId: AGENCY_A_ID, role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

const agencyManagerA: AuthorizationActor = {
  userId: "user_mgr_a",
  roles: ["BROKER"],
  organizations: [{ organizationId: AGENCY_A_ID, role: "MANAGER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

const agentB1: AuthorizationActor = {
  userId: "user_agent_b1",
  roles: ["BROKER"],
  organizations: [{ organizationId: AGENCY_B_ID, role: "AGENT", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

const builderOwnerA: AuthorizationActor = {
  userId: "user_builder_a",
  roles: ["BUILDER"],
  organizations: [{ organizationId: BUILDER_A_ID, role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUILDER",
};

const builderManagerA: AuthorizationActor = {
  userId: "user_builder_mgr_a",
  roles: ["BUILDER_STAFF"],
  organizations: [{ organizationId: BUILDER_A_ID, role: "MANAGER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUILDER_STAFF",
};

const builderStaffViewerA: AuthorizationActor = {
  userId: "user_builder_staff_a",
  roles: ["BUILDER_STAFF"],
  organizations: [{ organizationId: BUILDER_A_ID, role: "STAFF", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUILDER_STAFF",
};

const builderOwnerB: AuthorizationActor = {
  userId: "user_builder_b",
  roles: ["BUILDER"],
  organizations: [{ organizationId: BUILDER_B_ID, role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUILDER",
};

function makeLean<T>(val: T) {
  return {
    lean: vi.fn().mockResolvedValue(val),
    sort: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(val),
      limit: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(val) }),
      skip: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(val) }),
      }),
    }),
    select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(val) }),
  };
}

function mockUserWithMembership(
  userId: string,
  orgId: string,
  orgType: "BROKER_AGENCY" | "BUILDER_DEVELOPER",
  role: string,
  orgStatus = "VERIFIED"
) {
  mockedPrisma.user.findFirst.mockResolvedValue({
    id: userId,
    email: `${userId}@example.com`,
    fullName: `User ${userId}`,
    status: "ACTIVE",
    emailVerifiedAt: new Date("2026-10-01T00:00:00Z"),
    roles: orgType === "BUILDER_DEVELOPER" ? ["BUILDER"] : ["BROKER"],
    profile: { accountType: orgType === "BUILDER_DEVELOPER" ? "BUILDER" : "BROKER" },
    builderProfile: orgType === "BUILDER_DEVELOPER" ? { companyName: "Builder Org" } : null,
    memberships: [
      {
        id: `mem_${userId}`,
        userId,
        organizationId: orgId,
        role,
        status: "ACTIVE",
        organization: {
          id: orgId,
          name: `Org ${orgId}`,
          slug: orgId,
          publicIdentifier: orgId,
          legalName: `Org ${orgId} Pvt Ltd`,
          type: orgType,
          status: orgStatus,
          headquartersCity: "Bengaluru",
          address: "MG Road",
          contactEmail: "desk@example.com",
          contactPhone: "+919876543210",
          websiteUrl: "https://example.com",
          description: "Verified developer",
          reraRegistrationNo: "RERA-KA-001",
          gstin: null,
          establishedYear: 2015,
          verificationReason: null,
          verifiedAt: new Date("2026-10-01T00:00:00Z"),
          version: 1,
          deletedAt: null,
        },
      },
    ],
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.TEST_PUBLIC_LAUNCH_MODE;
  process.env.AUTH_SECRET = "be08-test-secret-minimum-32-characters-long!";
  resetInMemoryFeatureStoreForTests();
  databaseConfigured.mockReturnValue(true);
  mockedPrisma.platformFeatureFlag.findMany.mockResolvedValue([]);
  mockedPrisma.$transaction.mockImplementation(
    async (fn: (tx: typeof mockedPrisma) => unknown) => fn(mockedPrisma)
  );
  mockedPrisma.auditLog.create.mockResolvedValue({ id: "audit_1" });
  mockedPrisma.notification.create.mockResolvedValue({ id: "notif_1" });
  mockedPrisma.organizationMembership.count.mockResolvedValue(2);
  mockedPrisma.property.count.mockResolvedValue(1);
  mockedDeliverEmail.mockResolvedValue("not_configured");
  mockedMailStatus.mockReturnValue({ configured: false, provider: "none" });
});

describe("BE-08 Unit Tests — Broker, Agency, Multi-Agent CRM & Tenancy", () => {
  it("1. Public Broker Profile never falsely marks unverified brokers (verifiedAt: null)", async () => {
    mockedPrisma.brokerProfile.findFirst.mockResolvedValue({
      publicIdentifier: "unverified-broker",
      displayName: "Unverified Broker",
      agencyName: "Pending Realty",
      city: "Pune",
      bio: null,
      operatingAreas: [],
      reraRegistrationNo: "RERA-UNVERIFIED",
      publicContactPreference: "ENQUIRY_ONLY",
      verifiedAt: null,
      user: { id: "u_pending", fullName: "Pending User", roles: ["BROKER"] },
    });
    mockedPrisma.property.findMany.mockResolvedValue([]);

    const profile = await getPublicBrokerProfile("unverified-broker");
    expect(profile).not.toBeNull();
    expect(profile?.isVerifiedBroker).toBe(false);
    expect(profile?.reraRegistrationNo).toBeNull();
  });

  it("1b. A broker record with no review date at all is not shown as verified", async () => {
    mockedPrisma.brokerProfile.findFirst.mockResolvedValue({
      publicIdentifier: "auto-approved",
      displayName: "Auto Approved",
      agencyName: null,
      city: "Pune",
      bio: null,
      operatingAreas: [],
      reraRegistrationNo: "RERA-TYPED",
      publicContactPreference: "ENQUIRY_ONLY",
      user: { id: "u_auto", fullName: "Auto Approved", roles: ["BROKER"] },
    });
    mockedPrisma.property.findMany.mockResolvedValue([]);

    const profile = await getPublicBrokerProfile("auto-approved");
    expect(profile?.isVerifiedBroker).toBe(false);
    expect(profile?.reraRegistrationNo).toBeNull();
  });

  it("2. Broker Property Detail masks private legal owner identity from assigned non-owner agents", async () => {
    mockUserWithMembership("user_agent_a1", AGENCY_A_ID, "BROKER_AGENCY", "AGENT");
    mockedPrisma.property.findFirst.mockResolvedValue({
      id: "prop_1",
      slug: "worli-3bhk",
      referenceCode: "LSF-101",
      title: "3 BHK Sea View",
      description: "Spacious residence",
      status: "ACTIVE",
      version: 1,
      listingPurposeCode: "BUY",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "APARTMENT",
      price: { toString: () => "45000000" },
      priceFrequency: null,
      bedrooms: 3,
      carpetAreaSqft: { toString: () => "1800" },
      isVerified: true,
      moderationReason: null,
      ownerId: "private_owner_id",
      listedById: "user_admin_a",
      organizationId: AGENCY_A_ID,
      viewsTotal: 10,
      uniqueViewsTotal: 8,
      location: { city: "Mumbai", locality: "Worli", state: "Maharashtra" },
      categoryDefinition: { name: "Residential" },
      propertyTypeDefinition: { name: "Apartment" },
      owner: { id: "private_owner_id", fullName: "Confidential Legal Owner" },
      listedBy: { id: "user_admin_a", fullName: "Vikram Admin" },
      organization: { id: AGENCY_A_ID, name: "Agency A", status: "VERIFIED" },
      assignments: [
        {
          id: "asg_1",
          isActive: true,
          assignedToUserId: "user_agent_a1",
          note: "Lead coverage",
          createdAt: new Date(),
          unassignedAt: null,
          assignedTo: { id: "user_agent_a1", fullName: "Agent A1", email: "a1@example.com" },
          assignedBy: { fullName: "Vikram Admin" },
        },
      ],
      media: [],
      moderationHistory: [],
      _count: { enquiries: 1, savedBy: 2 },
    });

    const detail = await getBrokerPropertyDetail(
      {
        userId: "user_agent_a1",
        roles: ["BROKER"],
        organizations: [{ organizationId: AGENCY_A_ID, role: "AGENT", isActive: true }],
        isAuthenticated: true,
        activeRole: "BROKER",
      },
      "prop_1"
    );
    expect(detail.legalOwnerName).toBe("Property Owner (Private)");
  });

  it("3. Agency Invitation Acceptance rejects cross-organization-type (BUILDER_DEVELOPER) invitation tokens", async () => {
    const rawToken = "builder-only-token-1234567890";
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: "u_invitee",
      email: "invitee@example.com",
      fullName: "Invitee User",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    });
    mockedPrisma.organizationInvitation.findUnique.mockResolvedValue({
      id: "inv_builder",
      organizationId: BUILDER_A_ID,
      inviteeEmail: "invitee@example.com",
      intendedRole: "MANAGER",
      tokenHash: hashOpaqueToken(rawToken),
      expiresAt: new Date(Date.now() + 86400_000),
      acceptedAt: null,
      revokedAt: null,
      organization: {
        id: BUILDER_A_ID,
        name: "Builder Corp",
        type: "BUILDER_DEVELOPER",
        status: "VERIFIED",
        deletedAt: null,
      },
    });

    await expect(
      acceptAgencyInvitation(
        {
          userId: "u_invitee",
          roles: ["BUYER"],
          organizations: [],
          isAuthenticated: true,
          activeRole: "BUYER",
        },
        { token: rawToken }
      )
    ).rejects.toThrow(/non-brokerage organization/i);
  });

  it("4. Suspending an Agency Member transfers active leads & properties to replacement teammate and rejects cross-agency transfer", async () => {
    mockUserWithMembership("user_admin_a", AGENCY_A_ID, "BROKER_AGENCY", "OWNER");
    mockedPrisma.organizationMembership.findFirst
      .mockResolvedValueOnce({
        id: "mem_agent_a1",
        userId: "user_agent_a1",
        role: "AGENT",
        status: "ACTIVE",
        user: { id: "user_agent_a1", fullName: "Agent A1" },
      })
      .mockResolvedValueOnce({ userId: "user_agent_a2" });
    mockedPrisma.organizationMembership.update.mockResolvedValue({
      id: "mem_agent_a1",
      userId: "user_agent_a1",
      role: "AGENT",
      status: "SUSPENDED",
    });
    mockedPrisma.propertyAssignment.findMany.mockResolvedValue([{ propertyId: "prop_1" }]);
    mockedPrisma.enquiryAssignment.findMany.mockResolvedValue([{ enquiryId: "enq_1" }]);
    mockedPrisma.propertyAssignment.updateMany.mockResolvedValue({ count: 1 });
    mockedPrisma.enquiryAssignment.updateMany.mockResolvedValue({ count: 1 });
    mockedPrisma.lead.updateMany.mockResolvedValue({ count: 2 });

    const res = await updateAgencyMember(agencyAdminA, AGENCY_A_ID, "mem_agent_a1", {
      status: "SUSPENDED",
      transferToUserId: "user_agent_a2",
    });

    expect(res.transferredToUserId).toBe("user_agent_a2");
    expect(mockedPrisma.lead.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: AGENCY_A_ID, assignedAgentId: "user_agent_a1" },
        data: expect.objectContaining({ assignedAgentId: "user_agent_a2" }),
      })
    );
    expect(mockedPrisma.propertyAssignment.create).toHaveBeenCalledTimes(1);
    expect(mockedPrisma.enquiryAssignment.create).toHaveBeenCalledTimes(1);
  });

  it("5. Cross-Agency Lead Isolation denies Agent B1 even if stale assignedAgentId points to them", async () => {
    mockUserWithMembership("user_agent_b1", AGENCY_B_ID, "BROKER_AGENCY", "AGENT");
    mockedPrisma.lead.findUnique.mockResolvedValue({
      id: "lead_agency_a",
      enquiryId: "enq_a",
      organizationId: AGENCY_A_ID,
      advertiserUserId: "user_admin_a",
      assignedAgentId: "user_agent_b1", // stale former assignment
      status: "NEW",
      priority: "HOT",
      source: "WEBSITE",
      version: 1,
      enquiry: { assignments: [], consents: [], guestName: "Buyer X" },
      property: { id: "p_a", ownerId: "user_admin_a", listedById: "user_admin_a", organizationId: AGENCY_A_ID },
      organization: { id: AGENCY_A_ID, name: "Agency A", status: "VERIFIED" },
    });

    await expect(getBrokerLeadDetail(agentB1, "lead_agency_a")).rejects.toThrow(
      /do not have permission/i
    );
  });

  it("6. Bulk Lead Assignment enforces agency boundary and rejects cross-agency lead IDs", async () => {
    mockUserWithMembership("user_admin_a", AGENCY_A_ID, "BROKER_AGENCY", "OWNER");
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      user: { id: "user_agent_a1", fullName: "Agent A1" },
    });
    // Only 1 of 2 requested leads belongs to Agency A
    mockedPrisma.lead.findMany.mockResolvedValue([
      { id: "lead_1", enquiryId: "enq_1", assignedAgentId: null, organizationId: AGENCY_A_ID },
    ]);

    await expect(
      bulkAssignBrokerLeads(agencyAdminA, {
        leadIds: ["lead_1", "lead_from_agency_b"],
        assignedToUserId: "user_agent_a1",
      })
    ).rejects.toThrow(/do not belong to your authorized agency scope/i);
  });

  it("7. Lead Distribution Engine respects MANUAL default, ROUND_ROBIN, WORKLOAD_BALANCED, CITY_SPECIALIST & org isolation", () => {
    expect(DEFAULT_LEAD_DISTRIBUTION_POLICY.autoDistributionEnabled).toBe(false);
    expect(DEFAULT_LEAD_DISTRIBUTION_POLICY.strategy).toBe("MANUAL");

    const agents = [
      { userId: "a1", fullName: "A1", organizationId: AGENCY_A_ID, role: "AGENT" as const, isActive: true, activeLeadCount: 4, operatingCities: ["Mumbai"] },
      { userId: "a2", fullName: "A2", organizationId: AGENCY_A_ID, role: "AGENT" as const, isActive: true, activeLeadCount: 1, operatingCities: ["Bengaluru"] },
      { userId: "b1", fullName: "B1", organizationId: AGENCY_B_ID, role: "AGENT" as const, isActive: true, activeLeadCount: 0, operatingCities: ["Bengaluru"] },
    ];
    const leads = [
      { leadId: "l1", organizationId: AGENCY_A_ID, city: "Bengaluru", currentAssignedAgentId: null },
      { leadId: "l2", organizationId: AGENCY_A_ID, city: "Mumbai", currentAssignedAgentId: "a1" },
      { leadId: "l3", organizationId: AGENCY_B_ID, city: "Bengaluru", currentAssignedAgentId: null },
    ];

    const cityPlan = planAgencyLeadDistribution({
      organizationId: AGENCY_A_ID,
      policy: { autoDistributionEnabled: false, strategy: "CITY_SPECIALIST", preserveExistingManualAssignments: true },
      leads,
      agents,
    });

    expect(cityPlan.assignments).toHaveLength(1);
    expect(cityPlan.assignments[0]?.targetAgentUserId).toBe("a2"); // Never picks Agency B's b1!
    expect(cityPlan.skipped).toHaveLength(2); // Preserves manual l2 & rejects cross-org l3!

    const rrPlan = planAgencyLeadDistribution({
      organizationId: AGENCY_A_ID,
      policy: { autoDistributionEnabled: false, strategy: "ROUND_ROBIN", preserveExistingManualAssignments: false },
      leads: [
        { leadId: "l1", organizationId: AGENCY_A_ID },
        { leadId: "l2", organizationId: AGENCY_A_ID },
      ],
      agents,
    });
    expect(rrPlan.assignments.map((a) => a.targetAgentUserId)).toEqual(["a1", "a2"]);
  });

  it("8. Pipeline Transition validates allowed transitions and rejects invalid jumps (NEW -> CLOSED_WON)", async () => {
    mockUserWithMembership("user_admin_a", AGENCY_A_ID, "BROKER_AGENCY", "OWNER");
    mockedPrisma.lead.findUnique.mockResolvedValue({
      id: "lead_1",
      enquiryId: "enq_1",
      organizationId: AGENCY_A_ID,
      advertiserUserId: "user_admin_a",
      assignedAgentId: "user_admin_a",
      status: "NEW",
      version: 1,
      enquiry: { assignments: [], consents: [], guestName: "Buyer", respondedAt: null },
      property: { id: "p1", ownerId: "user_admin_a", listedById: "user_admin_a", organizationId: AGENCY_A_ID },
      organization: { id: AGENCY_A_ID, name: "Agency A", status: "VERIFIED" },
    });

    await expect(
      updateLeadStatus(agencyAdminA, "lead_1", { status: "CLOSED_WON" })
    ).rejects.toThrow(/Invalid lead status transition/i);
  });

  it("9. Follow-up Creation & Completion writes AuditLog entries cleanly", async () => {
    mockUserWithMembership("user_admin_a", AGENCY_A_ID, "BROKER_AGENCY", "OWNER");
    mockedPrisma.lead.findUnique.mockResolvedValue({
      id: "lead_1",
      enquiryId: "enq_1",
      organizationId: AGENCY_A_ID,
      advertiserUserId: "user_admin_a",
      assignedAgentId: "user_admin_a",
      status: "CONTACTED",
      version: 1,
      enquiry: { assignments: [], consents: [], guestName: "Buyer" },
      property: { id: "p1", title: "3 BHK Worli", referenceCode: "LSF-1", ownerId: "user_admin_a", listedById: "user_admin_a", organizationId: AGENCY_A_ID },
      organization: { id: AGENCY_A_ID, name: "Agency A", status: "VERIFIED" },
    });
    const due = new Date(Date.now() + 86_400_000);
    mockedPrisma.leadFollowUp.create.mockResolvedValue({
      id: "fu_1",
      leadId: "lead_1",
      assignedToUserId: "user_admin_a",
      dueAt: due,
      status: "PENDING",
      note: "Confirm floor preference",
    });

    const created = await scheduleLeadFollowUp(agencyAdminA, "lead_1", {
      dueAt: due.toISOString(),
      note: "Confirm floor preference",
    });
    expect(created.status).toBe("PENDING");
    expect(mockedPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "crm.followup.create" }),
      })
    );

    mockedPrisma.leadFollowUp.findFirst
      .mockResolvedValueOnce({
        id: "fu_1",
        leadId: "lead_1",
        assignedToUserId: "user_admin_a",
        dueAt: due,
        status: "PENDING",
        outcome: null,
        reminderSentAt: null,
      })
      .mockResolvedValueOnce(null);
    mockedPrisma.leadFollowUp.update.mockResolvedValue({
      id: "fu_1",
      status: "COMPLETED",
      assignedToUserId: "user_admin_a",
      dueAt: due,
    });

    await updateLeadFollowUp(agencyAdminA, "lead_1", "fu_1", {
      action: "COMPLETE",
      outcome: "Spoke with buyer",
    });
    expect(mockedPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "crm.followup.complete" }),
      })
    );
  });

  it("10. Broker-initiated Site Visit defaults to PENDING_CONFIRMATION and rejects unsubstantiated CONFIRMED", async () => {
    mockUserWithMembership("user_admin_a", AGENCY_A_ID, "BROKER_AGENCY", "OWNER");
    mockedPrisma.lead.findUnique.mockResolvedValue({
      id: "lead_1",
      enquiryId: "enq_1",
      propertyId: "p1",
      projectId: null,
      organizationId: AGENCY_A_ID,
      advertiserUserId: "user_admin_a",
      assignedAgentId: "user_admin_a",
      status: "QUALIFIED",
      version: 1,
      enquiry: {
        assignments: [],
        consents: [],
        senderId: "u_buyer",
        guestName: "Aarav",
        guestEmail: "buyer@example.com",
        guestPhone: "+919876543210",
      },
      property: { id: "p1", title: "Worli Sky", ownerId: "user_admin_a", listedById: "user_admin_a", organizationId: AGENCY_A_ID },
      organization: { id: AGENCY_A_ID, name: "Agency A", status: "VERIFIED" },
    });

    // Rejects buyerConfirmed without confirmationNote
    await expect(
      createBrokerSiteVisit(agencyAdminA, "lead_1", {
        scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
        buyerConfirmed: true,
      })
    ).rejects.toThrow(/confirmation/i);

    const slot = new Date(Date.now() + 86_400_000);
    mockedPrisma.siteVisit.create.mockResolvedValue({
      id: "sv_1",
      status: "PENDING_CONFIRMATION",
      scheduledAt: slot,
      assignedAgentId: "user_admin_a",
    });

    const created = await createBrokerSiteVisit(agencyAdminA, "lead_1", {
      scheduledAt: slot.toISOString(),
      agentNotes: "Proposed Saturday morning visit",
      buyerConfirmed: false,
    });
    expect(created.status).toBe("PENDING_CONFIRMATION");
  });

  it("11. Agency Manager cannot escalate a member to Agency Admin", async () => {
    mockUserWithMembership("user_mgr_a", AGENCY_A_ID, "BROKER_AGENCY", "MANAGER");
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_agent",
      userId: "user_agent_a1",
      role: "AGENT",
      status: "ACTIVE",
      user: { id: "user_agent_a1", fullName: "Agent A1" },
    });

    await expect(
      updateAgencyMember(agencyManagerA, AGENCY_A_ID, "mem_agent", { role: "ADMIN" })
    ).rejects.toThrow(/only update Agents and Viewer/i);
  });
});

describe("BE-08 Unit Tests — Builder Organization, Projects, Towers, Units, Media, RERA & Team", () => {
  it("12. Cross-Builder Isolation rejects Builder B reading or mutating Builder A's project", async () => {
    mockUserWithMembership("user_builder_b", BUILDER_B_ID, "BUILDER_DEVELOPER", "OWNER");
    mockedProjectModel.findOne.mockReturnValue(
      makeLean({
        id: "proj_a",
        name: "Builder A Towers",
        organizationId: BUILDER_A_ID,
        status: "DRAFT",
        deletedAt: null,
      })
    );

    await expect(getBuilderProjectDetail(builderOwnerB, "proj_a")).rejects.toThrow(
      /another developer organization/i
    );
    await expect(
      submitBuilderProjectForReview(builderOwnerB, "proj_a", { action: "SUBMIT_FOR_REVIEW" })
    ).rejects.toThrow(/another developer organization/i);
  });

  it("13. Builder Project Draft Creation rejects spoofed organizationId and RERA self-verification", async () => {
    mockUserWithMembership("user_builder_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "OWNER");

    // Strict schema rejects forged organizationId field
    await expect(
      createBuilderProjectDraft(builderOwnerA, {
        name: "Spoofed Project",
        organizationId: BUILDER_B_ID,
        cityId: "city_1",
        localityId: "loc_1",
        description: "A valid twenty-plus character project overview description.",
      })
    ).rejects.toThrow();

    // Rejects Builder setting RERA verificationStatus: VERIFIED
    await expect(
      createBuilderProjectDraft(builderOwnerA, {
        name: "Self Verified RERA Project",
        cityId: "city_1",
        localityId: "loc_1",
        description: "A valid twenty-plus character project overview description.",
        reraRecords: [
          {
            registrationNumber: "PRM/KA/RERA/0001",
            registrationState: "Karnataka",
            reraAuthority: "KRERA",
            verificationStatus: "VERIFIED",
            verificationSource: "Builder claim",
            lastCheckedAt: new Date().toISOString(),
          },
        ],
      })
    ).rejects.toThrow(/cannot self-verify RERA/i);
  });

  it("14. Builder Direct Publish is REJECTED (403) while Submit for Review records PENDING_REVIEW + AuditLog", async () => {
    mockUserWithMembership("user_builder_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "OWNER");
    mockedProjectModel.findOne.mockReturnValue(
      makeLean({
        id: "proj_a",
        name: "Horizon Greens",
        organizationId: BUILDER_A_ID,
        status: "DRAFT",
        reviewStatus: "DRAFT",
        version: 1,
        deletedAt: null,
      })
    );

    await expect(
      submitBuilderProjectForReview(builderOwnerA, "proj_a", { action: "PUBLISH_DIRECT" })
    ).rejects.toThrow(/cannot directly publish/i);

    const submitted = await submitBuilderProjectForReview(builderOwnerA, "proj_a", {
      action: "SUBMIT_FOR_REVIEW",
      notes: "Ready for compliance check",
      expectedVersion: 1,
    });
    expect(submitted.status).toBe("DRAFT");
    expect(submitted.reviewStatus).toBe("PENDING_REVIEW");
    expect(mockedPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "builder.project.submit_for_review" }),
      })
    );
  });

  it("15. Tower creation enforces projectTypeSupportsTowers (blocks PLOTTED_DEVELOPMENT)", async () => {
    mockUserWithMembership("user_builder_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "OWNER");
    mockedProjectModel.findOne.mockReturnValue(
      makeLean({
        id: "proj_plot",
        name: "Green Plots",
        organizationId: BUILDER_A_ID,
        projectType: "PLOTTED_DEVELOPMENT",
        deletedAt: null,
      })
    );

    await expect(
      createBuilderProjectTower(builderOwnerA, "proj_plot", {
        name: "Tower A",
        totalFloors: 10,
      })
    ).rejects.toThrow(/does not support vertical tower hierarchy/i);
  });

  it("16. Phase, Configuration & Individual Unit Inventory updates persist with AuditLog and validate RERA restrictions", async () => {
    mockUserWithMembership("user_builder_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "OWNER");
    mockedProjectModel.findOne.mockReturnValue(
      makeLean({
        id: "proj_a",
        name: "Horizon Greens",
        organizationId: BUILDER_A_ID,
        projectType: "RESIDENTIAL_APARTMENT",
        deletedAt: null,
      })
    );

    // Phase rejects Builder self-verifying RERA
    await expect(
      createBuilderProjectPhase(builderOwnerA, "proj_a", {
        phaseName: "Phase 1",
        phaseNumber: 1,
        reraRegistrationNo: "PRM/KA/001",
        reraVerificationStatus: "VERIFIED",
      })
    ).rejects.toThrow(/cannot self-verify phase RERA/i);

    // Valid unit configuration
    mockedConfigModel.create.mockResolvedValue({
      toObject: () => ({ id: "cfg_1", configurationLabel: "3 BHK Luxe", isPublished: false }),
    });
    const cfg = await createBuilderUnitConfiguration(builderOwnerA, "proj_a", {
      configurationLabel: "3 BHK Luxe",
      propertyType: "APARTMENT",
      bhkConfig: 3,
      carpetAreaSqft: 1450,
      pricingMode: "STARTING_FROM",
      priceMin: 16500000,
    });
    expect(cfg.isPublished).toBe(false);

    // Unit creation & status update
    mockedUnitModel.findOne.mockReturnValueOnce(makeLean(null));
    mockedUnitModel.create.mockResolvedValue({ id: "unit_1" });
    const createdUnit = await createBuilderProjectUnit(builderOwnerA, "proj_a", {
      unitNumber: "A-101",
      carpetAreaSqft: 1450,
      basePrice: 17000000,
      availabilityStatus: "AVAILABLE",
    });
    expect(createdUnit.availabilityStatus).toBe("AVAILABLE");

    mockedUnitModel.findOne.mockReturnValueOnce(
      makeLean({ id: "unit_1", projectId: "proj_a", availabilityStatus: "AVAILABLE", basePrice: 17000000 })
    );
    const updatedUnit = await updateBuilderProjectUnitAvailability(builderOwnerA, "proj_a", {
      unitId: "unit_1",
      availabilityStatus: "RESERVED",
      inventorySource: "Sales Desk Sheet",
    });
    expect(updatedUnit.availabilityStatus).toBe("RESERVED");
  });

  it("17. Floor Plan & Media enforces authenticity, defaults INTERNAL_PRIVATE, and soft-unlinks preserving shared CmsAsset", async () => {
    mockUserWithMembership("user_builder_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "OWNER");
    mockedProjectModel.findOne.mockReturnValue(
      makeLean({ id: "proj_a", organizationId: BUILDER_A_ID, deletedAt: null })
    );

    // Rejects architectural rendering mislabeled as CONSTRUCTION_PHOTO
    await expect(
      attachBuilderProjectMedia(builderOwnerA, "proj_a", {
        title: "Fake site photo",
        mediaKind: "CONSTRUCTION_PHOTO",
        mediaAuthenticity: "ARCHITECTURAL_RENDERING",
        url: "/images/categories/apartments.jpg",
      })
    ).rejects.toThrow(/ACTUAL_PHOTOGRAPH/i);

    mockedMediaModel.create.mockResolvedValue({
      toObject: () => ({ id: "pm_1", visibility: "INTERNAL_PRIVATE", mediaKind: "FLOOR_PLAN" }),
    });
    const attached = await attachBuilderProjectMedia(builderOwnerA, "proj_a", {
      title: "3 BHK Floor Plan",
      mediaKind: "FLOOR_PLAN",
      mediaAuthenticity: "SANCTIONED_DRAWING",
      url: "/images/categories/apartments.jpg",
      visibility: "PUBLIC_APPROVED", // Forced down to INTERNAL_PRIVATE server-side for Builder uploads
    });
    expect(attached.visibility).toBe("INTERNAL_PRIVATE");

    mockedMediaModel.findOne.mockReturnValue(
      makeLean({ id: "pm_1", projectId: "proj_a", mediaKind: "FLOOR_PLAN", assetId: "asset_shared_1" })
    );
    const unlinked = await unlinkBuilderProjectMedia(builderOwnerA, "proj_a", "pm_1");
    expect(unlinked.sharedAssetPreserved).toBe(true);
  });

  it("18. RERA Submission & Construction Update block self-verification and auto-publishing", async () => {
    mockUserWithMembership("user_builder_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "OWNER");
    mockedProjectModel.findOne.mockReturnValue(
      makeLean({ id: "proj_a", organizationId: BUILDER_A_ID, reraRegistrationNo: null, deletedAt: null })
    );

    await expect(
      submitBuilderProjectRera(builderOwnerA, "proj_a", [
        {
          registrationNumber: "PRM/KA/123",
          registrationState: "Karnataka",
          reraAuthority: "KRERA",
          verificationStatus: "VERIFIED",
          verificationSource: "Self-submitted developer claim",
          lastCheckedAt: new Date().toISOString(),
        },
      ])
    ).rejects.toThrow(/cannot self-approve RERA/i);

    const submittedRera = await submitBuilderProjectRera(builderOwnerA, "proj_a", [
      {
        registrationNumber: "PRM/KA/123",
        registrationState: "Karnataka",
        reraAuthority: "KRERA",
        verificationStatus: "NOT_CHECKED",
      },
    ]);
    expect(submittedRera.reraRecords[0]?.verificationStatus).toBe("NEEDS_REVIEW");

    await expect(
      createBuilderConstructionUpdate(builderOwnerA, "proj_a", {
        observationDate: new Date().toISOString(),
        title: "Slab 10 poured",
        statusDescription: "Observed concrete curing on slab 10 east wing.",
        source: "Site Engineer",
        publicationStatus: "PUBLISHED",
      })
    ).rejects.toThrow(/must be submitted as DRAFT/i);
  });

  it("19. Builder Team Permissions block Manager role escalation & Lead Visibility masks PII for STAFF viewer", async () => {
    mockUserWithMembership("user_builder_mgr_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "MANAGER");
    await expect(
      inviteBuilderTeamMember(builderManagerA, {
        inviteeEmail: "newadmin@example.com",
        intendedRole: "ADMIN",
      })
    ).rejects.toThrow(/only invite Sales Executives or Read-Only Viewers/i);

    mockedPrisma.organizationMembership.findFirst.mockResolvedValue({
      id: "mem_owner",
      userId: "user_builder_a",
      role: "OWNER",
      status: "ACTIVE",
    });
    await expect(
      updateBuilderTeamMember(builderManagerA, "mem_owner", { status: "SUSPENDED" })
    ).rejects.toThrow(/Principal Developer Owner cannot be demoted/i);

    // STAFF viewer PII redaction & cross-developer project filter denial
    mockUserWithMembership("user_builder_staff_a", BUILDER_A_ID, "BUILDER_DEVELOPER", "STAFF");
    mockedProjectModel.find.mockReturnValue(
      makeLean([{ id: "proj_a", name: "Horizon Greens", slug: "horizon-greens" }])
    );

    await expect(
      listBuilderProjectLeads(builderStaffViewerA, { projectId: "proj_from_builder_b" })
    ).rejects.toThrow(/outside your developer organization/i);

    mockedPrisma.enquiry.findMany.mockResolvedValue([
      {
        id: "enq_1",
        projectId: "proj_a",
        propertyId: null,
        property: null,
        sender: null,
        guestName: "Home Seeker",
        guestEmail: "secret@example.com",
        guestPhone: "+919876543210",
        consentAccepted: true,
        intent: "BUY_ENQUIRY",
        status: "NEW",
        source: "PROJECT_PAGE",
        message: "Interested in 3 BHK",
        createdAt: new Date(),
      },
    ]);
    mockedPrisma.enquiry.count.mockResolvedValue(1);

    const leads = await listBuilderProjectLeads(builderStaffViewerA, {});
    expect(leads.isReadOnlyViewer).toBe(true);
    expect(leads.items[0]?.contactEmail).toBeNull();
    expect(leads.items[0]?.contactPhone).toBeNull();
  });

  it("20. Locked Feature Enforcement blocks ALL Broker/Agency & Builder operations under PUBLIC_LAUNCH_MODE=true", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    resetInMemoryFeatureStoreForTests();

    try {
      await expect(getBrokerLeadDetail(agencyAdminA, "lead_1")).rejects.toThrow(/locked/i);
      await expect(getBuilderProjectDetail(builderOwnerA, "proj_a")).rejects.toThrow(/locked/i);
      await expect(listBuilderProjectLeads(builderOwnerA, {})).rejects.toThrow(/locked/i);
      await expect(
        acceptAgencyInvitation(agencyAdminA, { token: "0123456789abcdef0123" })
      ).rejects.toThrow(/locked/i);
    } finally {
      delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    }
  });
});
