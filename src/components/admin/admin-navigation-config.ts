import type { ComponentType } from "react";
import {
  Activity,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck2,
  ClipboardList,
  CreditCard,
  FileText,
  FolderTree,
  HardHat,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  Lock,
  MapPin,
  MessageSquare,
  Newspaper,
  Palette,
  PlusCircle,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Tags,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import type { PermissionCode } from "@/lib/auth/rbac";
import type { AdminActorPermissionContext } from "@/lib/admin/super-admin-feature-registry";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  exact?: boolean;
  /** Mirrors the permission the page itself checks. The page stays the real gate. */
  permission?: PermissionCode;
  superAdminOnly?: boolean;
}

export interface AdminNavGroup {
  id: string;
  label: string;
  items: readonly AdminNavItem[];
}

/** Every entry points at a page that exists today. */
export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        href: "/admin",
        label: "Executive Dashboard",
        icon: LayoutDashboard,
        exact: true,
        permission: "admin:access_dashboard",
      },
    ],
  },
  {
    id: "user-management",
    label: "User Management",
    items: [
      { href: "/admin/users", label: "All Users", icon: Users, permission: "admin:view_users" },
      { href: "/admin/users/owners", label: "Owners", icon: UserRound, permission: "admin:view_users" },
      { href: "/admin/users/brokers", label: "Brokers", icon: Briefcase, permission: "admin:view_users" },
      { href: "/admin/agencies", label: "Agencies", icon: Building2, permission: "admin:view_users" },
      { href: "/admin/developers", label: "Builders", icon: HardHat, superAdminOnly: true },
      {
        href: "/admin/verifications",
        label: "Verification Requests",
        icon: ShieldCheck,
        permission: "admin:review_business_verifications",
      },
    ],
  },
  {
    id: "property-operations",
    label: "Property Operations",
    items: [
      {
        href: "/admin/properties",
        label: "Property Management",
        icon: Building2,
        permission: "property:moderate",
      },
      {
        href: "/admin/properties/pending",
        label: "Pending Approvals",
        icon: ClipboardList,
        permission: "property:moderate",
      },
      {
        href: "/admin/properties/new",
        label: "Add Property",
        icon: PlusCircle,
        permission: "property:moderate",
      },
      { href: "/admin/projects", label: "Projects", icon: HardHat, superAdminOnly: true },
      { href: "/admin/societies", label: "Societies", icon: Home, permission: "admin:access_dashboard" },
      {
        href: "/admin/properties/categories",
        label: "Categories & Amenities",
        icon: FolderTree,
        permission: "admin:manage_taxonomy",
      },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    items: [
      {
        href: "/admin/enquiries",
        label: "Enquiries",
        icon: MessageSquare,
        permission: "admin:access_dashboard",
      },
      { href: "/admin/leads", label: "Leads", icon: Users, permission: "admin:access_dashboard" },
      {
        href: "/admin/site-visits",
        label: "Site Visits",
        icon: CalendarCheck2,
        permission: "admin:access_dashboard",
      },
      {
        href: "/admin/support/tickets",
        label: "Support Tickets",
        icon: LifeBuoy,
        permission: "support:access_tickets",
      },
      {
        href: "/admin/leads/captured",
        label: "Potential User Leads",
        icon: UserPlus,
        permission: "admin:access_dashboard",
      },
      {
        href: "/admin/leads/early-access",
        label: "Early Access Leads",
        icon: Sparkles,
        permission: "admin:access_dashboard",
      },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    items: [
      {
        href: "/admin/payments",
        label: "Payments",
        icon: CreditCard,
        permission: "admin:manage_system_settings",
      },
      {
        href: "/admin/settings/listing-pricing",
        label: "Listing Pricing",
        icon: Tags,
        superAdminOnly: true,
      },
      {
        href: "/admin/settings/stamp-duty-rules",
        label: "Stamp Duty Rules",
        icon: Receipt,
        permission: "admin:access_dashboard",
      },
    ],
  },
  {
    id: "content-management",
    label: "Content Management",
    items: [
      {
        href: "/admin/website",
        label: "Website Overview",
        icon: LayoutTemplate,
        exact: true,
        permission: "admin:manage_cms_content",
      },
      { href: "/admin/cms", label: "Homepage & Text", icon: FileText, permission: "admin:manage_cms_content" },
      {
        href: "/admin/website/pages",
        label: "Page Builder",
        icon: LayoutTemplate,
        permission: "admin:manage_cms_content",
      },
      { href: "/admin/content/blog", label: "Blog", icon: Newspaper, permission: "admin:manage_cms_content" },
      { href: "/admin/media", label: "Images & Videos", icon: ImageIcon, permission: "admin:manage_cms_media" },
      {
        href: "/admin/website/branding",
        label: "Logo & Branding",
        icon: Palette,
        permission: "admin:manage_cms_settings",
      },
      { href: "/admin/locations", label: "Locations", icon: MapPin, permission: "admin:manage_locations" },
      { href: "/admin/seo", label: "SEO", icon: Search, permission: "admin:manage_cms_content" },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    items: [
      {
        href: "/admin/settings",
        label: "Settings",
        icon: Settings,
        exact: true,
        permission: "admin:manage_system_settings",
      },
      {
        href: "/admin/settings/features",
        label: "Feature Management",
        icon: Lock,
        permission: "admin:access_dashboard",
      },
      {
        href: "/admin/notifications",
        label: "Notifications",
        icon: Bell,
        permission: "admin:access_dashboard",
      },
      { href: "/admin/security", label: "Security", icon: ShieldCheck, permission: "admin:access_dashboard" },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: ClipboardList, permission: "admin:view_audit_logs" },
      {
        href: "/admin/system/performance",
        label: "System Performance",
        icon: Activity,
        permission: "admin:access_dashboard",
      },
    ],
  },
];

export function getVisibleAdminNavGroups(
  context: AdminActorPermissionContext
): readonly AdminNavGroup[] {
  const isSuper = context.roles.includes("SUPER_ADMIN");
  return ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (isSuper) return true;
      if (item.superAdminOnly) return false;
      return !item.permission || context.permissions.has(item.permission);
    }),
  })).filter((group) => group.items.length > 0);
}

/** The most specific entry that covers the current page. */
export function findActiveAdminHref(
  pathname: string | null | undefined,
  hrefs: readonly string[]
): string | null {
  if (!pathname) return null;
  if (hrefs.includes(pathname)) return pathname;
  return (
    hrefs
      .filter((href) => href !== "/admin" && pathname.startsWith(`${href}/`))
      .sort((a, b) => b.length - a.length)[0] ?? null
  );
}

export function findAdminNavEntry(
  href: string | null
): { group: AdminNavGroup; item: AdminNavItem } | null {
  if (!href) return null;
  for (const group of ADMIN_NAV_GROUPS) {
    const item = group.items.find((entry) => entry.href === href);
    if (item) return { group, item };
  }
  return null;
}
