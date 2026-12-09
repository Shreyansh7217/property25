import type { OrganizationRoleType, PlatformRoleType } from "@/types";

/**
 * Granular Platform & Organization Permissions
 * Supports all 11 platform roles and 5 organization membership roles.
 */
export type PermissionCode =
  | "property:read_public"
  | "property:save"
  | "property:create_draft"
  | "property:publish_own"
  | "property:manage_org_inventory"
  | "property:moderate"
  | "project:create"
  | "project:manage_towers_units"
  | "enquiry:create"
  | "enquiry:read_own"
  | "enquiry:manage_org_leads"
  | "site_visit:request"
  | "site_visit:manage"
  | "organization:manage_members"
  | "organization:manage_billing"
  | "support:access_tickets"
  | "moderation:review_queue"
  | "admin:access_dashboard"
  | "admin:manage_users"
  | "admin:manage_system_settings"
  | "admin:view_audit_logs"
  | "admin:manage_cms_content"
  | "admin:manage_cms_settings"
  | "admin:manage_cms_media"
  | "admin:view_users"
  | "admin:suspend_users"
  | "admin:review_business_verifications"
  | "admin:manage_roles"
  | "admin:manage_taxonomy"
  | "admin:manage_locations"
  | "admin:manage_search";

const PLATFORM_ROLE_PERMISSIONS: Readonly<
  Record<PlatformRoleType, readonly PermissionCode[]>
> = {
  GUEST: ["property:read_public", "enquiry:create"],
  BUYER: [
    "property:read_public",
    "property:save",
    "enquiry:create",
    "enquiry:read_own",
    "site_visit:request",
  ],
  TENANT: [
    "property:read_public",
    "property:save",
    "enquiry:create",
    "enquiry:read_own",
    "site_visit:request",
  ],
  OWNER: [
    "property:read_public",
    "property:save",
    "property:create_draft",
    "property:publish_own",
    "enquiry:create",
    "enquiry:read_own",
    "site_visit:manage",
  ],
  BROKER: [
    "property:read_public",
    "property:save",
    "property:create_draft",
    "property:publish_own",
    "enquiry:read_own",
    "site_visit:manage",
  ],
  ADMIN: [
    "property:read_public",
    "property:moderate",
    "moderation:review_queue",
    "support:access_tickets",
    "admin:access_dashboard",
    "admin:view_users",
    "admin:suspend_users",
    "admin:review_business_verifications",
    "admin:manage_taxonomy",
    "admin:manage_locations",
    "admin:manage_search",
    "admin:manage_cms_content",
    "admin:manage_cms_media",
  ],
  AGENCY_ADMIN: [
    "property:read_public",
    "property:save",
    "property:create_draft",
    "property:publish_own",
    "property:manage_org_inventory",
    "enquiry:read_own",
    "enquiry:manage_org_leads",
    "site_visit:manage",
    "organization:manage_members",
    "organization:manage_billing",
  ],
  BUILDER: [
    "property:read_public",
    "property:create_draft",
    "property:publish_own",
    "property:manage_org_inventory",
    "project:create",
    "project:manage_towers_units",
    "enquiry:read_own",
    "enquiry:manage_org_leads",
    "site_visit:manage",
    "organization:manage_members",
    "organization:manage_billing",
  ],
  BUILDER_STAFF: [
    "property:read_public",
    "property:create_draft",
    "project:manage_towers_units",
    "enquiry:read_own",
    "enquiry:manage_org_leads",
    "site_visit:manage",
  ],
  SUPPORT_STAFF: [
    "property:read_public",
    "support:access_tickets",
  ],
  MODERATOR: [
    "property:read_public",
    "property:moderate",
    "moderation:review_queue",
  ],
  SUPER_ADMIN: [
    "property:read_public",
    "property:save",
    "property:create_draft",
    "property:publish_own",
    "property:manage_org_inventory",
    "property:moderate",
    "project:create",
    "project:manage_towers_units",
    "enquiry:create",
    "enquiry:read_own",
    "enquiry:manage_org_leads",
    "site_visit:request",
    "site_visit:manage",
    "organization:manage_members",
    "organization:manage_billing",
    "support:access_tickets",
    "moderation:review_queue",
    "admin:access_dashboard",
    "admin:manage_users",
    "admin:manage_system_settings",
    "admin:view_audit_logs",
    "admin:manage_cms_content",
    "admin:manage_cms_settings",
    "admin:manage_cms_media",
    "admin:view_users",
    "admin:suspend_users",
    "admin:review_business_verifications",
    "admin:manage_roles",
    "admin:manage_taxonomy",
    "admin:manage_locations",
    "admin:manage_search",
  ],
};

