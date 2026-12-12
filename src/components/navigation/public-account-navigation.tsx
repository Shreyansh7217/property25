"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, CircleUserRound } from "lucide-react";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface PublicAccountNavigation {
  name: string;
  destination: string;
  isAuthenticated: boolean;
  publicLaunchMode: boolean;
  isAdmin: boolean;
}

export function hasPublicAccountMenu(account: PublicAccountNavigation) {
  return !account.publicLaunchMode || (account.isAuthenticated && account.isAdmin);
}

export function hasPublicDashboardLinks(account: PublicAccountNavigation) {
  return account.isAuthenticated && !account.publicLaunchMode && /^\/dashboard(?:\/|$)/.test(account.destination);
}

function accountLinks(account: PublicAccountNavigation) {
  if (!hasPublicAccountMenu(account)) return [];
  if (!account.isAuthenticated) return [
    { label: "Log in", href: "/login" },
    { label: "Register", href: "/register" },
  ];

  if (account.isAdmin && (account.publicLaunchMode || account.destination === "/admin")) {
    return [{ label: "Admin Console", href: "/admin" }];
  }

  if (hasPublicDashboardLinks(account)) {
    const { destination } = account;
    const roleLinks = destination.startsWith("/dashboard/owner")
      ? [{ label: "Listing enquiries", href: "/dashboard/owner/enquiries" }]
      : destination.startsWith("/dashboard/broker")
        ? [{ label: "Leads", href: "/dashboard/broker/leads" }]
        : [];
    const label = destination.startsWith("/dashboard/owner")
      ? "Owner dashboard"
      : destination.startsWith("/dashboard/broker")
        ? "Broker dashboard"
        : destination.startsWith("/dashboard/builder") ? "Builder dashboard" : "Dashboard";
    const workspaceLinks = [
      { label: "Profile", href: "/dashboard/profile" },
      ...roleLinks,
      { label: "Settings", href: "/dashboard/settings" },
      { label: "Help & Support", href: "/dashboard/support" },
    ].filter(({ href }) => href !== destination);
    return [{ label: destination === "/dashboard/profile" ? "Profile" : label, href: destination }, ...workspaceLinks];
  }

  const label = account.destination.startsWith("/complete-profile")
    ? "Complete profile"
    : account.destination.startsWith("/broker/onboarding")
      ? "Set up broker access"
      : account.destination.startsWith("/broker/status")
        ? "Broker application status"
        : account.destination.startsWith("/account/") ? "Account access" : "Browse properties";
  return [
    { label, href: account.destination },
    { label: "Help & Support", href: "/contact" },
  ];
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
      {accountLinks(account).map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          onClick={onNavigate}
          className="flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {label}
        </Link>
      ))}
      {account.isAuthenticated && (
        <div className="mt-2 border-t border-border px-1 pt-2">
          <SignOutButton />
        </div>
      )}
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

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label="Account menu"
          className="hidden size-11 shrink-0 gap-1.5 px-0 md:inline-flex md:w-auto md:px-2 xl:border xl:border-border"
        >
          {account.isAuthenticated ? (
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-xs font-semibold text-primary">
              {account.name.trim().slice(0, 1).toUpperCase() || "A"}
            </span>
          ) : (
            <CircleUserRound size={19} className="shrink-0 text-supporting" aria-hidden="true" />
          )}
          {!account.isAuthenticated && <span className="hidden 2xl:inline">Account</span>}
          <ChevronDown size={14} className="hidden shrink-0 text-supporting sm:inline" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Account" className="w-60 p-2" sideOffset={10}>
        {account.isAuthenticated && (
          <p className="mb-1 break-words border-b border-border px-3 py-2 text-sm font-semibold text-foreground">{account.name}</p>
        )}
        <PublicAccountLinks account={account} onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
