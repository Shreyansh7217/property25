"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { AccountMenu } from "@/components/navigation/account-menu";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  MessageSquare,
  ClipboardList,
  CreditCard,
  Eye,
  Heart,
  Laptop,
  LayoutDashboard,
  MessageSquareText,
  PlusCircle,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { RoleSwitcher } from "@/components/dashboard/role-switcher";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { PlatformRoleType } from "@/types";

// Each account type downloads its own frame only.
const BrokerDashboardShell = dynamic(() =>
  import("@/components/broker/broker-shell").then((module) => module.BrokerDashboardShell)
);
const OwnerDashboardShell = dynamic(() =>
  import("@/components/owner/owner-shell").then((module) => module.OwnerDashboardShell)
);

export interface DashboardFrameProps {
  children: React.ReactNode;
  fullName: string;
  email: string;
  emailVerified: boolean;
  roles: readonly PlatformRoleType[];
  activeRole: PlatformRoleType | null;
  canPost: boolean;
  isOwnerEligible: boolean;
  isBrokerEligible?: boolean;
  isBuilderEligible?: boolean;
  brokerAgency?: {
    id: string;
    name: string;
    status: string;
    role: string;
  } | null;
  builderOrg?: {
    id: string;
    name: string;
    status: string;
    role: string;
  } | null;
  isAdmin: boolean;
  unreadNotifications: number;
  propertiesHref: string;
  whatsappInboxEnabled?: boolean;
}

