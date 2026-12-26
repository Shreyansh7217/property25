"use client";

import * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  ChevronDown,
  CircleUserRound,
  Heart,
  HelpCircle,
  History,
  Home,
  LayoutDashboard,
  LogIn,
  MessageSquare,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { readRecentSearches, type RecentSearchRecord } from "@/lib/search/recent-searches";
import { cn } from "@/lib/utils/cn";

export interface PublicAccountNavigation {
  name: string;
  destination: string;
  isAuthenticated: boolean;
  publicLaunchMode: boolean;
  isAdmin: boolean;
  /** Buyer shortlist and enquiry pages are switched on for this account. */
  savedEnabled?: boolean;
}

export function hasPublicAccountMenu(account: PublicAccountNavigation) {
  return !account.publicLaunchMode || (account.isAuthenticated && account.isAdmin);
}

export function hasPublicDashboardLinks(account: PublicAccountNavigation) {
  return (
    account.isAuthenticated &&
    !account.publicLaunchMode &&
    /^\/dashboard(?:\/|$)/.test(account.destination)
  );
}

function accountRoleLabel(account: PublicAccountNavigation): string | null {
  if (!account.isAuthenticated) return null;
  if (account.isAdmin && (account.publicLaunchMode || account.destination === "/admin")) {
    return "Super Admin";
  }
  if (account.destination.startsWith("/dashboard/owner")) return "Property Owner";
  if (account.destination.startsWith("/dashboard/broker")) return "Verified Broker";
  if (account.destination.startsWith("/dashboard/builder")) return "Developer Workspace";
  if (account.destination.startsWith("/dashboard/buyer")) return "Buyer Account";
  if (account.destination.startsWith("/dashboard/tenant")) return "Tenant Account";
  return "Property25 Member";
}

function accountInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "A";
  if (parts.length === 1) return first.slice(0, 1).toUpperCase();
  const last = parts[parts.length - 1] ?? first;
  return `${first.slice(0, 1)}${last.slice(0, 1)}`.toUpperCase();
}

interface AccountNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

function accountLinks(account: PublicAccountNavigation): AccountNavItem[] {
  if (!hasPublicAccountMenu(account)) return [];
  if (!account.isAuthenticated) {
    return [
      { label: "Sign In", href: "/login", icon: LogIn },
      { label: "Create Account", href: "/register", icon: UserPlus },
      { label: "Register as Property Owner", href: "/register?accountType=OWNER", icon: Home },
      { label: "Register as Broker", href: "/register?accountType=BROKER", icon: Briefcase },
    ];
  }

  if (account.isAdmin && (account.publicLaunchMode || account.destination === "/admin")) {
    return [{ label: "Admin Console", href: "/admin", icon: ShieldCheck }];
  }

  if (hasPublicDashboardLinks(account)) {
    const { destination } = account;
    const roleLinks: AccountNavItem[] = destination.startsWith("/dashboard/owner")
      ? [{ label: "Listing enquiries", href: "/dashboard/owner/enquiries", icon: MessageSquare }]
      : destination.startsWith("/dashboard/broker")
        ? [{ label: "Leads", href: "/dashboard/broker/leads", icon: MessageSquare }]
        : [];
    const label = destination.startsWith("/dashboard/owner")
      ? "Owner dashboard"
      : destination.startsWith("/dashboard/broker")
        ? "Broker dashboard"
        : destination.startsWith("/dashboard/builder")
          ? "Builder dashboard"
          : "Dashboard";
    const isSeeker = /^\/dashboard(?:\/(?:buyer|tenant))?$/.test(destination);
    const savedLinks: AccountNavItem[] = account.savedEnabled
      ? [
          { label: "Saved Properties", href: "/dashboard/buyer/saved-properties", icon: Heart },
          ...(isSeeker
            ? [{ label: "My Enquiries", href: "/dashboard/buyer/enquiries", icon: MessageSquare }]
            : []),
        ]
      : [];
    const workspaceLinks: AccountNavItem[] = [
      { label: "My Profile", href: "/dashboard/profile", icon: User },
      ...savedLinks,
      ...roleLinks,
      { label: "Account Settings", href: "/dashboard/settings", icon: Settings },
      { label: "Help & Support", href: "/dashboard/support", icon: HelpCircle },
    ].filter(({ href }) => href !== destination);
    return [
      {
        label: destination === "/dashboard/profile" ? "My Profile" : label,
        href: destination,
        icon: destination === "/dashboard/profile" ? User : LayoutDashboard,
      },
      ...workspaceLinks,
    ];
  }

  const label = account.destination.startsWith("/complete-profile")
    ? "Complete profile"
    : account.destination.startsWith("/broker/onboarding")
      ? "Set up broker access"
      : account.destination.startsWith("/broker/status")
        ? "Broker application status"
        : account.destination.startsWith("/account/")
          ? "Account access"
          : "Browse properties";
  return [
    { label, href: account.destination, icon: User },
    ...(account.savedEnabled && account.destination === "/properties"
      ? [
          { label: "Saved Properties", href: "/saved", icon: Heart },
          { label: "My Enquiries", href: "/my-enquiries", icon: MessageSquare },
        ]
      : []),
    { label: "Help & Support", href: "/contact", icon: HelpCircle },
  ];
}