const ORGANIZATION_ROLE_PERMISSIONS: Readonly<
  Record<OrganizationRoleType, readonly PermissionCode[]>
> = {
  OWNER: [
    "property:manage_org_inventory",
    "project:create",
    "project:manage_towers_units",
    "enquiry:manage_org_leads",
    "site_visit:manage",
    "organization:manage_members",
    "organization:manage_billing",
  ],
  ADMIN: [
    "property:manage_org_inventory",
    "project:create",
    "project:manage_towers_units",
    "enquiry:manage_org_leads",
    "site_visit:manage",
    "organization:manage_members",
  ],
  MANAGER: [
    "property:manage_org_inventory",
    "project:manage_towers_units",
    "enquiry:manage_org_leads",
    "site_visit:manage",
  ],
  AGENT: [
    "property:create_draft",
    "enquiry:read_own",
    "site_visit:manage",
  ],
  STAFF: [
    "enquiry:read_own",
    "site_visit:manage",
  ],
};

export interface ActorOrganizationScope {
  organizationId: string;
  role: OrganizationRoleType;
  isActive: boolean;
}

export interface AuthorizationActor {
  userId: string | null;
  roles: readonly PlatformRoleType[];
  organizations: readonly ActorOrganizationScope[];
  isAuthenticated: boolean;
  activeRole?: PlatformRoleType | null;
}

/**
 * Resolves all platform permissions granted to an actor across their assigned roles.
 */
export function resolveActorPermissions(
  actor: AuthorizationActor,
  targetOrganizationId?: string
): Set<PermissionCode> {
  const effectiveRoles: readonly PlatformRoleType[] =
    actor.roles.length > 0 ? actor.roles : ["GUEST"];

  const permissions = new Set<PermissionCode>();

  for (const role of effectiveRoles) {
    const rolePerms = PLATFORM_ROLE_PERMISSIONS[role] ?? [];
    for (const perm of rolePerms) {
      permissions.add(perm);
    }
  }

  if (targetOrganizationId && actor.isAuthenticated) {
    const matchingMembership = actor.organizations.find(
      (org) => org.organizationId === targetOrganizationId && org.isActive
    );
    if (matchingMembership) {
      const orgPerms =
        ORGANIZATION_ROLE_PERMISSIONS[matchingMembership.role] ?? [];
      for (const perm of orgPerms) {
        permissions.add(perm);
      }
    }
  }

  return permissions;
}

/**
 * Checks if an actor holds a specific permission (optionally scoped to an organization).
 */
export function hasPermission(
  actor: AuthorizationActor,
  permission: PermissionCode,
  targetOrganizationId?: string
): boolean {
  const granted = resolveActorPermissions(actor, targetOrganizationId);
  return granted.has(permission);
}

/**
 * Checks if an actor holds at least one of the required platform roles.
 */
export function hasAnyRole(
  actor: AuthorizationActor,
  allowedRoles: readonly PlatformRoleType[]
): boolean {
  if (!actor.isAuthenticated) {
    return allowedRoles.includes("GUEST");
  }
  return actor.roles.some((role) => allowedRoles.includes(role));
}

