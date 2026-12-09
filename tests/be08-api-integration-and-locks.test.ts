import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockedGetCurrentActor,
  mockedPrisma,
  databaseConfigured,
  mockedProjectModel,
  mockedTowerModel,
  mockedUnitModel,
  mockedPhaseModel,
  mockedConfigModel,
  mockedMediaModel,
  mockedConstructionModel,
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
    mockedGetCurrentActor: vi.fn(),
    mockedPrisma: {
      $transaction: vi.fn(),
      user: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() },
      organization: { findFirst: vi.fn(), update: vi.fn() },
      organizationMembership: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
      organizationInvitation: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
      businessVerification: { findUnique: vi.fn() },
      property: { count: vi.fn(), findFirst: vi.fn() },
      enquiry: { findMany: vi.fn(), count: vi.fn() },
      enquiryAssignment: { updateMany: vi.fn(), create: vi.fn() },
      lead: { findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn() },
      leadActivity: { create: vi.fn() },
      siteVisit: { create: vi.fn() },
      location: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
      city: { findUnique: vi.fn() },
      locality: { findUnique: vi.fn() },
      notification: { create: vi.fn() },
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
  };
});

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

vi.mock("@/lib/db/mongodb", () => ({
  connectToMongoDB: vi.fn().mockResolvedValue(undefined),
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
  buildGeoJsonPoint: vi.fn(() => null),
}));

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { FEATURE_REGISTRY } from "@/modules/features/registry";
import { resetInMemoryFeatureStoreForTests } from "@/modules/features/service";
import { GET as builderOverviewGet } from "@/app/api/builder/overview/route";
import { GET as builderProjectsGet, POST as builderProjectsPost } from "@/app/api/builder/projects/route";
import { GET as builderProjectDetailGet } from "@/app/api/builder/projects/[id]/route";
import { POST as builderSubmitReviewPost } from "@/app/api/builder/projects/[id]/submit-review/route";
import { PUT as builderReraPut } from "@/app/api/builder/projects/[id]/rera/route";
import { GET as builderLeadsGet } from "@/app/api/builder/leads/route";
import { GET as builderTeamGet } from "@/app/api/builder/team/route";
import { POST as brokerBulkAssignPost } from "@/app/api/broker/leads/bulk-assign/route";
import { POST as brokerSiteVisitPost } from "@/app/api/broker/leads/[id]/site-visits/route";