function RecentSearches({ onNavigate }: { onNavigate: () => void }) {
  const [items, setItems] = React.useState<RecentSearchRecord[]>([]);
  React.useEffect(() => setItems(readRecentSearches().slice(0, 3)), []);
  if (items.length === 0) return null;
  return (
    <div className="mt-2 border-t border-border pt-2">
      <p className="px-3 pb-1 text-xs font-semibold text-slate-blue-700">Recent Searches</p>
      {items.map(({ url, label }) => (
        <Link
          key={url}
          href={url}
          prefetch={false}
          onClick={onNavigate}
          className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <History size={16} className="shrink-0 text-slate-blue-700" aria-hidden="true" />
          <span className="min-w-0 truncate">{label}</span>
        </Link>
      ))}
    </div>
  );
}

export function PublicAccountLinks({
  account,
  onNavigate,
}: {
  account: PublicAccountNavigation;
  onNavigate: () => void;
}) {
  return (
    <div className="space-y-1">
      {accountLinks(account).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          onClick={onNavigate}
          className="group flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors duration-fast hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Icon
            size={16}
            className="shrink-0 text-slate-blue-700 transition-colors group-hover:text-primary"
            aria-hidden="true"
          />
          <span>{label}</span>
        </Link>
      ))}
      {!account.isAuthenticated && !account.publicLaunchMode ? (
        <div className="mt-2 border-t border-border pt-2">
          <Link
            href="/broker/login"
            prefetch={false}
            onClick={onNavigate}
            className="group flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-warm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <Briefcase size={14} className="shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span>Broker Partner Sign In</span>
          </Link>
        </div>
      ) : null}
      {account.isAuthenticated && !account.publicLaunchMode ? (
        <RecentSearches onNavigate={onNavigate} />
      ) : null}
      {account.isAuthenticated ? (
        <div className="mt-2 border-t border-border px-1 pt-2">
          <SignOutButton />
        </div>
      ) : null}
    </div>
  );
}

export function HeaderAccountMenu({
  account,
  navigationKey,
}: {
  account: PublicAccountNavigation;
  navigationKey: string;
}) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setOpen(false), [navigationKey]);

  if (!hasPublicAccountMenu(account)) return null;

  const roleLabel = accountRoleLabel(account);
  const shortName = account.name.trim().split(/\s+/)[0] || "Account";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={account.isAuthenticated ? `${shortName}: Account menu` : "Account menu"}
          className={cn(
            "h-10 min-h-0 w-10 shrink-0 gap-1.5 rounded-[10px] border border-border bg-surface px-0 text-[13.5px] font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm md:w-auto md:px-2.5 xl:px-3",
            open && "border-primary bg-primary-subtle text-primary",
          )}
        >
          {account.isAuthenticated ? (
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
            >
              {accountInitials(account.name)}
            </span>
          ) : (
            <CircleUserRound
              size={18}
              className={cn("shrink-0", open ? "text-primary" : "text-slate-blue-700")}
              aria-hidden="true"
            />
          )}
          <span className="hidden max-w-[6.5rem] truncate xl:inline">
            {account.isAuthenticated ? shortName : "Account"}
          </span>
          <ChevronDown
            size={13}
            className={cn(
              "hidden shrink-0 text-slate-blue-700 transition-transform duration-base md:inline",
              open && "rotate-180 text-primary",
            )}
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Account"
        className="max-h-[calc(100dvh-var(--public-header-offset,68px)-1rem)] w-72 overflow-y-auto overflow-x-hidden rounded-xl border border-border bg-surface p-0 shadow-floating"
        sideOffset={10}
      >
        <div className="border-b border-border bg-warm/70 px-4 py-3">
          {account.isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
              >
                {accountInitials(account.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-foreground">
                  {account.name}
                </p>
                {roleLabel ? (
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-blue-700">
                    {roleLabel}
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <div>
              <p className="font-display text-sm font-bold text-foreground">
                Your Property25 Account
              </p>
              <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                Sign in to save homes, track enquiries, and manage listings.
              </p>
            </div>
          )}
        </div>
        <div className="p-2">
          <PublicAccountLinks account={account} onNavigate={() => setOpen(false)} />
        </div>
      </PopoverContent>
    </Popover>
  );
}
