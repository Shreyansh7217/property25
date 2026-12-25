/**
 * Property25 — Unified Super Admin Command Center Registry & RBAC Resolvers
 *
 * Unifies all 23 categories, 76 core panels (Categories 01–11), and 98 enumerated
 * advanced future capabilities (Categories 12–23) = 174 total definitions.
 *
 * GOVERNANCE GUARANTEES:
 * 1. Permission restrictions resolve strictly to `RESTRICTED` and are hidden
 *    from unauthorized admin roles — NEVER disguised as `COMING_SOON`.
 * 2. Already operational capabilities (including Feature Flag Management at
 *    `/admin/settings/features`) remain `AVAILABLE` and unlocked.
 * 3. Frontend registry metadata NEVER replaces server-side RBAC or API gates.
 */

import {
  resolveActorPermissions,
  type PermissionCode,
} from "@/lib/auth/rbac";
import type { PlatformRoleType } from "@/types";
import { SUPER_ADMIN_ADVANCED_FEATURES } from "./super-admin-advanced-features";
import { SUPER_ADMIN_CORE_PANELS } from "./super-admin-core-panels";
import type {
  AdminCategoryId,
  AdminCategoryMeta,
  AdminPanelDefinition,
  AdminPanelStatus,
  AdminSidebarTier,
} from "./super-admin-registry-types";

export * from "./super-admin-registry-types";
export { SUPER_ADMIN_CORE_PANELS } from "./super-admin-core-panels";
export { SUPER_ADMIN_ADVANCED_FEATURES } from "./super-admin-advanced-features";

