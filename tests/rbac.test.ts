import { describe, expect, it } from "vitest";
import {
  hasAnyRole,
  hasPermission,
  resolveActorPermissions,
  type AuthorizationActor,
} from "@/lib/auth/rbac";
import {
  assertPermission,
  assertRole,
  AuthorizationError,
  GUEST_ACTOR,
} from "@/lib/auth/session";

describe("Security Foundation & Multi-Role RBAC Tests", () => {
  it("restricts GUEST_ACTOR strictly to public read and enquiry creation", () => {
    const perms = resolveActorPermissions(GUEST_ACTOR);
    expect(perms.has("property:read_public")).toBe(true);
    expect(perms.has("enquiry:create")).toBe(true);
    expect(perms.has("admin:access_dashboard")).toBe(false);
    expect(perms.has("property:moderate")).toBe(false);
  });

  it("throws 401 AuthorizationError when unauthenticated actor attempts admin or moderation operations", () => {
    expect(() =>
      assertRole(GUEST_ACTOR, ["SUPER_ADMIN", "MODERATOR"])
    ).toThrowError(AuthorizationError);

    expect(() =>
      assertPermission(GUEST_ACTOR, "admin:access_dashboard")
    ).toThrowError(AuthorizationError);
  });

  it("supports multi-role users and organization-scoped permissions", () => {
    const agencyBrokerActor: AuthorizationActor = {
      userId: "user_broker_1",
      roles: ["BUYER", "BROKER"],
      organizations: [
        {
          organizationId: "org_agency_1",
          role: "ADMIN",
          isActive: true,
        },
      ],
      isAuthenticated: true,
    };

    expect(hasAnyRole(agencyBrokerActor, ["BROKER"])).toBe(true);
    expect(hasPermission(agencyBrokerActor, "property:save")).toBe(true);
    expect(
      hasPermission(
        agencyBrokerActor,
        "organization:manage_members",
        "org_agency_1"
      )
    ).toBe(true);
    // Should NOT have org management permission on an unrelated organization
    expect(
      hasPermission(
        agencyBrokerActor,
        "organization:manage_members",
        "org_other_99"
      )
    ).toBe(false);
    // Should NOT have Super Admin privileges
    expect(hasPermission(agencyBrokerActor, "admin:manage_system_settings")).toBe(
      false
    );
  });
});

