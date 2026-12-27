import {
  getNavigationLockedFeatures,
  type BrokerFeatureDefinition,
  type BrokerFeatureIconName,
  type BrokerFeatureId,
  type BrokerSidebarGroupId,
} from "@/lib/broker/broker-feature-registry";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import type { PlatformRoleType } from "@/types";

export type BrokerNavIconName =
  | "overview"
  | "leads"
  | "follow_ups"
  | "site_visits"
  | "calendar"
  | "inbox"
  | "properties"
  | "add_property"
  | "pending_approvals"
  | "property_views"
  | "analytics"
  | "payments"
  | "listing_checkout"
  | "agency"
  | "profile"
  | "verification"
  | "notifications"
  | "settings"
  | "support"
  | "upcoming_features";

export interface BrokerNavItem {
  id: string;
  /** Operational route path — omitted for Coming Soon locked items */
  href?: string;
  label: string;
  shortLabel?: string;
  description: string;
  icon?: BrokerNavIconName;
  /** Lucide icon name from BrokerFeatureRegistry when this is a locked upcoming item */
  featureIcon?: BrokerFeatureIconName;
  /** Present when this item represents a locked Coming Soon feature */
  lockedFeatureId?: BrokerFeatureId;
  exact?: boolean;
  /** Additional path prefixes that activate this nav item */
  matchPrefixes?: readonly string[];
  /** Explicit path prefixes excluded from activating this nav item */
  excludePrefixes?: readonly string[];
  badgeText?: string;
  badgeCount?: number;
  keywords: readonly string[];
}

export interface BrokerNavSection {
  id: BrokerSidebarGroupId;
  label: string;
  /** Whether the section header toggles expand/collapse in the expanded sidebar */
  collapsible?: boolean;
  /** Default expanded state when collapsible is true */
  defaultOpen?: boolean;
  /** True when every entry inside the group is an upcoming locked module */
  hasOnlyLockedItems?: boolean;
  items: readonly BrokerNavItem[];
}

export interface BrokerBreadcrumbItem {
  label: string;
  href?: string;
}

export interface BrokerCommandItem {
  id: string;
  label: string;
  description: string;
  href?: string;
  lockedFeatureId?: BrokerFeatureId;
  group:
    | "Quick Actions"
    | "Workspace"
    | "Property Management"
    | "Lead CRM"
    | "Business"
    | "Upcoming Features"
    | "Account"
    | "Your listings"
    | "Your leads";
  icon?: BrokerNavIconName;
  featureIcon?: BrokerFeatureIconName;
  keywords: readonly string[];
  badge?: string;
}

export interface BrokerAgencySummary {
  id: string;
  name: string;
  status: string;
  role: string;
}

function toLockedNavItems(groupId: BrokerSidebarGroupId): BrokerNavItem[] {
  return getNavigationLockedFeatures(groupId).map(
    (feature: BrokerFeatureDefinition) => ({
      id: `upcoming-${feature.id}`,
      label: feature.shortLabel,
      shortLabel: feature.shortLabel,
      description: feature.description,
      featureIcon: feature.icon,
      lockedFeatureId: feature.id,
      keywords: feature.keywords,
    })
  );
}

