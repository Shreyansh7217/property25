import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURE_REGISTRY_MAP } from "@/modules/features/registry";
import type * as SessionModule from "@/lib/auth/session";
import type { AuthorizationActor } from "@/lib/auth/session";
import type * as AdminServiceModule from "@/modules/projects/admin-service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
} from "@/modules/properties/errors";

const mockGetCurrentActor = vi.fn<() => Promise<AuthorizationActor>>();
const mockListProjects = vi.fn();
const mockCreateProject = vi.fn();
const mockUpdateProject = vi.fn();
const mockTransitionStatus = vi.fn();
const mockCreateTower = vi.fn();
const mockCreateConfig = vi.fn();
const mockAttachMedia = vi.fn();
const mockUnlinkMedia = vi.fn();
const mockListDevelopers = vi.fn();
const mockCreateDeveloper = vi.fn();
const mockArchiveDeveloper = vi.fn();

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof SessionModule>("@/lib/auth/session");
  return {
    ...actual,
    getCurrentActor: () => mockGetCurrentActor(),
  };
});

vi.mock("@/modules/projects/admin-service", async () => {
  const actual = await vi.importActual<typeof AdminServiceModule>(
    "@/modules/projects/admin-service"
  );
  return {
    ...actual,
    listAdminProjects: (...args: unknown[]) => mockListProjects(...args),
    createAdminProject: (...args: unknown[]) => mockCreateProject(...args),
    updateAdminProject: (...args: unknown[]) => mockUpdateProject(...args),
    transitionAdminProjectStatus: (...args: unknown[]) => mockTransitionStatus(...args),
    createProjectTower: (...args: unknown[]) => mockCreateTower(...args),
    createUnitConfiguration: (...args: unknown[]) => mockCreateConfig(...args),
    attachProjectMediaItem: (...args: unknown[]) => mockAttachMedia(...args),
    unlinkProjectMediaItem: (...args: unknown[]) => mockUnlinkMedia(...args),
    listAdminDevelopers: (...args: unknown[]) => mockListDevelopers(...args),
    createAdminDeveloper: (...args: unknown[]) => mockCreateDeveloper(...args),
    archiveAdminDeveloper: (...args: unknown[]) => mockArchiveDeveloper(...args),
  };
});

const SUPER_ADMIN: AuthorizationActor = {
  isAuthenticated: true,
  userId: "sa_1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  activeRole: "SUPER_ADMIN",
};

const BUILDER: AuthorizationActor = {
  isAuthenticated: true,
  userId: "builder_1",
  roles: ["BUILDER"],
  organizations: [],
  activeRole: "BUILDER",
};

const GUEST: AuthorizationActor = {
  isAuthenticated: false,
  userId: null,
  roles: ["GUEST"],
  organizations: [],
  activeRole: null,
};