export function DashboardFrame({
  children,
  fullName,
  email,
  emailVerified,
  roles,
  activeRole,
  canPost,
  isOwnerEligible,
  isBrokerEligible = false,
  isBuilderEligible = false,
  brokerAgency = null,
  builderOrg = null,
  isAdmin,
  unreadNotifications,
  propertiesHref,
  whatsappInboxEnabled = false,
}: DashboardFrameProps) {
  const pathname = usePathname();
  const inBrokerPortal = pathname.startsWith("/dashboard/broker");
  const inBuilderPortal = pathname.startsWith("/dashboard/builder");
  // Support and account pages are shared, but an owner keeps the owner sidebar on them.
  const inOwnerPortal =
    pathname.startsWith("/dashboard/owner") ||
    (activeRole === "OWNER" && !inBrokerPortal && !inBuilderPortal);

  const ownerNav = [
    {href:"/dashboard/owner",label:"Overview",icon:LayoutDashboard,exact:true},
    {href:"/dashboard/owner/properties",label:"My Property",icon:Building2},
    {href:"/dashboard/owner/enquiries",label:"Enquiries",icon:MessageSquareText},
    {href:"/dashboard/owner/payments",label:"Payment",icon:CreditCard},
    {href:"/dashboard/owner/profile",label:"Profile",icon:UserRound},
    {href:"/dashboard/support",label:"Help / Support",icon:ShieldCheck},
  ];

  const brokerNav = [
    { href: "/dashboard/broker", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/broker/properties", label: "My Properties", icon: Building2, exact: true },
    { href: "/dashboard/broker/properties/new", label: "Add New Property", icon: PlusCircle },
    { href: "/dashboard/broker/pending-approvals", label: "Pending Approvals", icon: ClipboardList },
    { href: "/dashboard/broker/views", label: "Property Views", icon: Eye },
    { href: "/dashboard/broker/leads", label: "Enquiries", icon: MessageSquareText },
    { href: "/dashboard/broker/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/dashboard/broker/profile", label: "Broker Profile", icon: UserRound },
    { href: "/dashboard/broker/verification", label: "Verification", icon: ShieldCheck },
    { href: "/dashboard/broker/notifications", label: "Notifications", icon: Bell, badge: unreadNotifications || undefined },
    { href: "/dashboard/broker/payments", label: "Payment History", icon: CreditCard },
    { href: "/dashboard/broker/settings", label: "Settings", icon: Settings },
    { href: "/dashboard/broker/support", label: "Support", icon: ShieldCheck },
  ];

  const builderNav = [
    { href: "/dashboard/builder", label: "Builder Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/builder/projects", label: "My Projects", icon: Building2 },
    { href: "/dashboard/builder/properties", label: "Unit Listings", icon: ClipboardList },
    { href: "/dashboard/builder/leads", label: "Project Leads", icon: MessageSquareText },
    { href: "/dashboard/builder/team", label: "Developer Team", icon: Users },
    { href: "/dashboard/builder/profile", label: "Developer Profile", icon: Briefcase },
    {
      href: "/dashboard/notifications",
      label: "Notifications",
      icon: Bell,
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
  ];

  const genericNav = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    ...(isOwnerEligible
      ? [{ href: "/dashboard/owner", label: "Owner Console", icon: Building2 }]
      : []),
    ...(isBrokerEligible
      ? [{ href: "/dashboard/broker", label: "Broker Console", icon: Briefcase }]
      : []),
    ...(isBuilderEligible
      ? [{ href: "/dashboard/builder", label: "Builder Portal", icon: Building2 }]
      : []),
    ...(canPost
      ? [
        { href: propertiesHref, label: "My properties", icon: Building2 },
        { href: "/post-property", label: "Post property", icon: PlusCircle },
      ]
      : []),
    { href: "/dashboard/buyer/saved-properties", label: "Saved properties", icon: Heart },
    { href: "/dashboard/buyer/enquiries", label: "My enquiries", icon: MessageSquare },
    {
      href: "/dashboard/notifications",
      label: "Notifications",
      icon: Bell,
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    { href: "/dashboard/support", label: "Support tickets", icon: ShieldCheck },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
    { href: "/dashboard/settings", label: "Preferences & security", icon: Settings },
    { href: "/dashboard/settings/notifications", label: "Notification settings", icon: Bell },
    { href: "/dashboard/sessions", label: "Active sessions", icon: Laptop },
  ];

  const navigation = inOwnerPortal
    ? ownerNav
    : inBrokerPortal
      ? brokerNav
      : inBuilderPortal
        ? builderNav
        : genericNav;

  const activeNavHref = React.useMemo(() => {
    const exactMatch = navigation.find((item) => pathname === item.href);
    if (exactMatch) return exactMatch.href;
    const prefixMatch = navigation
      .filter(
        (item) =>
          !("exact" in item && item.exact) &&
          pathname.startsWith(`${item.href}/`)
      )
      .sort((a, b) => b.href.length - a.href.length);
    return prefixMatch[0]?.href ?? null;
  }, [navigation, pathname]);

  if (inBrokerPortal) {
    return (
      <BrokerDashboardShell
        fullName={fullName}
        email={email}
        emailVerified={emailVerified}
        roles={roles}
        activeRole={activeRole}
        canPost={canPost}
        brokerAgency={brokerAgency}
        isAdmin={isAdmin}
        unreadNotifications={unreadNotifications}
        whatsappInboxEnabled={whatsappInboxEnabled}
      >
        {children}
      </BrokerDashboardShell>
    );
  }

  if (inOwnerPortal) {
    return (
      <OwnerDashboardShell
        fullName={fullName}
        email={email}
        emailVerified={emailVerified}
        roles={roles}
        activeRole={activeRole}
        canPost={canPost}
        isAdmin={isAdmin}
        unreadNotifications={unreadNotifications}
      >
        {children}
      </OwnerDashboardShell>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background text-foreground">
      <header className="mx-auto flex max-w-[1400px] items-center justify-between border-b px-4 py-4 sm:px-6"><BrandLogo variant="header"/><AccountMenu name={fullName} destination="/dashboard"/></header>
      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-9">
        <aside className="h-fit overflow-hidden rounded-2xl border border-border bg-surface shadow-card lg:sticky lg:top-24">
          <div className="border-b border-border bg-primary px-5 py-4 text-primary-foreground lg:py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
                  {inOwnerPortal
                    ? "Self Owner workspace"
                    : inBrokerPortal
                      ? brokerAgency
                        ? brokerAgency.name
                        : "Independent Broker"
                      : inBuilderPortal
                        ? builderOrg
                          ? builderOrg.name
                          : "Builder & Developer Portal"
                        : "My workspace"}
                </p>
                <p className="mt-1.5 truncate font-display text-lg font-bold text-white">
                  {fullName}
                </p>
                <p className="mt-0.5 truncate text-xs text-white/80">{email}</p>
              </div>
              <Link
                href="/"
                className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20"
              >
                Home
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge className="border border-white/15 bg-white/10 text-[11px] font-semibold text-white">
                {activeRole === "OWNER" ? "Self Owner" : (activeRole ?? "BUYER").replaceAll("_", " ")}
              </Badge>
              {emailVerified ? (
                <Badge className="border border-emerald-400/25 bg-emerald-500/15 text-[10px] font-semibold text-emerald-100">
                  Verified
                </Badge>
              ) : (
                <Badge className="border border-amber-400/25 bg-amber-500/15 text-[10px] font-semibold text-amber-100">
                  Email Pending
                </Badge>
              )}
            </div>
          </div>

          <nav
            aria-label={
              inOwnerPortal
                ? "Owner dashboard navigation"
                : inBrokerPortal
                  ? "Broker dashboard navigation"
                  : "Account navigation"
            }
            className="flex gap-1 overflow-x-auto p-2.5 lg:flex-col"
          >
            {navigation.map((item, index) => {
              const Icon = item.icon;
              const isActive = item.href === activeNavHref;

              return (
                <React.Fragment key={item.href}>
                {inBrokerPortal && [0, 4, 7].includes(index) && <p className="hidden px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[.2em] text-[#6B1D2F] lg:block">{index === 0 ? "Workspace" : index === 4 ? "Performance" : "Account"}</p>}
                <Link
                  href={item.href}
                  prefetch={false}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex shrink-0 items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-accent text-accent-foreground shadow-subtle"
                      : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  )}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-accent-foreground" : "text-accent"
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  {"badge" in item && typeof item.badge === "number" && item.badge > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-accent text-accent-foreground"
                      )}
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  ) : null}
                </Link>
                </React.Fragment>
              );
            })}

            {inOwnerPortal ? (
              <div className="hidden border-t border-border pt-2 lg:block">
                <Link
                  href="/dashboard/buyer/saved-properties"
                  className="inline-flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <Heart className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Saved Properties</span>
                </Link>
                <Link
                  href="/dashboard/sessions"
                  className="inline-flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <Laptop className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Active Sessions</span>
                </Link>
              </div>
            ) : null}

            {isAdmin ? (
              <Link
                href="/admin"
                className="inline-flex shrink-0 items-center gap-2.5 rounded-lg bg-accent-subtle px-3 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/15"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
            ) : null}
          </nav>

          {isAdmin || !roles.some(role=>["OWNER","BROKER","AGENCY_ADMIN"].includes(role)) ? <RoleSwitcher roles={roles} activeRole={activeRole} /> : null}
          <div className="hidden border-t border-border p-2.5 lg:block">
            <SignOutButton />
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-end gap-3">
            <GlobalNotificationBell initialUnreadCount={unreadNotifications} />
          </div>
          {children}
        </section>
        <div className="lg:hidden">
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}