const BUILDER_A: AuthorizationActor = {
  userId: "u_builder_a",
  roles: ["BUILDER"],
  organizations: [{ organizationId: "org_builder_a", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUILDER",
};

const BUILDER_B: AuthorizationActor = {
  userId: "u_builder_b",
  roles: ["BUILDER"],
  organizations: [{ organizationId: "org_builder_b", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BUILDER",
};

const BROKER_A: AuthorizationActor = {
  userId: "u_broker_a",
  roles: ["BROKER", "AGENCY_ADMIN"],
  organizations: [{ organizationId: "org_agency_a", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "BROKER",
};

function sameOriginReq(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: {
      origin: "http://localhost:3000",
      host: "localhost:3000",
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.TEST_PUBLIC_LAUNCH_MODE;
  resetInMemoryFeatureStoreForTests();
  databaseConfigured.mockReturnValue(true);
  mockedPrisma.platformFeatureFlag.findMany.mockResolvedValue([]);
  mockedPrisma.$transaction.mockImplementation(
    async (fn: (tx: typeof mockedPrisma) => unknown) => fn(mockedPrisma)
  );
  mockedPrisma.auditLog.create.mockResolvedValue({ id: "audit_1" });
});

describe("BE-08 API Integration, Multi-Tenant Isolation, CSRF & Feature-Lock Tests", () => {
  it("blocks unauthenticated (401) access to all new Builder & Broker APIs", async () => {
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);

    expect((await builderOverviewGet()).status).toBe(401);
    expect((await builderProjectsGet(new Request("http://localhost:3000/api/builder/projects"))).status).toBe(401);
    expect((await builderLeadsGet(new Request("http://localhost:3000/api/builder/leads"))).status).toBe(401);
    expect((await builderTeamGet()).status).toBe(401);
    expect(
      (
        await brokerBulkAssignPost(
          sameOriginReq("http://localhost:3000/api/broker/leads/bulk-assign", "POST", {
            leadIds: ["lead_1"],
            assignedToUserId: "u1",
          })
        )
      ).status
    ).toBe(401);
  });

  it("rejects cross-origin CSRF POST/PUT requests with 403", async () => {
    mockedGetCurrentActor.mockResolvedValue(BUILDER_A);
    const evilReq = new Request("http://localhost:3000/api/builder/projects", {
      method: "POST",
      headers: {
        origin: "https://evil-attacker.example",
        host: "localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({ name: "CSRF Attempt" }),
    });
    const res = await builderProjectsPost(evilReq);
    expect(res.status).toBe(403);

    const evilRera = new Request("http://localhost:3000/api/builder/projects/proj_a/rera", {
      method: "PUT",
      headers: {
        origin: "https://evil-attacker.example",
        host: "localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({ reraRecords: [] }),
    });
    expect((await builderReraPut(evilRera, { params: Promise.resolve({ id: "proj_a" }) })).status).toBe(403);
  });

  it("enforces cross-builder organization isolation (403) at the API route boundary", async () => {
    mockedGetCurrentActor.mockResolvedValue(BUILDER_B);
    mockedPrisma.user.findFirst.mockResolvedValue({
      id: BUILDER_B.userId,
      email: "b@example.com",
      fullName: "Builder B",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      roles: ["BUILDER"],
      profile: { accountType: "BUILDER" },
      builderProfile: { companyName: "Builder B Corp" },
      memberships: [
        {
          id: "mem_b",
          userId: BUILDER_B.userId,
          organizationId: "org_builder_b",
          role: "OWNER",
          status: "ACTIVE",
          organization: { id: "org_builder_b", name: "Builder B Corp", type: "BUILDER_DEVELOPER", status: "VERIFIED", deletedAt: null },
        },
      ],
    });
    mockedProjectModel.findOne.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        id: "proj_owned_by_a",
        organizationId: "org_builder_a",
        name: "Builder A Secret Project",
        deletedAt: null,
      }),
    });

    const getRes = await builderProjectDetailGet(
      new Request("http://localhost:3000/api/builder/projects/proj_owned_by_a"),
      { params: Promise.resolve({ id: "proj_owned_by_a" }) }
    );
    expect(getRes.status).toBe(403);

    const publishRes = await builderSubmitReviewPost(
      sameOriginReq("http://localhost:3000/api/builder/projects/proj_owned_by_a/submit-review", "POST", {
        action: "PUBLISH_DIRECT",
      }),
      { params: Promise.resolve({ id: "proj_owned_by_a" }) }
    );
    expect(publishRes.status).toBe(403);
  });

  it("enforces PUBLIC_LAUNCH_MODE=true feature locks (403) across Builder & Broker APIs", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    resetInMemoryFeatureStoreForTests();

    try {
      mockedGetCurrentActor.mockResolvedValue(BUILDER_A);
      expect((await builderOverviewGet()).status).toBe(403);
      expect((await builderProjectsGet(new Request("http://localhost:3000/api/builder/projects"))).status).toBe(403);
      expect((await builderLeadsGet(new Request("http://localhost:3000/api/builder/leads"))).status).toBe(403);
      expect((await builderTeamGet()).status).toBe(403);

      mockedGetCurrentActor.mockResolvedValue(BROKER_A);
      expect(
        (
          await brokerSiteVisitPost(
            sameOriginReq("http://localhost:3000/api/broker/leads/lead_1/site-visits", "POST", {
              scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
            }),
            { params: Promise.resolve({ id: "lead_1" }) }
          )
        ).status
      ).toBe(403);
    } finally {
      delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    }
  });

  it("Feature Lock Regression: preserves exact 27-feature registry defaults with ALL Future & Locked modules LOCKED", () => {
    expect(FEATURE_REGISTRY).toHaveLength(27);
    const activeKeys = FEATURE_REGISTRY.filter((f) => f.defaultLaunchState === "ACTIVE")
      .map((f) => f.featureKey)
      .sort();
    expect(activeKeys).toEqual([
      "admin_dashboard_auth",
      "admin_feature_management",
      "admin_media_library",
      "admin_property_management",
      "admin_website_cms",
      "public_website_core",
    ]);

    for (const lockedKey of [
      "broker_agency_dashboard",
      "builder_dashboard",
      "advanced_crm_modules",
      "admin_enquiries_and_listing_requests",
      "buyer_dashboard",
      "tenant_dashboard",
      "owner_dashboard",
      "subscriptions_management",
      "payments_and_checkout",
      "advertisement_management",
      "advanced_analytics",
      "ai_property_matching",
      "ai_chatbot",
      "whatsapp_automation",
      "ai_voice_calling",
    ]) {
      const def = FEATURE_REGISTRY.find((f) => f.featureKey === lockedKey);
      expect(def?.defaultLaunchState).not.toBe("ACTIVE");
    }
  });
});