export function buildBrokerNavigationSections(options: {
  unreadNotifications: number;
  brokerAgency?: BrokerAgencySummary | null;
  canPost?: boolean;
  whatsappInboxEnabled?: boolean;
}): BrokerNavSection[] {
  const {
    unreadNotifications,
    brokerAgency,
    canPost = true,
    whatsappInboxEnabled = false,
  } = options;

  const propertyItems: BrokerNavItem[] = [
    {
      id: "properties",
      href: "/dashboard/broker/properties",
      label: "My Properties",
      description: "Manage brokerage property inventory and listing states",
      icon: "properties",
      matchPrefixes: ["/dashboard/broker/properties/"],
      excludePrefixes: ["/dashboard/broker/properties/new"],
      keywords: ["inventory", "listings", "flats", "homes", "portfolio", "properties"],
    },
    ...(canPost
      ? [
          {
            id: "add-property",
            href: "/dashboard/broker/properties/new",
            label: "Add New Property",
            shortLabel: "Add Property",
            description: "Create a new residential, commercial, or land listing",
            icon: "add_property" as const,
            exact: true,
            keywords: ["post", "create", "new listing", "add property", "draft"],
          },
        ]
      : []),
    {
      id: "pending-approvals",
      href: "/dashboard/broker/pending-approvals",
      label: "Pending Approvals",
      description: "Listings waiting for review or asked to change",
      icon: "pending_approvals",
      keywords: ["moderation", "review", "approval", "pending", "changes requested"],
    },
    ...toLockedNavItems("property-management"),
  ];

  const communicationItems: BrokerNavItem[] = [
    ...(whatsappInboxEnabled
      ? [
          {
            id: "inbox",
            href: "/dashboard/broker/inbox",
            label: "Inbox",
            description: "Customer enquiry conversations and message threads",
            icon: "inbox" as const,
            keywords: ["messages", "chat", "conversations", "inbox", "replies"],
          },
        ]
      : []),
    ...toLockedNavItems("communication"),
  ];

  return [
    {
      id: "workspace",
      label: "Workspace",
      collapsible: true,
      defaultOpen: true,
      items: [
        {
          id: "overview",
          href: "/dashboard/broker",
          label: "Overview",
          description: "Business summary, KPIs, leads, and listing activity",
          icon: "overview",
          exact: true,
          keywords: ["home", "dashboard", "summary", "kpis", "overview"],
        },
        ...toLockedNavItems("workspace"),
      ],
    },
    {
      id: "property-management",
      label: "Property Management",
      collapsible: true,
      defaultOpen: true,
      items: propertyItems,
    },
    {
      id: "lead-crm",
      label: "Lead CRM",
      collapsible: true,
      defaultOpen: true,
      items: [
        {
          id: "leads",
          href: "/dashboard/broker/leads",
          label: "Enquiries & Leads",
          shortLabel: "Leads",
          description: "Buyer enquiries as a list or as a pipeline board",
          icon: "leads",
          matchPrefixes: ["/dashboard/broker/leads/"],
          keywords: ["crm", "enquiries", "buyers", "tenants", "pipeline", "kanban", "leads"],
        },
        {
          id: "follow-ups",
          href: "/dashboard/broker/follow-ups",
          label: "Follow-ups",
          description: "Calls and tasks that are overdue, due today or coming up",
          icon: "follow_ups",
          keywords: ["tasks", "reminders", "callbacks", "overdue", "today", "follow-ups"],
        },
        {
          id: "site-visits",
          href: "/dashboard/broker/site-visits",
          label: "Site Visits",
          description: "Visit requests, confirmed visits and callback requests",
          icon: "site_visits",
          keywords: ["visits", "appointments", "requests", "confirm", "callback", "reschedule"],
        },
        {
          id: "calendar",
          href: "/dashboard/broker/calendar",
          label: "Calendar",
          description: "Follow-ups and site visits by month, week or date",
          icon: "calendar",
          keywords: ["schedule", "month", "week", "agenda", "calendar"],
        },
      ],
    },
    {
      id: "business",
      label: "Business Performance",
      collapsible: true,
      defaultOpen: true,
      items: [
        {
          id: "analytics",
          href: "/dashboard/broker/analytics",
          label: "Analytics",
          description: "7, 30, and 90 day portfolio performance metrics",
          icon: "analytics",
          keywords: ["reports", "metrics", "charts", "performance", "analytics"],
        },
        {
          id: "views",
          href: "/dashboard/broker/views",
          label: "Property Views",
          description: "Views and visitors for each listing",
          icon: "property_views",
          keywords: ["views", "traffic", "visitors", "reach"],
        },
      ],
    },
    {
      id: "billing",
      label: "Billing",
      collapsible: true,
      defaultOpen: true,
      items: [
        {
          id: "payments",
          href: "/dashboard/broker/payments",
          label: "Payment History",
          shortLabel: "Payments",
          description: "Listing batch orders, Razorpay receipts, and statuses",
          icon: "payments",
          matchPrefixes: [
            "/dashboard/broker/payments/",
            "/dashboard/broker/payment-success",
            "/dashboard/broker/payment-failed",
          ],
          keywords: ["billing", "orders", "receipts", "razorpay", "payments", "transactions"],
        },
        {
          id: "listing-checkout",
          href: "/dashboard/broker/listing-checkout",
          label: "Listing Checkout",
          description: `${BROKER_OFFER.newPrice} per new listing (minimum ${BROKER_OFFER.minListings}), live for ${BROKER_OFFER.days} days`,
          icon: "listing_checkout",
          badgeText: BROKER_OFFER.newPrice,
          keywords: ["checkout", "25", "pack", "offer", "publish", "pay", "renewal"],
        },
      ],
    },
    {
      id: "agency",
      label: "Agency",
      collapsible: true,
      defaultOpen: true,
      items: [
        {
          id: "agency",
          href: "/dashboard/broker/agency",
          label: brokerAgency ? "Agency & Team" : "Create Agency",
          description: brokerAgency
            ? `Manage ${brokerAgency.name}, team roles, and inventory assignments`
            : "Set up a brokerage agency workspace and invite team members",
          icon: "agency",
          matchPrefixes: ["/dashboard/broker/agency/"],
          keywords: ["team", "organization", "agents", "assignments", "invitations", "agency"],
        },
      ],
    },
    {
      id: "account",
      label: "Account",
      collapsible: true,
      defaultOpen: true,
      items: [
        {
          id: "profile",
          href: "/dashboard/broker/profile",
          label: "Broker Profile",
          description: "Display name, RERA details, city, and business bio",
          icon: "profile",
          keywords: ["rera", "profile", "credentials", "contact", "bio"],
        },
        {
          id: "verification",
          href: "/dashboard/broker/verification",
          label: "Verification",
          description: "Broker identity review and approval status",
          icon: "verification",
          keywords: ["kyc", "approval", "verify", "credentials", "verification"],
        },
        {
          id: "notifications",
          href: "/dashboard/broker/notifications",
          label: "Notifications",
          description: "Listing moderation alerts, lead updates, and system notices",
          icon: "notifications",
          badgeCount: unreadNotifications > 0 ? unreadNotifications : undefined,
          keywords: ["alerts", "updates", "unread", "notifications"],
        },
        {
          id: "settings",
          href: "/dashboard/broker/settings",
          label: "Settings",
          description: "Notification preferences and contact visibility settings",
          icon: "settings",
          keywords: ["preferences", "privacy", "security", "settings"],
        },
        {
          id: "support",
          href: "/dashboard/broker/support",
          label: "Support",
          description: "Contact Property25 brokerage support and track tickets",
          icon: "support",
          keywords: ["help", "ticket", "contact", "assistance", "support"],
        },
        {
          id: "upcoming-features",
          href: "/dashboard/broker/upcoming-features",
          label: "Upcoming Features",
          description: "Preview planned capabilities for your future Broker OS workspace",
          icon: "upcoming_features",
          exact: true,
          keywords: ["upcoming", "roadmap", "coming soon", "future", "broker os", "preview"],
        },
      ],
    },
    {
      id: "property-marketing",
      label: "Property Marketing",
      collapsible: true,
      defaultOpen: false,
      hasOnlyLockedItems: true,
      items: toLockedNavItems("property-marketing"),
    },
    {
      id: "lead-quality",
      label: "Lead Quality",
      collapsible: true,
      defaultOpen: false,
      hasOnlyLockedItems: true,
      items: toLockedNavItems("lead-quality"),
    },
    {
      id: "communication",
      label: "Communication",
      collapsible: true,
      defaultOpen: whatsappInboxEnabled,
      hasOnlyLockedItems: !whatsappInboxEnabled,
      items: communicationItems,
    },
    {
      id: "ai-automation",
      label: "AI & Automation",
      collapsible: true,
      defaultOpen: false,
      hasOnlyLockedItems: true,
      items: toLockedNavItems("ai-automation"),
    },
    {
      id: "network",
      label: "Broker Network",
      collapsible: true,
      defaultOpen: false,
      hasOnlyLockedItems: true,
      items: toLockedNavItems("network"),
    },
  ];
}

