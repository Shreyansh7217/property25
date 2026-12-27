"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import { BrandLogo, BrandSymbol } from "@/components/brand/brand-logo";
import {
  BUYER_BOTTOM_NAV,
  BUYER_HOME,
  BUYER_NAV_SECTIONS,
  buyerInitials,
  resolveBuyerPage,
  type BuyerNavItem,
} from "@/components/buyer/buyer-navigation";
import { BuyerShellProvider } from "@/components/buyer/buyer-shell-context";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";
import { RoleSwitcher } from "@/components/dashboard/role-switcher";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { useSavedPropertiesOptional } from "@/components/property/saved-properties-context";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { PlatformRoleType } from "@/types";
import { cn } from "@/lib/utils/cn";

const SIDEBAR_KEY = "property25_buyer_sidebar";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface BuyerDashboardShellProps {
  children: React.ReactNode;
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  roles: readonly PlatformRoleType[];
  activeRole: PlatformRoleType | null;
  unreadNotifications: number;
}

export function BuyerDashboardShell({
  children,
  fullName,
  email,
  avatarUrl,
  roles,
  activeRole,
  unreadNotifications,
}: BuyerDashboardShellProps) {
  const pathname = usePathname() ?? BUYER_HOME;
  const page = resolveBuyerPage(pathname);
  const savedCount = useSavedPropertiesOptional()?.count ?? 0;
  const [collapsed, setCollapsed] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [unread, setUnread] = React.useState(unreadNotifications);
  const [signingOut, setSigningOut] = React.useState(false);
  const menuTrigger = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => setUnread(unreadNotifications), [unreadNotifications]);
  React.useEffect(() => {
    const onSync = (event: Event) => {
      const count = (event as CustomEvent<{ unreadCount?: number }>).detail?.unreadCount;
      if (typeof count === "number") setUnread(Math.max(0, count));
    };
    window.addEventListener(NOTIFICATION_SYNC_EVENT, onSync);
    return () => window.removeEventListener(NOTIFICATION_SYNC_EVENT, onSync);
  }, []);
  React.useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(SIDEBAR_KEY) === "collapsed");
    } catch {
      // Without storage the sidebar starts open.
    }
  }, []);
  React.useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, next ? "collapsed" : "open");
    } catch {
      // The choice then lasts until the page is reloaded.
    }
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/login");
    }
  }

  const badgeFor = (item: BuyerNavItem) =>
    item.id === "notifications" ? unread : item.id === "saved" ? savedCount : 0;

  const avatar = (size: string) =>
    avatarUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={avatarUrl} alt="" className={cn(size, "shrink-0 rounded-full object-cover")} />
    ) : (
      <span
        aria-hidden="true"
        className={cn(size, "flex shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground")}
      >
        {buyerInitials(fullName)}
      </span>
    );

  function navLink(item: BuyerNavItem, compact: boolean) {
    const active = item.id === page.id;
    const Icon = item.icon;
    const badge = badgeFor(item);
    const link = (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={compact ? item.label : undefined}
        className={cn(
          "group relative flex items-center rounded-lg text-sm font-medium transition-colors duration-fast motion-reduce:transition-none",
          FOCUS,
          compact ? "mx-auto h-11 w-11 justify-center" : "min-h-11 gap-3 px-3",
          active ? "bg-primary-subtle text-primary" : "text-foreground/80 hover:bg-warm hover:text-foreground"
        )}
      >
        {active ? <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-primary" /> : null}
        <Icon
          className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary" : "text-slate-blue-700 group-hover:text-primary")}
          aria-hidden="true"
        />
        {compact ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
        {badge > 0 ? (
          compact ? (
            <span aria-hidden="true" className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-surface" />
          ) : (
            <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-xs font-bold tabular-nums text-primary">
              {badge > 99 ? "99+" : badge}
              <span className="sr-only">{item.id === "notifications" ? " unread" : " saved"}</span>
            </span>
          )
        ) : null}
      </Link>
    );
    return (
      <li key={item.id}>
        {compact ? (
          <Tooltip>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{badge > 0 ? `${item.label} (${badge})` : item.label}</TooltipContent>
          </Tooltip>
        ) : (
          link
        )}
      </li>
    );
  }

  const signOutButton = (compact: boolean) => (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={signingOut}
      aria-label={compact ? "Log out" : undefined}
      className={cn(
        "flex items-center rounded-lg text-sm font-medium text-foreground/80 transition-colors duration-fast hover:bg-destructive/10 hover:text-destructive disabled:opacity-60",
        FOCUS,
        compact ? "mx-auto h-11 w-11 justify-center" : "min-h-11 w-full gap-3 px-3"
      )}
    >
      <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      {compact ? null : <span>{signingOut ? "Logging out…" : "Log out"}</span>}
    </button>
  );

  const sections = (compact: boolean) => (
    <nav aria-label="Buyer dashboard" className={cn("flex-1 overflow-y-auto py-4", compact ? "px-2" : "px-3")}>
      <div className={compact ? "space-y-3" : "space-y-5"}>
        {BUYER_NAV_SECTIONS.map((section, index) => (
          <div key={section.id}>
            {compact ? (
              index > 0 ? <div className="mx-2 mb-3 h-px bg-border" aria-hidden="true" /> : null
            ) : (
              <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{section.title}</p>
            )}
            <ul className="space-y-0.5">{section.items.map((item) => navLink(item, compact))}</ul>
          </div>
        ))}
      </div>
    </nav>
  );

  return (
    <BuyerShellProvider>
      <TooltipProvider delayDuration={150}>
        <div className="property25-theme min-h-screen bg-background text-foreground" data-buyer-shell="true">
          <a
            href="#buyer-main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
          >
            Skip to main content
          </a>
          <div className="flex min-h-screen">
            <aside
              aria-label="Sidebar"
              className={cn(
                "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex",
                collapsed ? "w-[76px]" : "w-64"
              )}
            >
              <div className={cn("flex h-16 shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "justify-between pl-5 pr-3")}>
                {collapsed ? (
                  <Link href="/" aria-label="Property25 home" className={cn("rounded-md", FOCUS)}>
                    <BrandSymbol className="h-9 w-9" />
                  </Link>
                ) : (
                  <Link href="/" aria-label="Property25 home" className={cn("rounded-md", FOCUS)}>
                    <BrandLogo variant="header" />
                  </Link>
                )}
                {collapsed ? null : (
                  <Button type="button" variant="ghost" size="icon" aria-label="Collapse sidebar" onClick={toggleSidebar} className="h-9 w-9 text-muted-foreground">
                    <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
              {sections(collapsed)}
              <div className={cn("shrink-0 space-y-1 border-t border-border", collapsed ? "p-2" : "p-3")}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="button" variant="ghost" size="icon" aria-label="Expand sidebar" onClick={toggleSidebar} className="mx-auto flex h-11 w-11 text-muted-foreground">
                        <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">Expand sidebar</TooltipContent>
                  </Tooltip>
                ) : null}
                {signOutButton(collapsed)}
              </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-3 sm:px-6 lg:px-8">
                <div className="flex min-w-0 items-center gap-2">
                  <Link href="/" aria-label="Property25 home" className={cn("shrink-0 rounded-md lg:hidden", FOCUS)}>
                    <BrandSymbol className="h-9 w-9" />
                  </Link>
                  <div className="min-w-0">
                    <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                      {page.section ? (
                        <>
                          <Link href={BUYER_HOME} className={cn("rounded-sm hover:text-primary", FOCUS)}>My account</Link>
                          <ChevronRight className="h-3 w-3" aria-hidden="true" />
                          <span>{page.section}</span>
                        </>
                      ) : (
                        <span>My account</span>
                      )}
                    </nav>
                    <p className="truncate font-display text-base font-semibold leading-tight text-foreground">{page.title}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href="/properties"
                    className={cn(
                      "hidden h-10 w-60 items-center gap-2 rounded-lg border border-border bg-warm/60 px-3 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground xl:flex",
                      FOCUS
                    )}
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search city, locality, project
                  </Link>
                  <Button asChild variant="outline" size="sm" className="hidden h-10 sm:inline-flex xl:hidden">
                    <Link href="/properties">
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Explore
                    </Link>
                  </Button>
                  <GlobalNotificationBell initialUnreadCount={unread} />
                  <Popover open={accountOpen} onOpenChange={setAccountOpen}>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className={cn("flex h-11 items-center gap-2 rounded-full border border-border bg-surface p-1 transition-colors hover:border-border-strong md:pr-3", FOCUS)}
                      >
                        {avatar("h-8 w-8")}
                        <span className="sr-only">{`Account menu for ${fullName}`}</span>
                        <span aria-hidden="true" className="hidden max-w-[130px] truncate text-sm font-medium md:inline">{fullName}</span>
                        <ChevronDown className="hidden h-4 w-4 text-muted-foreground md:inline" aria-hidden="true" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="property25-theme w-64 rounded-xl border border-border bg-surface p-0 shadow-dropdown">
                      <div className="border-b border-border px-4 py-3">
                        <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
                        <p className="truncate text-xs text-muted-foreground">{email}</p>
                      </div>
                      <ul className="p-1.5">
                        {BUYER_NAV_SECTIONS.find((section) => section.id === "account")!.items.map(({ id, href, label, icon: Icon }) => (
                          <li key={id}>
                            <Link href={href} onClick={() => setAccountOpen(false)} className={cn("flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-foreground hover:bg-warm", FOCUS)}>
                              <Icon className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                              {label}
                            </Link>
                          </li>
                        ))}
                        <li>
                          <Link href="/" className={cn("flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm text-foreground hover:bg-warm", FOCUS)}>
                            <Globe className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                            Property25 website
                          </Link>
                        </li>
                      </ul>
                      <RoleSwitcher roles={roles} activeRole={activeRole} />
                      <div className="border-t border-border p-1.5">{signOutButton(false)}</div>
                    </PopoverContent>
                  </Popover>
                </div>
              </header>

              <main id="buyer-main" tabIndex={-1} className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-28 pt-5 focus:outline-none sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
                {children}
              </main>
            </div>
          </div>

          <nav
            aria-label="Quick navigation"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[var(--safe-bottom)] lg:hidden"
          >
            <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
              {BUYER_BOTTOM_NAV.map((item) => {
                const active = item.id === page.id;
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex h-full flex-col items-center justify-center gap-1 text-xs font-medium", FOCUS, active ? "text-primary" : "text-muted-foreground")}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <button
                  ref={menuTrigger}
                  type="button"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen(true)}
                  className={cn("relative flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground", FOCUS)}
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                  Menu
                </button>
              </li>
            </ul>
          </nav>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetContent
              side="left"
              closeLabel="Close menu"
              className="property25-theme flex w-[304px] max-w-[86vw] flex-col p-0"
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                menuTrigger.current?.focus();
              }}
            >
              <SheetTitle className="sr-only">Buyer dashboard menu</SheetTitle>
              <SheetDescription className="sr-only">All pages of your Property25 account.</SheetDescription>
              <div className="flex items-center gap-3 border-b border-border p-4 pr-12">
                {avatar("h-10 w-10")}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{email}</p>
                </div>
              </div>
              {sections(false)}
              <div className="shrink-0 border-t border-border p-3">{signOutButton(false)}</div>
            </SheetContent>
          </Sheet>
        </div>
      </TooltipProvider>
    </BuyerShellProvider>
  );
}