export const SUPER_ADMIN_CATEGORIES: readonly AdminCategoryMeta[] = [
  // ===========================================================================
  // TIER 1 — MAIN WORKSPACE (Cat 01)
  // ===========================================================================
  {
    id: "platform-overview",
    number: 1,
    name: "Platform Overview",
    shortName: "Platform Overview",
    description:
      "Executive marketplace health, live inventory counts, pending approvals, and recent admin activity.",
    icon: "LayoutDashboard",
    tier: "MAIN_WORKSPACE",
    sectionKind: "CORE",
    displayOrder: 1,
  },

  // ===========================================================================
  // TIER 2 — CORE PLATFORM MANAGEMENT (Cats 02–10)
  // ===========================================================================
  {
    id: "user-management",
    number: 2,
    name: "User Management",
    shortName: "Users & Accounts",
    description:
      "Account directory, brokers, property owners, buyers, KYC approvals, and suspension controls.",
    icon: "Users",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 2,
  },
  {
    id: "property-management",
    number: 3,
    name: "Property Management",
    shortName: "Properties",
    description:
      "Marketplace inventory, moderation queues, featured inventory, categories, and property attributes.",
    icon: "Building2",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 3,
  },
  {
    id: "lead-enquiry-management",
    number: 4,
    name: "Lead and Enquiry Management",
    shortName: "Leads & Enquiries",
    description:
      "Inbound buyer enquiries, broker lead allocations, lead quality review, and activity audit trails.",
    icon: "MessageSquareText",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 4,
  },
  {
    id: "projects-developers",
    number: 5,
    name: "Projects and Developers",
    shortName: "Projects & Builders",
    description:
      "New residential/commercial developments, developer verification, floor plans, and unit configurations.",
    icon: "HardHat",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 5,
  },
  {
    id: "location-management",
    number: 6,
    name: "Location Management",
    shortName: "Locations",
    description:
      "All-India hierarchy covering States, UTs, Districts, Cities, Localities, and search aliases.",
    icon: "MapPin",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 6,
  },
  {
    id: "payments-revenue",
    number: 7,
    name: "Payments and Revenue",
    shortName: "Payments & Revenue",
    description:
      "Commercial ledgers, broker transactions, ₹25 early-access offers, subscriptions, and listing pricing.",
    icon: "CreditCard",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 7,
  },
  {
    id: "website-cms",
    number: 8,
    name: "Website CMS",
    shortName: "Website CMS",
    description:
      "Homepage composition, visual page builder, media library, branding, blog, FAQs, and legal pages.",
    icon: "LayoutTemplate",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 8,
  },
  {
    id: "analytics-reports",
    number: 9,
    name: "Analytics and Reports",
    shortName: "Analytics & Reports",
    description:
      "Platform traffic, listing performance, broker conversions, revenue tracking, and export reporting.",
    icon: "BarChart3",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 9,
  },
  {
    id: "support-moderation",
    number: 10,
    name: "Support and Moderation",
    shortName: "Support & Safety",
    description:
      "Customer support tickets, abuse reports, contact inbox, feedback, and escalation governance.",
    icon: "LifeBuoy",
    tier: "CORE_MANAGEMENT",
    sectionKind: "CORE",
    displayOrder: 10,
  },

  // ===========================================================================
  // TIER 4 — ADMINISTRATION (Cat 11)
  // ===========================================================================
  {
    id: "administration-security",
    number: 11,
    name: "Administration and Security",
    shortName: "Admin & Security",
    description:
      "Administrator accounts, RBAC permissions, audit logs, security posture, and core platform settings.",
    icon: "ShieldCheck",
    tier: "ADMINISTRATION",
    sectionKind: "CORE",
    displayOrder: 11,
  },

  // ===========================================================================
  // TIER 3 — FUTURE EXPANSION (Cats 12–23)
  // ===========================================================================
  {
    id: "ai-command-center",
    number: 12,
    name: "AI Command Center",
    shortName: "AI Command Center",
    description:
      "Planned human-in-the-loop AI operations for moderation assistance, fraud triage, and search quality.",
    icon: "Sparkles",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 12,
  },
  {
    id: "marketing-growth",
    number: 13,
    name: "Marketing and Growth",
    shortName: "Marketing & Growth",
    description:
      "Planned omnichannel campaign orchestration, WhatsApp/SMS broadcasts, referrals, and attribution.",
    icon: "Megaphone",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 13,
  },
  {
    id: "communication-center",
    number: 14,
    name: "Communication Center",
    shortName: "Communications",
    description:
      "Planned governed voice outreach, call telemetry, IVR routing, chat oversight, and template approvals.",
    icon: "PhoneCall",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 14,
  },
  {
    id: "advanced-crm",
    number: 15,
    name: "Advanced CRM",
    shortName: "Advanced CRM",
    description:
      "Planned enterprise lead distribution, territory queues, broker SLA scoring, and lifecycle funnels.",
    icon: "Target",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 15,
  },
  {
    id: "financial-operations",
    number: 16,
    name: "Financial Operations",
    shortName: "Financial Ops",
    description:
      "Planned gateway settlement reconciliation, GST tax ledgers, automated invoicing, and commission splits.",
    icon: "Landmark",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 16,
  },
  {
    id: "trust-safety-compliance",
    number: 17,
    name: "Trust Safety and Compliance",
    shortName: "Trust & Compliance",
    description:
      "Planned anti-fraud scoring, duplicate detection, RERA governance, advanced KYC, and privacy requests.",
    icon: "Scale",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 17,
  },
  {
    id: "seo-growth-intelligence",
    number: 18,
    name: "SEO and Growth Intelligence",
    shortName: "SEO & Growth Intel",
    description:
      "Planned programmatic city landing governance, dynamic sitemaps, schema validation, and Core Web Vitals.",
    icon: "Search",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 18,
  },
  {
    id: "advertising-management",
    number: 19,
    name: "Advertising Management",
    shortName: "Ad Management",
    description:
      "Planned sponsored builder banners, promoted placements, agency ad budgets, and campaign ROI telemetry.",
    icon: "Presentation",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 19,
  },
  {
    id: "platform-infrastructure",
    number: 20,
    name: "Platform Infrastructure",
    shortName: "Infrastructure",
    description:
      "Feature flag governance alongside planned health monitoring, queue operations, API keys, and backups.",
    icon: "Server",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 20,
  },
  {
    id: "business-operations",
    number: 21,
    name: "Business Operations",
    shortName: "Business Ops",
    description:
      "Planned city launch readiness, enterprise agencies, onboarding pipelines, and franchise workspaces.",
    icon: "Briefcase",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 21,
  },
  {
    id: "property-services-ecosystem",
    number: 22,
    name: "Property Services Ecosystem",
    shortName: "Property Services",
    description:
      "Planned partner directories for home loans, legal verification, interiors, movers, and home inspection.",
    icon: "Wrench",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 22,
  },
  {
    id: "product-intelligence",
    number: 23,
    name: "Product Intelligence",
    shortName: "Product Intel",
    description:
      "Planned privacy-respecting funnel telemetry, A/B experiments, search demand analytics, and cohorts.",
    icon: "Activity",
    tier: "FUTURE_EXPANSION",
    sectionKind: "ADVANCED",
    displayOrder: 23,
  },
] as const;