export function resolveActiveBrokerNavId(
  pathname: string,
  sections: readonly BrokerNavSection[]
): string | null {
  const normalized = pathname.replace(/\/+$/, "") || "/dashboard/broker";
  const allItems = sections
    .flatMap((section) => section.items)
    .filter((item): item is BrokerNavItem & { href: string } => Boolean(item.href));

  // 1. Exact route match always wins
  const exact = allItems.find((item) => item.href === normalized);
  if (exact) return exact.id;

  // 2. Prefix / custom matchPrefixes respecting excludePrefixes (longest match first)
  const candidates = allItems
    .filter((item) => {
      if (item.exact) return false;
      if (
        item.excludePrefixes?.some(
          (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
        )
      ) {
        return false;
      }
      if (normalized.startsWith(`${item.href}/`)) return true;
      return Boolean(
        item.matchPrefixes?.some(
          (prefix) =>
            normalized === prefix.replace(/\/+$/, "") || normalized.startsWith(prefix)
        )
      );
    })
    .sort((a, b) => b.href.length - a.href.length);

  return candidates[0]?.id ?? null;
}

export function resolveBrokerBreadcrumbs(pathname: string): BrokerBreadcrumbItem[] {
  const normalized = pathname.replace(/\/+$/, "") || "/dashboard/broker";
  const root: BrokerBreadcrumbItem = {
    label: "Broker Workspace",
    href: "/dashboard/broker",
  };

  if (normalized === "/dashboard/broker") {
    return [{ label: "Broker Workspace" }, { label: "Overview" }];
  }

  const staticRoutes: Record<string, BrokerBreadcrumbItem[]> = {
    "/dashboard/broker/properties": [root, { label: "My Properties" }],
    "/dashboard/broker/properties/new": [
      root,
      { label: "My Properties", href: "/dashboard/broker/properties" },
      { label: "Add New Property" },
    ],
    "/dashboard/broker/pending-approvals": [root, { label: "Pending Approvals" }],
    "/dashboard/broker/views": [root, { label: "Property Views" }],
    "/dashboard/broker/leads": [root, { label: "Enquiries & Leads" }],
    "/dashboard/broker/follow-ups": [root, { label: "Follow-ups" }],
    "/dashboard/broker/site-visits": [root, { label: "Site Visits" }],
    "/dashboard/broker/calendar": [root, { label: "Calendar" }],
    "/dashboard/broker/inbox": [root, { label: "Inbox" }],
    "/dashboard/broker/analytics": [root, { label: "Analytics" }],
    "/dashboard/broker/payments": [root, { label: "Payment History" }],
    "/dashboard/broker/listing-checkout": [
      root,
      { label: "Payment History", href: "/dashboard/broker/payments" },
      { label: "Listing Checkout" },
    ],
    "/dashboard/broker/payment-success": [
      root,
      { label: "Payment History", href: "/dashboard/broker/payments" },
      { label: "Payment Confirmed" },
    ],
    "/dashboard/broker/payment-failed": [
      root,
      { label: "Payment History", href: "/dashboard/broker/payments" },
      { label: "Payment Attention" },
    ],
    "/dashboard/broker/agency": [root, { label: "Agency & Team" }],
    "/dashboard/broker/agency/team": [
      root,
      { label: "Agency & Team", href: "/dashboard/broker/agency" },
      { label: "Team Members" },
    ],
    "/dashboard/broker/agency/invitations": [
      root,
      { label: "Agency & Team", href: "/dashboard/broker/agency" },
      { label: "Invitations" },
    ],
    "/dashboard/broker/agency/assignments": [
      root,
      { label: "Agency & Team", href: "/dashboard/broker/agency" },
      { label: "Inventory Assignments" },
    ],
    "/dashboard/broker/profile": [root, { label: "Broker Profile" }],
    "/dashboard/broker/verification": [root, { label: "Verification" }],
    "/dashboard/broker/notifications": [root, { label: "Notifications" }],
    "/dashboard/broker/settings": [root, { label: "Settings" }],
    "/dashboard/broker/support": [root, { label: "Support" }],
    "/dashboard/broker/upcoming-features": [root, { label: "Upcoming Features" }],
  };

  if (staticRoutes[normalized]) {
    return staticRoutes[normalized];
  }

  // Dynamic routes — never display raw database IDs in breadcrumbs
  if (/^\/dashboard\/broker\/properties\/[^/]+\/edit$/.test(normalized)) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/broker/properties" },
      { label: "Edit Property" },
    ];
  }
  if (/^\/dashboard\/broker\/properties\/[^/]+\/preview$/.test(normalized)) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/broker/properties" },
      { label: "Listing Preview" },
    ];
  }
  if (/^\/dashboard\/broker\/properties\/[^/]+\/analytics$/.test(normalized)) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/broker/properties" },
      { label: "Property Analytics" },
    ];
  }
  if (/^\/dashboard\/broker\/properties\/[^/]+$/.test(normalized)) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/broker/properties" },
      { label: "Property Details" },
    ];
  }
  if (/^\/dashboard\/broker\/leads\/[^/]+$/.test(normalized)) {
    return [
      root,
      { label: "Enquiries & Leads", href: "/dashboard/broker/leads" },
      { label: "Lead Details" },
    ];
  }
  if (/^\/dashboard\/broker\/payments\/[^/]+$/.test(normalized)) {
    return [
      root,
      { label: "Payment History", href: "/dashboard/broker/payments" },
      { label: "Payment Receipt" },
    ];
  }

  return [root, { label: "Workspace" }];
}

