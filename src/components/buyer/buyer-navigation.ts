import {
  Bell,
  BellRing,
  Bookmark,
  CalendarCheck2,
  Clock3,
  GitCompareArrows,
  Heart,
  Home,
  LayoutDashboard,
  LifeBuoy,
  MessageSquareText,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { NotificationItemDto } from "@/modules/notifications/service";

export interface BuyerNavItem {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Matches this path and nothing below it. */
  exact?: boolean;
}

export interface BuyerNavSection {
  id: string;
  title: string;
  items: BuyerNavItem[];
}

export const BUYER_HOME = "/dashboard/buyer";

/** Every entry opens a page that works today. */
export const BUYER_NAV_SECTIONS: readonly BuyerNavSection[] = [
  {
    id: "discover",
    title: "Discover",
    items: [
      { id: "overview", href: BUYER_HOME, label: "Overview", icon: LayoutDashboard, exact: true },
      { id: "explore", href: "/properties", label: "Explore Properties", icon: Search },
      { id: "recommendations", href: "/dashboard/buyer/recommendations", label: "Recommended", icon: Sparkles },
      { id: "recent", href: "/dashboard/buyer/recently-viewed", label: "Recently Viewed", icon: Clock3 },
    ],
  },
  {
    id: "properties",
    title: "My Properties",
    items: [
      { id: "saved", href: "/dashboard/buyer/saved-properties", label: "Saved Properties", icon: Heart },
      { id: "compare", href: "/compare", label: "Compare", icon: GitCompareArrows },
      { id: "searches", href: "/dashboard/buyer/saved-searches", label: "Saved Searches", icon: Bookmark },
      { id: "alerts", href: "/dashboard/buyer/alerts", label: "Property Alerts", icon: BellRing },
    ],
  },
  {
    id: "activity",
    title: "My Activity",
    items: [
      { id: "enquiries", href: "/dashboard/buyer/enquiries", label: "Enquiries", icon: MessageSquareText },
      { id: "visits", href: "/dashboard/buyer/visits", label: "Site Visits", icon: CalendarCheck2 },
      { id: "notifications", href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    id: "account",
    title: "Account",
    items: [
      { id: "profile", href: "/dashboard/profile", label: "Profile", icon: UserRound },
      { id: "preferences", href: "/dashboard/settings/notifications", label: "Preferences", icon: SlidersHorizontal },
      { id: "settings", href: "/dashboard/settings", label: "Settings", icon: Settings, exact: true },
      { id: "support", href: "/dashboard/support", label: "Help & Support", icon: LifeBuoy },
    ],
  },
];

/** The four places a thumb needs most; the rest is behind Menu. */
export const BUYER_BOTTOM_NAV: readonly BuyerNavItem[] = [
  { id: "overview", href: BUYER_HOME, label: "Home", icon: Home, exact: true },
  { id: "explore", href: "/properties", label: "Explore", icon: Search },
  { id: "saved", href: "/dashboard/buyer/saved-properties", label: "Saved", icon: Heart },
  { id: "enquiries", href: "/dashboard/buyer/enquiries", label: "Enquiries", icon: MessageSquareText },
];

const EXTRA_PAGES: Record<string, { title: string; parent: string }> = {
  "/dashboard/sessions": { title: "Signed-in Devices", parent: "settings" },
  "/dashboard/tenant/rentals": { title: "My Rentals", parent: "overview" },
};

export function resolveBuyerPage(pathname: string): { id: string; title: string; section: string | null } {
  const extra = EXTRA_PAGES[pathname];
  if (extra) return { id: extra.parent, title: extra.title, section: "Account" };
  let best: { item: BuyerNavItem; section: string } | null = null;
  for (const section of BUYER_NAV_SECTIONS) {
    for (const item of section.items) {
      const matches = pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
      if (matches && (!best || item.href.length > best.item.href.length)) best = { item, section: section.title };
    }
  }
  return best
    ? { id: best.item.id, title: best.item.label, section: best.item.id === "overview" ? null : best.section }
    : { id: "overview", title: "My Account", section: null };
}

const LISTER_AREA = /^\/(?:admin|dashboard\/(?:owner|broker|builder|properties|billing))(?:\/|\?|$)/;

/**
 * Where a buyer's notification leads. Enquiry and visit notices carry the record they are about, so
 * they open it directly; the page checks again that it belongs to the reader. Notices for another
 * workspace of the same person have no page here.
 */
export function resolveBuyerNotificationHref(
  item: Pick<NotificationItemDto, "actionUrl" | "metadata">
): string | null {
  const url = item.actionUrl?.trim();
  if (!url || !url.startsWith("/") || url.startsWith("//") || LISTER_AREA.test(url)) return null;
  if (url !== "/dashboard/buyer/enquiries") return url;
  const id = (key: string) => {
    const value = item.metadata?.[key];
    return typeof value === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(value) ? value : null;
  };
  const visitId = id("siteVisitId");
  if (visitId) return `/dashboard/buyer/visits?visit=${visitId}`;
  const enquiryId = id("enquiryId");
  return enquiryId ? `${url}?enquiry=${enquiryId}` : url;
}

export function buyerInitials(name: string): string {
  const words = name.replace(/\(.*?\)/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "P";
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "")).toUpperCase();
}

export function buyerFirstName(name: string): string {
  return name.replace(/\(.*?\)/g, " ").trim().split(/\s+/)[0] ?? "";
}