export const SUPER_ADMIN_COMPLETE_REGISTRY: readonly AdminPanelDefinition[] = [
  ...SUPER_ADMIN_CORE_PANELS,
  ...SUPER_ADMIN_ADVANCED_FEATURES,
];

const CATEGORY_MAP = new Map<AdminCategoryId, AdminCategoryMeta>(
  SUPER_ADMIN_CATEGORIES.map((category) => [category.id, category])
);

const PANEL_MAP = new Map<string, AdminPanelDefinition>(
  SUPER_ADMIN_COMPLETE_REGISTRY.map((panel) => [panel.id, panel])
);

export interface AdminActorPermissionContext {
  readonly roles: readonly PlatformRoleType[];
  readonly permissions: ReadonlySet<PermissionCode>;
}

const DEFAULT_SUPER_ADMIN_CONTEXT: AdminActorPermissionContext = {
  roles: ["SUPER_ADMIN"],
  permissions: resolveActorPermissions({
    userId: null,
    roles: ["SUPER_ADMIN"],
    organizations: [],
    isAuthenticated: true,
    activeRole: "SUPER_ADMIN",
  }),
};

export function buildDefaultSuperAdminActorContext(): AdminActorPermissionContext {
  return DEFAULT_SUPER_ADMIN_CONTEXT;
}

export function buildAdminActorPermissionContext(input?: {
  roles?: readonly PlatformRoleType[];
  permissions?: readonly PermissionCode[];
}): AdminActorPermissionContext {
  if (!input?.roles || input.roles.length === 0) {
    return DEFAULT_SUPER_ADMIN_CONTEXT;
  }
  const perms =
    input.permissions && input.permissions.length > 0
      ? new Set<PermissionCode>(input.permissions)
      : resolveActorPermissions({
          userId: null,
          roles: input.roles,
          organizations: [],
          isAuthenticated: true,
          activeRole: input.roles[0] ?? null,
        });

  return {
    roles: input.roles,
    permissions: perms,
  };
}

/**
 * Resolves the effective status of a panel for a given admin actor.
 *
 * CRITICAL SECURITY INVARIANT:
 * If the actor lacks the required role or any required permission, the panel
 * ALWAYS resolves to `RESTRICTED` — NEVER `COMING_SOON`.
 */
export function resolveAdminPanelEffectiveStatus(
  panel: AdminPanelDefinition,
  actorContext: AdminActorPermissionContext = DEFAULT_SUPER_ADMIN_CONTEXT
): AdminPanelStatus {
  const hasAllowedRole = actorContext.roles.some((role) =>
    panel.allowedRoles.includes(role)
  );
  if (!hasAllowedRole) {
    return "RESTRICTED";
  }

  const hasAllPermissions = panel.requiredPermissions.every((perm) =>
    actorContext.permissions.has(perm)
  );
  if (!hasAllPermissions) {
    return "RESTRICTED";
  }

  return panel.status;
}

