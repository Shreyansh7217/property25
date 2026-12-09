import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as SessionModule from "@/lib/auth/session";
import type * as SocietiesServiceModule from "@/modules/societies/service";
import type { AuthorizationActor } from "@/lib/auth/session";
import { FEATURE_REGISTRY } from "@/modules/features/registry";
import {
  PropertyConflictError,
  PropertyNotFoundError,
} from "@/modules/properties/errors";

const { mockGetCurrentActor, mockListAdminSocieties, mockCreateAdminSociety, mockListPublicSocieties } =
  vi.hoisted(() => ({
    mockGetCurrentActor: vi.fn<() => Promise<AuthorizationActor>>(),
    mockListAdminSocieties: vi.fn(),
    mockCreateAdminSociety: vi.fn(),
    mockListPublicSocieties: vi.fn(),
  }));

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof SessionModule>(
    "@/lib/auth/session"
  );
  return {
    ...actual,
    getCurrentActor: mockGetCurrentActor,
  };
});

vi.mock("@/modules/societies/service", async () => {
  const actual = await vi.importActual<typeof SocietiesServiceModule>(
    "@/modules/societies/service"
  );
  return {
    ...actual,
    listAdminSocieties: async (...args: Parameters<typeof actual.listAdminSocieties>) => {
      // Enforce real access/rollout guard first, then return mocked data when enabled
      const { assertAdminSocietyManagementAccess } = await import(
        "@/lib/societies/rollout-gate"
      );
      assertAdminSocietyManagementAccess(args[0]);
      return mockListAdminSocieties(...args);
    },
    createAdminSociety: async (...args: Parameters<typeof actual.createAdminSociety>) => {
      const { assertAdminSocietyManagementAccess } = await import(
        "@/lib/societies/rollout-gate"
      );
      assertAdminSocietyManagementAccess(args[0]);
      return mockCreateAdminSociety(...args);
    },
    searchPublicSocieties: async (
      ...args: Parameters<typeof actual.searchPublicSocieties>
    ) => {
      const { assertPublicSocietyRolloutEnabled } = await import(
        "@/lib/societies/rollout-gate"
      );
      assertPublicSocietyRolloutEnabled();
      return mockListPublicSocieties(...args);
    },
  };
});

import { GET as publicSocietiesGet } from "@/app/api/societies/route";
import {
  GET as adminSocietiesGet,
  POST as adminSocietiesPost,
} from "@/app/api/admin/societies/route";
import {
  GET as stampEstimateGet,
  POST as stampEstimatePost,
} from "@/app/api/calculators/stamp-duty/estimate/route";
import {
  GET as adminStampRulesGet,
  POST as adminStampRulesPost,
} from "@/app/api/admin/stamp-duty-rules/route";
import { POST as adminStampPreviewPost } from "@/app/api/admin/stamp-duty-rules/preview/route";

const GUEST_ACTOR: AuthorizationActor = {
  isAuthenticated: false,
  userId: null,
  roles: ["GUEST"],
  organizations: [],
  activeRole: null,
};

const BUILDER_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "user_builder_1",
  roles: ["BUILDER"],
  organizations: [],
  activeRole: "BUILDER",
};

const SUPER_ADMIN_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "user_super_admin_1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  activeRole: "SUPER_ADMIN",
};