export function buildBrokerCommandItems(options: {
  sections: readonly BrokerNavSection[];
  canPost?: boolean;
}): BrokerCommandItem[] {
  const { sections, canPost = true } = options;

  const quickActions: BrokerCommandItem[] = [
    ...(canPost
      ? [
          {
            id: "action-add-property",
            label: "Create New Property Listing",
            description: "Launch the broker listing workflow to add a new property",
            href: "/dashboard/broker/properties/new",
            group: "Quick Actions" as const,
            icon: "add_property" as const,
            keywords: ["new", "create", "post", "add property", "listing"],
          },
        ]
      : []),
    {
      id: "action-listing-checkout",
      label: `Open ${BROKER_OFFER.newPrice} Listing Checkout`,
      description: `Pay ${BROKER_OFFER.newPrice} per listing (minimum ${BROKER_OFFER.minListings}) for ${BROKER_OFFER.days} days of visibility`,
      href: "/dashboard/broker/listing-checkout",
      group: "Quick Actions",
      icon: "listing_checkout",
      badge: BROKER_OFFER.newPrice,
      keywords: ["pay", "checkout", "25", "pack", "publish", "batch"],
    },
    {
      id: "action-open-leads",
      label: "Review Buyer Enquiries",
      description: "Open the full lead list",
      href: "/dashboard/broker/leads",
      group: "Quick Actions",
      icon: "leads",
      keywords: ["leads", "crm", "enquiries", "buyers", "follow up"],
    },
  ];

  const groupMap: Record<BrokerSidebarGroupId, BrokerCommandItem["group"]> = {
    workspace: "Workspace",
    "property-management": "Property Management",
    "lead-crm": "Lead CRM",
    business: "Business",
    billing: "Business",
    agency: "Business",
    "property-marketing": "Upcoming Features",
    "lead-quality": "Upcoming Features",
    communication: "Upcoming Features",
    "ai-automation": "Upcoming Features",
    network: "Upcoming Features",
    account: "Account",
  };

  const navItems: BrokerCommandItem[] = sections.flatMap((section) =>
    section.items.map((item) => ({
      id: `nav-${item.id}`,
      label: item.label,
      description: item.description,
      href: item.href,
      lockedFeatureId: item.lockedFeatureId,
      group: item.lockedFeatureId
        ? "Upcoming Features"
        : (groupMap[section.id] ?? "Workspace"),
      icon: item.icon,
      featureIcon: item.featureIcon,
      badge: item.lockedFeatureId
        ? "Coming Soon"
        : (item.badgeText ?? (item.badgeCount ? `${item.badgeCount} unread` : undefined)),
      keywords: item.keywords,
    }))
  );

  return [...quickActions, ...navItems];
}

export function formatBrokerRoleLabel(
  activeRole: PlatformRoleType | null,
  brokerAgency?: BrokerAgencySummary | null
): string {
  if (brokerAgency?.role) {
    return brokerAgency.role
      .toLowerCase()
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  if (activeRole === "AGENCY_ADMIN") return "Agency Admin";
  if (activeRole === "BROKER") return "Independent Broker";
  if (activeRole === "SUPER_ADMIN") return "Super Admin";
  return "Broker Partner";
}

export function getBrokerInitials(fullName: string): string {
  const cleaned = fullName.trim();
  if (!cleaned) return "P2";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "";
  const last = parts[parts.length - 1] ?? "";
  if (parts.length <= 1) return first.slice(0, 2).toUpperCase() || "P2";
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || "P2";
}