export function canAdminViewPanel(
  panel: AdminPanelDefinition,
  actorContext: AdminActorPermissionContext = DEFAULT_SUPER_ADMIN_CONTEXT
): boolean {
  return resolveAdminPanelEffectiveStatus(panel, actorContext) !== "RESTRICTED";
}

export function getSuperAdminCategoryById(
  id: AdminCategoryId
): AdminCategoryMeta | undefined {
  return CATEGORY_MAP.get(id);
}

export function getSuperAdminPanelById(
  id: string
): AdminPanelDefinition | undefined {
  return PANEL_MAP.get(id);
}

export function getSuperAdminCategoriesByTier(
  tier: AdminSidebarTier
): readonly AdminCategoryMeta[] {
  return SUPER_ADMIN_CATEGORIES.filter((cat) => cat.tier === tier);
}

export function getSuperAdminCategoryPanels(
  categoryId: AdminCategoryId,
  actorContext: AdminActorPermissionContext = DEFAULT_SUPER_ADMIN_CONTEXT
): readonly AdminPanelDefinition[] {
  return SUPER_ADMIN_COMPLETE_REGISTRY.filter(
    (panel) =>
      panel.category === categoryId && canAdminViewPanel(panel, actorContext)
  );
}

/**
 * Returns sidebar-visible panels for a category, omitting deduplicated route
 * aliases so the sidebar stays clean while preserving all 174 panels in the
 * central registry and discovery sheet. Inside Future Expansion categories,
 * already-operational (`AVAILABLE`) modules surface first so admins never
 * have to scroll past locked items to reach a live capability.
 */
export function getSuperAdminSidebarCategoryPanels(
  categoryId: AdminCategoryId,
  actorContext: AdminActorPermissionContext = DEFAULT_SUPER_ADMIN_CONTEXT
): readonly AdminPanelDefinition[] {
  const category = getSuperAdminCategoryById(categoryId);
  const panels = getSuperAdminCategoryPanels(categoryId, actorContext).filter(
    (panel) => !panel.deduplicatedInSidebar
  );

  if (category?.sectionKind === "ADVANCED") {
    return [...panels].sort((a, b) => {
      const rank = (status: AdminPanelDefinition["status"]) =>
        status === "AVAILABLE" ? 0 : status === "PARTIAL" ? 1 : 2;
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : a.displayOrder - b.displayOrder;
    });
  }

  return panels;
}

export interface SuperAdminRegistryCounts {
  total: number;
  coreCount: number;
  advancedCount: number;
  categoryCount: number;
  available: number;
  partial: number;
  comingSoon: number;
  restricted: number;
  visibleTotal: number;
}

export function getSuperAdminRegistryCounts(
  actorContext: AdminActorPermissionContext = DEFAULT_SUPER_ADMIN_CONTEXT
): SuperAdminRegistryCounts {
  let available = 0;
  let partial = 0;
  let comingSoon = 0;
  let restricted = 0;

  for (const panel of SUPER_ADMIN_COMPLETE_REGISTRY) {
    const effective = resolveAdminPanelEffectiveStatus(panel, actorContext);
    if (effective === "AVAILABLE") available += 1;
    else if (effective === "PARTIAL") partial += 1;
    else if (effective === "COMING_SOON") comingSoon += 1;
    else restricted += 1;
  }

  return {
    total: SUPER_ADMIN_COMPLETE_REGISTRY.length,
    coreCount: SUPER_ADMIN_CORE_PANELS.length,
    advancedCount: SUPER_ADMIN_ADVANCED_FEATURES.length,
    categoryCount: SUPER_ADMIN_CATEGORIES.length,
    available,
    partial,
    comingSoon,
    restricted,
    visibleTotal: available + partial + comingSoon,
  };
}
