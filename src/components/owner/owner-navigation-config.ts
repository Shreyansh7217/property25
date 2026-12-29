import type { PlatformRoleType } from "@/types";

export type OwnerNavIconName =
  | "overview"
  | "properties"
  | "post_property"
  | "drafts"
  | "visits"
  | "enquiries"
  | "analytics"
  | "payments"
  | "tools"
  | "notifications"
  | "profile"
  | "settings"
  | "support";

export interface OwnerNavItem {
  id: string;
  href: string;
  label: string;
  shortLabel?: string;
  icon: OwnerNavIconName;
  exact?: boolean;
  badge?: number;
}

export interface OwnerNavSection {
  id: "workspace" | "activity" | "performance" | "billing" | "account";
  title: string;
  items: OwnerNavItem[];
}

export interface BuildOwnerNavOptions {
  canPost: boolean;
  unreadNotifications: number;
}

/**
 * Concise, owner-first navigation structure containing ONLY verified,
 * operational Property Owner routes (zero broker CRM modules, zero locked rental routes).
 */
export function buildOwnerNavigationSections({
  canPost,
  unreadNotifications,
}: BuildOwnerNavOptions): OwnerNavSection[] {
  const workspaceItems: OwnerNavItem[] = [
    {
      id: "owner-overview",
      href: "/dashboard/owner",
      label: "Overview",
      icon: "overview",
      exact: true,
    },
    {
      id: "owner-properties",
      href: "/dashboard/owner/properties",
      label: "My Properties",
      icon: "properties",
    },
    ...(canPost
      ? [
          {
            id: "owner-post-property",
            href: "/post-property",
            label: "Post Property",
            icon: "post_property" as const,
            exact: true,
          },
        ]
      : []),
    {
      id: "owner-drafts",
      href: "/dashboard/owner/drafts",
      label: "Drafts",
      icon: "drafts",
    },
  ];

  const activityItems: OwnerNavItem[] = [
    {
      id: "owner-enquiries",
      href: "/dashboard/owner/enquiries",
      label: "Buyer Enquiries",
      icon: "enquiries",
    },
    {
      id: "owner-visits",
      href: "/dashboard/owner/visits",
      label: "Site Visits",
      icon: "visits",
    },
  ];

  const performanceItems: OwnerNavItem[] = [
    {
      id: "owner-analytics",
      href: "/dashboard/owner/analytics",
      label: "Listing Performance",
      shortLabel: "Performance",
      icon: "analytics",
    },
  ];

  const billingItems: OwnerNavItem[] = [
    {
      id: "owner-payments",
      href: "/dashboard/owner/payments",
      label: "Listing Plan & Payments",
      shortLabel: "Payments",
      icon: "payments",
    },
    {
      id: "owner-tools",
      href: "/dashboard/owner/tools",
      label: "Property Tools",
      shortLabel: "Tools",
      icon: "tools",
    },
  ];

  const accountItems: OwnerNavItem[] = [
    {
      id: "owner-notifications",
      href: "/dashboard/owner/notifications",
      label: "Notifications",
      icon: "notifications",
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    {
      id: "owner-profile",
      href: "/dashboard/owner/profile",
      label: "Owner Profile",
      icon: "profile",
    },
    {
      id: "owner-settings",
      href: "/dashboard/owner/settings",
      label: "Account Settings",
      icon: "settings",
    },
    {
      id: "owner-support",
      href: "/dashboard/support",
      label: "Help & Support",
      icon: "support",
    },
  ];

  return [
    { id: "workspace", title: "Workspace", items: workspaceItems },
    { id: "activity", title: "Buyer Activity", items: activityItems },
    { id: "performance", title: "Performance", items: performanceItems },
    { id: "billing", title: "Listing Plan", items: billingItems },
    { id: "account", title: "Account", items: accountItems },
  ];
}

export function resolveActiveOwnerNavId(
  sections: OwnerNavSection[],
  pathname: string
): string | null {
  const items = sections.flatMap((section) => section.items);

  // Listing checkout & payment receipts belong under Listing Plan & Payments
  if (
    pathname.startsWith("/dashboard/owner/listing-checkout") ||
    pathname.startsWith("/dashboard/owner/payment-success") ||
    pathname.startsWith("/dashboard/owner/payment-failed")
  ) {
    return "owner-payments";
  }

  const exact = items.find((item) => item.href === pathname);
  if (exact) return exact.id;

  const prefixMatch = items
    .filter((item) => !item.exact && pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length);

  return prefixMatch[0]?.id ?? null;
}

export interface OwnerBreadcrumbItem {
  label: string;
  href?: string;
}

/** Pages every account type shares. The longest path comes first. */
const SHARED_PAGE_LABELS: ReadonlyArray<readonly [string, string]> = [
  ["/dashboard/settings/notifications", "Notification Settings"],
  ["/dashboard/settings", "Account Settings"],
  ["/dashboard/notifications", "Notifications"],
  ["/dashboard/profile", "Profile"],
  ["/dashboard/sessions", "Active Sessions"],
  ["/dashboard/billing", "Billing"],
  ["/dashboard/support", "Help & Support"],
];

export function resolveOwnerBreadcrumbs(pathname: string): OwnerBreadcrumbItem[] {
  const root: OwnerBreadcrumbItem = {
    label: "Owner Workspace",
    href: "/dashboard/owner",
  };

  if (pathname === "/dashboard/owner") {
    return [{ label: "Owner Workspace" }, { label: "Overview" }];
  }

  if (pathname === "/dashboard/owner/properties") {
    return [root, { label: "My Properties" }];
  }

  if (pathname.startsWith("/dashboard/owner/properties/") && pathname.endsWith("/analytics")) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/owner/properties" },
      { label: "Listing Performance" },
    ];
  }

  if (pathname.startsWith("/dashboard/owner/properties/") && pathname.endsWith("/edit")) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/owner/properties" },
      { label: "Edit Property" },
    ];
  }

  if (pathname.startsWith("/dashboard/owner/properties/") && pathname.endsWith("/preview")) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/owner/properties" },
      { label: "Listing Preview" },
    ];
  }

  if (pathname.startsWith("/dashboard/owner/properties/")) {
    return [
      root,
      { label: "My Properties", href: "/dashboard/owner/properties" },
      { label: "Property Details" },
    ];
  }

  const shared = SHARED_PAGE_LABELS.find(([path]) => pathname === path || pathname.startsWith(`${path}/`));
  if (shared) return [root, { label: shared[1] }];

  if (pathname.startsWith("/dashboard/owner/drafts")) {
    return [root, { label: "Drafts" }];
  }

  if (pathname.startsWith("/dashboard/owner/visits")) {
    return [root, { label: "Site Visits" }];
  }

  if (pathname.startsWith("/dashboard/owner/enquiries")) {
    return [root, { label: "Buyer Enquiries" }];
  }

  if (pathname.startsWith("/dashboard/owner/analytics")) {
    return [root, { label: "Listing Performance" }];
  }

  if (pathname.startsWith("/dashboard/owner/tools")) {
    return [root, { label: "Property Tools" }];
  }

  if (pathname.startsWith("/dashboard/owner/listing-checkout")) {
    return [
      root,
      { label: "Listing Plan & Payments", href: "/dashboard/owner/payments" },
      { label: "30-Day Listing Checkout" },
    ];
  }

  if (
    pathname.startsWith("/dashboard/owner/payments") ||
    pathname.startsWith("/dashboard/owner/payment-")
  ) {
    return [root, { label: "Listing Plan & Payments" }];
  }

  if (pathname.startsWith("/dashboard/owner/notifications")) {
    return [root, { label: "Notifications" }];
  }

  if (pathname.startsWith("/dashboard/owner/profile")) {
    return [root, { label: "Owner Profile" }];
  }

  if (pathname.startsWith("/dashboard/owner/settings")) {
    return [root, { label: "Account Settings" }];
  }

  if (pathname.startsWith("/dashboard/support")) {
    return [root, { label: "Help & Support" }];
  }

  return [root];
}

export function getOwnerInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "PO";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function formatOwnerWorkspaceRole(
  activeRole: PlatformRoleType | null,
  roles: readonly PlatformRoleType[]
): string {
  if (activeRole === "OWNER" || roles.includes("OWNER")) {
    return "Property Owner";
  }
  if (activeRole === "SUPER_ADMIN" || roles.includes("SUPER_ADMIN")) {
    return "Owner Workspace Preview";
  }
  return "Property Owner";
}
