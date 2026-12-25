"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Clock,
  GitCompareArrows,
  Heart,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  clearRecentSearches,
  RECENT_SEARCHES_UPDATED_EVENT,
  readRecentSearches,
  removeRecentSearch,
  type RecentSearchRecord,
} from "@/lib/search/recent-searches";
import { formatRelativeNotificationTime } from "./customer-account-utils";

export type CustomerAccountSectionKey =
  | "overview"
  | "saved"
  | "enquiries"
  | "notifications"
  | "compare"
  | "settings";

interface CustomerNavItem {
  key: CustomerAccountSectionKey;
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CUSTOMER_ACCOUNT_NAV: CustomerNavItem[] = [
  {
    key: "saved",
    href: "/dashboard/buyer/saved-properties",
    label: "Saved Properties",
    shortLabel: "Saved",
    icon: Heart,
  },
  {
    key: "enquiries",
    href: "/dashboard/buyer/enquiries",
    label: "My Enquiries",
    shortLabel: "Enquiries",
    icon: MessageSquare,
  },
  {
    key: "notifications",
    href: "/dashboard/notifications",
    label: "Notifications",
    shortLabel: "Inbox",
    icon: Bell,
  },
  {
    key: "compare",
    href: "/compare",
    label: "Compare",
    shortLabel: "Compare",
    icon: GitCompareArrows,
  },
  {
    key: "settings",
    href: "/dashboard/profile",
    label: "Account Settings",
    shortLabel: "Settings",
    icon: Settings,
  },
];

export interface CustomerAccountLayoutProps {
  activeSection: CustomerAccountSectionKey;
  eyebrow?: string;
  title: string;
  description?: string;
  badgeText?: string;
  unreadNotifications?: number;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  /** Optional overview tab link when rendered from an overview route */
  overviewHref?: string;
  /** Optional dev-preview switcher override */
  onSelectSection?: (section: CustomerAccountSectionKey) => void;
}

export function CustomerAccountLayout({
  activeSection,
  eyebrow = "Property25 Account",
  title,
  description,
  badgeText,
  unreadNotifications,
  headerAction,
  children,
  overviewHref,
  onSelectSection,
}: CustomerAccountLayoutProps) {
  const pathname = usePathname();

  const navItems: CustomerNavItem[] = React.useMemo(() => {
    if (!overviewHref && !onSelectSection) return CUSTOMER_ACCOUNT_NAV;
    return [
      {
        key: "overview",
        href: overviewHref ?? "/dashboard",
        label: "Overview",
        shortLabel: "Overview",
        icon: LayoutDashboard,
      },
      ...CUSTOMER_ACCOUNT_NAV,
    ];
  }, [overviewHref, onSelectSection]);

  return (
    <div className="property25-theme w-full max-w-[1040px] space-y-6 text-foreground">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                <span>{eyebrow}</span>
              </span>
              {badgeText ? (
                <Badge variant="secondary" className="text-[11px]">
                  {badgeText}
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[30px] sm:leading-tight">
              {title}
            </h1>
            {description ? (
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {headerAction ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {headerAction}
            </div>
          ) : null}
        </div>

        {/* Unified Customer Navigation (Full-visibility 2-col grid on narrow mobile; clean horizontal rail on sm+) */}
        <nav
          aria-label="Customer account sections"
          className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-4 sm:flex sm:flex-wrap sm:gap-2"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeSection === item.key || pathname === item.href;
            const showUnread =
              item.key === "notifications" &&
              typeof unreadNotifications === "number" &&
              unreadNotifications > 0;

            const classes = cn(
              "group inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:justify-start sm:px-3.5 sm:text-sm",
              isActive
                ? "border-primary/30 bg-primary text-primary-foreground shadow-subtle"
                : "border-border/60 bg-warm/60 text-foreground hover:border-border hover:bg-warm"
            );

            const content = (
              <>
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-primary-foreground" : "text-primary"
                  )}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
                {showUnread ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-primary text-primary-foreground"
                    )}
                  >
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </span>
                ) : null}
              </>
            );