describe("BE-06 Phase 48 — Society & Stamp Duty APIs, Security, Rollout Gates & Feature Locks", () => {
  const origSocietyEnv = process.env.ENABLE_SOCIETY_ENGINE;
  const origStampDbEnv = process.env.ENABLE_STAMP_DUTY_DB_ENGINE;

  beforeEach(() => {
    delete process.env.ENABLE_SOCIETY_ENGINE;
    delete process.env.ENABLE_STAMP_DUTY_DB_ENGINE;
    mockGetCurrentActor.mockReset();
    mockListAdminSocieties.mockReset();
    mockCreateAdminSociety.mockReset();
    mockListPublicSocieties.mockReset();
  });

  afterEach(() => {
    if (origSocietyEnv === undefined) delete process.env.ENABLE_SOCIETY_ENGINE;
    else process.env.ENABLE_SOCIETY_ENGINE = origSocietyEnv;
    if (origStampDbEnv === undefined) delete process.env.ENABLE_STAMP_DUTY_DB_ENGINE;
    else process.env.ENABLE_STAMP_DUTY_DB_ENGINE = origStampDbEnv;
  });

  it("blocks /api/societies with 403 FEATURE_LOCKED under default-deny configuration", async () => {
    const res = await publicSocietiesGet(new Request("http://localhost:3005/api/societies"));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe("FEATURE_LOCKED");
  });

  it("serves /api/societies cleanly in isolated enabled mode", async () => {
    process.env.ENABLE_SOCIETY_ENGINE = "true";
    mockListPublicSocieties.mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      pageSize: 18,
    });
    const res = await publicSocietiesGet(
      new Request("http://localhost:3005/api/societies?city=Bengaluru")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(0);
  });

  it("enforces Auth (401), CSRF (403), RBAC (403), and Default-Deny Rollout Lock (403) on /api/admin/societies", async () => {
    // Guest GET -> 401
    mockGetCurrentActor.mockResolvedValueOnce(GUEST_ACTOR);
    expect(
      (await adminSocietiesGet(new Request("http://localhost:3005/api/admin/societies"))).status
    ).toBe(401);

    // Cross-origin POST -> 403 CSRF (blocked before getCurrentActor)
    const csrfRes = await adminSocietiesPost(
      new Request("http://localhost:3005/api/admin/societies", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example.com",
        },
        body: JSON.stringify({ name: "Test" }),
      })
    );
    expect(csrfRes.status).toBe(403);

    // Builder GET -> 403 FORBIDDEN
    mockGetCurrentActor.mockResolvedValueOnce(BUILDER_ACTOR);
    expect(
      (await adminSocietiesGet(new Request("http://localhost:3005/api/admin/societies"))).status
    ).toBe(403);

    // Super Admin GET with default-deny flag unset -> 403 FEATURE_LOCKED
    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    const lockedRes = await adminSocietiesGet(
      new Request("http://localhost:3005/api/admin/societies")
    );
    expect(lockedRes.status).toBe(403);
    expect((await lockedRes.json()).error).toBe("FEATURE_LOCKED");
  });

  it("maps service 409 CONFLICT and 404 NOT_FOUND cleanly on /api/admin/societies in isolated enabled mode", async () => {
    process.env.ENABLE_SOCIETY_ENGINE = "true";

    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    mockCreateAdminSociety.mockRejectedValueOnce(
      new PropertyConflictError("Duplicate slug conflict")
    );
    const conflictRes = await adminSocietiesPost(
      new Request("http://localhost:3005/api/admin/societies", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3005",
        },
        body: JSON.stringify({ name: "Duplicate Society" }),
      })
    );
    expect(conflictRes.status).toBe(409);

    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    mockListAdminSocieties.mockRejectedValueOnce(new PropertyNotFoundError("Missing"));
    const nfRes = await adminSocietiesGet(
      new Request("http://localhost:3005/api/admin/societies")
    );
    expect(nfRes.status).toBe(404);
  });

  it("computes verified estimates and rejects unsupported jurisdictions honestly on /api/calculators/stamp-duty/estimate", async () => {
    // Verified Maharashtra Mumbai Male ₹1Cr
    const mhRes = await stampEstimateGet(
      new Request(
        "http://localhost:3005/api/calculators/stamp-duty/estimate?stateCode=MH&subJurisdictionCode=MUMBAI_MCGM&transactionValueInr=10000000&buyerCategory=MALE&propertyCategory=RESIDENTIAL"
      )
    );
    expect(mhRes.status).toBe(200);
    const mhJson = await mhRes.json();
    expect(mhJson.ok).toBe(true);
    expect(mhJson.ruleSourceMode).toBe("VERIFIED_STATIC_FALLBACK");
    expect(mhJson.estimate.stampDuty.totalInr).toBe(600_000);
    expect(mhJson.estimate.registrationFee.totalInr).toBe(30_000);
    expect(mhJson.estimate.totalStatutoryEstimateInr).toBe(630_000);

    // Historical effective-date check: KA Urban on 2025-08-30 (1% Reg = ₹1,00,000) vs 2025-08-31 (2% = ₹2,00,000)
    const kaOldRes = await stampEstimatePost(
      new Request("http://localhost:3005/api/calculators/stamp-duty/estimate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stateCode: "KA",
          subJurisdictionCode: "URBAN_CORPORATION",
          transactionValueInr: 10_000_000,
          asOfDate: "2025-08-30",
        }),
      })
    );
    expect(kaOldRes.status).toBe(200);
    expect((await kaOldRes.json()).estimate.registrationFee.totalInr).toBe(100_000);

    // Unsupported state Haryana -> 422 UNSUPPORTED_JURISDICTION (NEVER ₹0!)
    const hrRes = await stampEstimateGet(
      new Request(
        "http://localhost:3005/api/calculators/stamp-duty/estimate?stateCode=HR&transactionValueInr=10000000"
      )
    );
    expect(hrRes.status).toBe(422);
    const hrJson = await hrRes.json();
    expect(hrJson.ok).toBe(false);
    expect(hrJson.errorCode).toBe("UNSUPPORTED_JURISDICTION");

    // Zero transaction value -> 400
    const badValRes = await stampEstimatePost(
      new Request("http://localhost:3005/api/calculators/stamp-duty/estimate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ stateCode: "KA", transactionValueInr: 0 }),
      })
    );
    expect(badValRes.status).toBe(400);
  });

  it("enforces Auth, CSRF, and default-deny lock on /api/admin/stamp-duty-rules* and runs safe preview in isolated enabled mode", async () => {
    // Guest -> 401
    mockGetCurrentActor.mockResolvedValueOnce(GUEST_ACTOR);
    expect(
      (await adminStampRulesGet(new Request("http://localhost:3005/api/admin/stamp-duty-rules")))
        .status
    ).toBe(401);

    // Cross-origin POST -> 403 CSRF (blocked before getCurrentActor)
    expect(
      (
        await adminStampRulesPost(
          new Request("http://localhost:3005/api/admin/stamp-duty-rules", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              origin: "https://attacker.example",
            },
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(403);

    // Super Admin with ENABLE_STAMP_DUTY_DB_ENGINE unset -> 403 FEATURE_LOCKED
    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    const lockedRes = await adminStampRulesGet(
      new Request("http://localhost:3005/api/admin/stamp-duty-rules")
    );
    expect(lockedRes.status).toBe(403);
    expect((await lockedRes.json()).error).toBe("FEATURE_LOCKED");

    // Isolated enabled preview sandbox: STATIC_PARITY_REPORT + SINGLE_FORMULA + reject invalid JS
    process.env.ENABLE_STAMP_DUTY_DB_ENGINE = "true";

    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    const parityRes = await adminStampPreviewPost(
      new Request("http://localhost:3005/api/admin/stamp-duty-rules/preview", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3005",
        },
        body: JSON.stringify({ mode: "STATIC_PARITY_REPORT" }),
      })
    );
    expect(parityRes.status).toBe(200);
    const parityJson = await parityRes.json();
    expect(parityJson.parity.passedCases).toBe(8);
    expect(parityJson.parity.totalCases).toBe(8);

    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    const singleRes = await adminStampPreviewPost(
      new Request("http://localhost:3005/api/admin/stamp-duty-rules/preview", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3005",
        },
        body: JSON.stringify({
          mode: "SINGLE_FORMULA",
          chargeType: "STAMP_DUTY",
          formula: { kind: "PERCENTAGE", ratePercent: 6, maxFeeInr: 400_000 },
          chargeableValueInr: 10_000_000,
        }),
      })
    );
    expect(singleRes.status).toBe(200);
    expect((await singleRes.json()).evaluation.totalInr).toBe(400_000);

    mockGetCurrentActor.mockResolvedValueOnce(SUPER_ADMIN_ACTOR);
    const badFormulaRes = await adminStampPreviewPost(
      new Request("http://localhost:3005/api/admin/stamp-duty-rules/preview", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3005",
        },
        body: JSON.stringify({
          mode: "SINGLE_FORMULA",
          formula: { kind: "EVAL_JS", code: "1+1" },
          chargeableValueInr: 10_000_000,
        }),
      })
    );
    expect(badFormulaRes.status).toBe(400);
  });

  it("MANDATORY FEATURE LOCK PRESERVATION — asserts zero changes to the 27-feature registry defaults", () => {
    expect(FEATURE_REGISTRY).toHaveLength(27);
    const defaultActive = FEATURE_REGISTRY.filter(
      (f) => f.defaultLaunchState === "ACTIVE"
    )
      .map((f) => f.featureKey)
      .sort();
    expect(defaultActive).toEqual([
      "admin_dashboard_auth",
      "admin_feature_management",
      "admin_media_library",
      "admin_property_management",
      "admin_website_cms",
      "public_website_core",
    ]);
    expect(
      FEATURE_REGISTRY.filter((f) => f.defaultLaunchState !== "ACTIVE")
    ).toHaveLength(21);
  });
});