function makeJsonRequest(url: string, method: string, body?: unknown, includeOrigin = true) {
  const origin = new URL(url).origin;
  return new Request(url, {
    method,
    headers: {
      "content-type": "application/json",
      ...(includeOrigin ? { origin } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("BE-04 Phase 48 — Gated Admin Project & Developer API Integration + Lock Preservation", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("enforces default-deny rollout gate (403 FEATURE_LOCKED) when ENABLE_ADMIN_PROJECT_MANAGEMENT is unset", async () => {
    vi.stubEnv("ENABLE_ADMIN_PROJECT_MANAGEMENT", "");
    const { assertAdminProjectManagementAccess } = await import("@/lib/projects/rollout-gate");
    const { GET: getProjects } = await import("@/app/api/admin/projects/route");
    const { GET: getDevelopers } = await import("@/app/api/admin/developers/route");

    mockGetCurrentActor.mockResolvedValue(SUPER_ADMIN);
    mockListProjects.mockImplementation((actor: AuthorizationActor) => {
      assertAdminProjectManagementAccess(actor);
      return Promise.resolve({ items: [] });
    });
    mockListDevelopers.mockImplementation((actor: AuthorizationActor) => {
      assertAdminProjectManagementAccess(actor);
      return Promise.resolve({ items: [] });
    });

    const projRes = await getProjects(new Request("http://localhost:3005/api/admin/projects"));
    expect(projRes.status).toBe(403);
    expect((await projRes.json()).error).toBe("FEATURE_LOCKED");

    const devRes = await getDevelopers(new Request("http://localhost:3005/api/admin/developers"));
    expect(devRes.status).toBe(403);
    expect((await devRes.json()).error).toBe("FEATURE_LOCKED");
  });

  it("blocks CSRF missing-Origin (403), unauthenticated Guest (401), and Builder role (403)", async () => {
    vi.stubEnv("ENABLE_ADMIN_PROJECT_MANAGEMENT", "true");
    const { assertAdminProjectManagementAccess } = await import("@/lib/projects/rollout-gate");
    const { POST: postProject } = await import("@/app/api/admin/projects/route");

    mockCreateProject.mockImplementation((actor: AuthorizationActor) => {
      assertAdminProjectManagementAccess(actor);
      return Promise.resolve({ id: "p1" });
    });

    // Missing Origin -> 403 CSRF_FORBIDDEN
    mockGetCurrentActor.mockResolvedValue(SUPER_ADMIN);
    const csrfRes = await postProject(
      makeJsonRequest("http://localhost:3005/api/admin/projects", "POST", { name: "Test" }, false)
    );
    expect(csrfRes.status).toBe(403);
    expect((await csrfRes.json()).error).toBe("CSRF_REJECTED");

    // Anonymous Guest -> 401
    mockGetCurrentActor.mockResolvedValue(GUEST);
    const guestRes = await postProject(
      makeJsonRequest("http://localhost:3005/api/admin/projects", "POST", { name: "Test" }, true)
    );
    expect(guestRes.status).toBe(401);

    // Builder role -> 403 (Builder Dashboard remains locked)
    mockGetCurrentActor.mockResolvedValue(BUILDER);
    const builderRes = await postProject(
      makeJsonRequest("http://localhost:3005/api/admin/projects", "POST", { name: "Test" }, true)
    );
    expect(builderRes.status).toBe(403);
  });

  it("supports isolated authorized CRUD, concurrent edit 409 conflict, safe developer archive guard, and media soft-unlink", async () => {
    vi.stubEnv("ENABLE_ADMIN_PROJECT_MANAGEMENT", "true");
    mockGetCurrentActor.mockResolvedValue(SUPER_ADMIN);

    const { POST: postDeveloper } = await import("@/app/api/admin/developers/route");
    const { DELETE: deleteDeveloper } = await import("@/app/api/admin/developers/[id]/route");
    const { POST: postProject } = await import("@/app/api/admin/projects/route");
    const { PATCH: patchProject } = await import("@/app/api/admin/projects/[id]/route");
    const { PATCH: patchStatus } = await import("@/app/api/admin/projects/[id]/status/route");
    const { POST: postTower } = await import("@/app/api/admin/projects/[id]/towers/route");
    const { POST: postConfig } = await import("@/app/api/admin/projects/[id]/configurations/route");
    const { POST: postFloorPlan, DELETE: deleteFloorPlan } = await import(
      "@/app/api/admin/projects/[id]/floor-plans/route"
    );

    // 1. Developer creation (201)
    mockCreateDeveloper.mockResolvedValue({
      id: "dev_iso_1",
      slug: "isolated-test-dev",
      name: "Isolated Test Dev",
      status: "VERIFIED",
      version: 1,
    });
    const devRes = await postDeveloper(
      makeJsonRequest("http://localhost:3005/api/admin/developers", "POST", {
        name: "Isolated Test Dev",
        status: "VERIFIED",
      })
    );
    expect(devRes.status).toBe(201);

    // 2. Project creation returns DRAFT (201)
    mockCreateProject.mockResolvedValue({
      id: "proj_iso_1",
      slug: "isolated-project-bengaluru",
      status: "DRAFT",
      version: 1,
    });
    const projRes = await postProject(
      makeJsonRequest("http://localhost:3005/api/admin/projects", "POST", {
        name: "Isolated Project",
      })
    );
    expect(projRes.status).toBe(201);
    expect((await projRes.json()).status).toBe("DRAFT");

    // 3. Concurrent edit conflict returns 409 CONFLICT
    mockUpdateProject.mockRejectedValue(
      new PropertyConflictError("Concurrent edit conflict: version mismatch.")
    );
    const conflictRes = await patchProject(
      makeJsonRequest("http://localhost:3005/api/admin/projects/proj_iso_1", "PATCH", {
        name: "Stale Update",
        expectedVersion: 1,
      }),
      { params: Promise.resolve({ id: "proj_iso_1" }) }
    );
    expect(conflictRes.status).toBe(409);

    // 4. Tower & Configuration creation (201)
    mockCreateTower.mockResolvedValue({ id: "twr_1", projectId: "proj_iso_1", name: "Tower A", totalFloors: 14 });
    const twrRes = await postTower(
      makeJsonRequest("http://localhost:3005/api/admin/projects/proj_iso_1/towers", "POST", {
        name: "Tower A",
        totalFloors: 14,
      }),
      { params: Promise.resolve({ id: "proj_iso_1" }) }
    );
    expect(twrRes.status).toBe(201);

    mockCreateConfig.mockResolvedValue({ id: "cfg_1", configurationLabel: "3 BHK" });
    const cfgRes = await postConfig(
      makeJsonRequest("http://localhost:3005/api/admin/projects/proj_iso_1/configurations", "POST", {
        configurationLabel: "3 BHK",
      }),
      { params: Promise.resolve({ id: "proj_iso_1" }) }
    );
    expect(cfgRes.status).toBe(201);

    // 5. Floor plan attach & soft-unlink (preserving shared CmsAsset)
    mockAttachMedia.mockResolvedValue({ id: "med_1", mediaKind: "FLOOR_PLAN" });
    const fpRes = await postFloorPlan(
      makeJsonRequest("http://localhost:3005/api/admin/projects/proj_iso_1/floor-plans", "POST", {
        title: "3 BHK Plan",
        url: "https://res.cloudinary.com/demo/image/upload/v1/plan.png",
      }),
      { params: Promise.resolve({ id: "proj_iso_1" }) }
    );
    expect(fpRes.status).toBe(201);

    mockUnlinkMedia.mockResolvedValue({ id: "med_1", unlinked: true, sharedAssetPreserved: true });
    const unlinkRes = await deleteFloorPlan(
      makeJsonRequest(
        "http://localhost:3005/api/admin/projects/proj_iso_1/floor-plans?mediaItemId=med_1",
        "DELETE"
      ),
      { params: Promise.resolve({ id: "proj_iso_1" }) }
    );
    expect(unlinkRes.status).toBe(200);
    expect((await unlinkRes.json()).sharedAssetPreserved).toBe(true);

    // 6. Publish & Unpublish status transitions + Missing resource 404
    mockTransitionStatus.mockResolvedValueOnce({ id: "proj_iso_1", status: "ACTIVE", version: 2 });
    const pubRes = await patchStatus(
      makeJsonRequest("http://localhost:3005/api/admin/projects/proj_iso_1/status", "PATCH", {
        status: "ACTIVE",
      }),
      { params: Promise.resolve({ id: "proj_iso_1" }) }
    );
    expect(pubRes.status).toBe(200);

    mockTransitionStatus.mockRejectedValueOnce(new PropertyNotFoundError("Project not found."));
    const missingRes = await patchStatus(
      makeJsonRequest("http://localhost:3005/api/admin/projects/missing/status", "PATCH", {
        status: "DRAFT",
      }),
      { params: Promise.resolve({ id: "missing" }) }
    );
    expect(missingRes.status).toBe(404);

    // 7. Archive developer referenced by projects returns 409 Conflict
    mockArchiveDeveloper.mockRejectedValue(
      new PropertyConflictError("Cannot archive developer with linked projects.")
    );
    const archRes = await deleteDeveloper(
      makeJsonRequest("http://localhost:3005/api/admin/developers/dev_iso_1", "DELETE"),
      { params: Promise.resolve({ id: "dev_iso_1" }) }
    );
    expect(archRes.status).toBe(409);
  });

  it("BE-04 mandatory guardrail: ZERO changes to existing 27 feature registry defaults (Builder Dashboard & all locked modules remain locked)", () => {
    expect(FEATURE_REGISTRY_MAP.size).toBe(27);
    const activeKeys = Array.from(FEATURE_REGISTRY_MAP.values())
      .filter((f) => f.defaultLaunchState === "ACTIVE")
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
    expect(FEATURE_REGISTRY_MAP.get("builder_dashboard")?.defaultLaunchState).toBe("LOCKED");
    expect(FEATURE_REGISTRY_MAP.get("admin_locations")?.defaultLaunchState).toBe("LOCKED");
    expect(FEATURE_REGISTRY_MAP.get("admin_categories_and_fields")?.defaultLaunchState).toBe("LOCKED");
    expect(FEATURE_REGISTRY_MAP.get("admin_enquiries_and_listing_requests")?.defaultLaunchState).toBe("LOCKED");
  });
});