            if (onSelectSection && item.key !== "compare" && item.key !== "settings") {
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelectSection(item.key)}
                  className={classes}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.key}
                href={item.href}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={classes}
              >
                {content}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-6">{children}</div>
    </div>
  );
}

export interface ActivitySummaryTile {
  label: string;
  value: string | number;
  note: string;
  href: string;
  icon: "heart" | "search" | "enquiries" | "bell" | "map";
}

function SummaryIcon({ type }: { type: ActivitySummaryTile["icon"] }) {
  switch (type) {
    case "heart":
      return <Heart className="h-4 w-4 text-primary" aria-hidden="true" />;
    case "search":
      return <Search className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
    case "enquiries":
      return <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />;
    case "bell":
      return <Bell className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
    default:
      return <LayoutDashboard className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
  }
}

export function CustomerActivitySummary({
  tiles,
}: {
  tiles: ActivitySummaryTile[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map((tile) => (
        <Link
          key={tile.label}
          href={tile.href}
          prefetch={false}
          className="group rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-colors hover:border-primary/40 hover:bg-warm/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-warm/80">
              <SummaryIcon type={tile.icon} />
            </span>
            <ArrowUpRight
              className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 font-display text-2xl font-bold tabular-nums text-foreground">
            {tile.value}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-foreground">
            {tile.label}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{tile.note}</p>
        </Link>
      ))}
    </div>
  );
}

/**
 * Displays actual browser-local recent searches (`src/lib/search/recent-searches.ts`).
 * Clearly communicates device-local scope without fabricating server-side browsing tracking.
 */
export function ContinueBrowserSearchCard({
  defaultSearchHref = "/properties",
}: {
  defaultSearchHref?: string;
}) {
  const [recents, setRecents] = React.useState<RecentSearchRecord[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  const sync = React.useCallback(() => {
    setRecents(readRecentSearches());
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    sync();
    window.addEventListener(RECENT_SEARCHES_UPDATED_EVENT, sync);
    return () => window.removeEventListener(RECENT_SEARCHES_UPDATED_EVENT, sync);
  }, [sync]);

  function handleRemove(url: string) {
    setRecents(removeRecentSearch(url));
  }

  function handleClear() {
    setRecents(clearRecentSearches());
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            Continue Searching
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-foreground">
            Recent searches on this browser
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Stored locally on this device only. Clearing this list never removes your synced saved searches.
          </p>
        </div>
        {hydrated && recents.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="text-xs text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear browser history</span>
          </Button>
        ) : null}
      </div>

      <div className="mt-4">
        {!hydrated ? (
          <p className="text-xs text-muted-foreground">Checking recent searches…</p>
        ) : recents.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-warm/40 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-semibold text-foreground">No recent searches on this browser yet</p>
                <p className="mt-0.5 text-muted-foreground">
                  Searches you run from the marketplace appear here so you can pick up right where you left off.
                </p>
              </div>
            </div>
            <Button asChild variant="primary" size="sm" className="shrink-0">
              <Link href={defaultSearchHref}>Explore properties</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {recents.map((entry) => (
              <li
                key={entry.url}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-warm/40"
              >
                <Link
                  href={entry.url}
                  className="group flex min-w-0 flex-1 items-center gap-2.5"
                >
                  <Search
                    className="h-4 w-4 shrink-0 text-slate-blue-700 group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                      {entry.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Searched {formatRelativeNotificationTime(entry.savedAt)} · This browser
                    </p>
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button asChild variant="outline" size="sm">
                    <Link href={entry.url}>Resume</Link>
                  </Button>
                  <button
                    type="button"
                    aria-label={`Remove recent search ${entry.label}`}
                    onClick={() => handleRemove(entry.url)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-muted hover:text-destructive"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
