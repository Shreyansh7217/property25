"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Building2,
  Calculator,
  CalendarCheck2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileText,
  Heart,
  Laptop,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { LazyToaster } from "@/components/ui/lazy-toaster";
import { BrandLogo } from "@/components/brand/brand-logo";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";
import { RoleSwitcher } from "@/components/dashboard/role-switcher";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { OwnerComingSoonDialog } from "@/components/owner/owner-coming-soon-dialog";
import { OwnerFeatureIcon } from "@/components/owner/owner-feature-icon";
import { OwnerQuickJump } from "@/components/owner/owner-quick-jump";
import {
  buildOwnerNavigationSections,
  formatOwnerWorkspaceRole,
  getOwnerInitials,
  resolveActiveOwnerNavId,
  resolveOwnerBreadcrumbs,
  type OwnerNavIconName,
} from "@/components/owner/owner-navigation-config";
import { OwnerUpcomingToolsSheet } from "@/components/owner/owner-upcoming-tools-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  canRoleDiscoverOwnerFutureFeature,
  getOwnerFutureFeaturesByCategory,
  OWNER_FUTURE_CATEGORIES,
  OWNER_FUTURE_FEATURE_REGISTRY,
  type OwnerFutureCategoryId,
  type OwnerFutureFeatureDefinition,
} from "@/lib/owner/owner-feature-registry";
import { cn } from "@/lib/utils/cn";
import type { PlatformRoleType } from "@/types";

const OWNER_SIDEBAR_STORAGE_KEY = "p25.owner.sidebarCollapsed";

export interface OwnerDashboardShellProps {
  children: React.ReactNode;
  fullName: string;
  email: string;
  emailVerified: boolean;
  roles: readonly PlatformRoleType[];
  activeRole: PlatformRoleType | null;
  canPost: boolean;
  isAdmin: boolean;
  unreadNotifications: number;
  /** Optional override for unit tests and dev showroom preview */
  initialPathname?: string;
  /** Optional override for unit tests and dev showroom preview */
  initialCollapsed?: boolean;
  /** Optional initially expanded future categories (always empty/collapsed by default) */
  initialExpandedFutureCategories?: readonly OwnerFutureCategoryId[];
}

export function OwnerNavIcon({
  name,
  className,
}: {
  name: OwnerNavIconName;
  className?: string;
}) {
  switch (name) {
    case "overview":
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case "properties":
      return <Building2 className={className} aria-hidden="true" />;
    case "post_property":
      return <PlusCircle className={className} aria-hidden="true" />;
    case "drafts":
      return <FileText className={className} aria-hidden="true" />;
    case "visits":
      return <CalendarCheck2 className={className} aria-hidden="true" />;
    case "enquiries":
      return <MessageSquareText className={className} aria-hidden="true" />;
    case "analytics":
      return <BarChart3 className={className} aria-hidden="true" />;
    case "payments":
      return <CreditCard className={className} aria-hidden="true" />;
    case "tools":
      return <Calculator className={className} aria-hidden="true" />;
    case "notifications":
      return <Bell className={className} aria-hidden="true" />;
    case "profile":
      return <UserRound className={className} aria-hidden="true" />;
    case "settings":
      return <Settings className={className} aria-hidden="true" />;
    case "support":
      return <LifeBuoy className={className} aria-hidden="true" />;
  }
}

export function OwnerDashboardShell({
  children,
  fullName,
  email,
  emailVerified,
  roles,
  activeRole,
  canPost,
  isAdmin,
  unreadNotifications,
  initialPathname,
  initialCollapsed,
  initialExpandedFutureCategories = [],
}: OwnerDashboardShellProps) {
  const routerPathname = usePathname();
  const pathname = initialPathname ?? routerPathname ?? "/dashboard/owner";

  const [collapsed, setCollapsed] = React.useState<boolean>(initialCollapsed ?? false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = React.useState(false);
  const [liveUnreadCount, setLiveUnreadCount] = React.useState(unreadNotifications);
  const [expandedFutureCategories, setExpandedFutureCategories] = React.useState<
    Record<string, boolean>
  >(() =>
    Object.fromEntries(initialExpandedFutureCategories.map((id) => [id, true]))
  );
  const [openCollapsedCategoryId, setOpenCollapsedCategoryId] =
    React.useState<OwnerFutureCategoryId | null>(null);
  const [activeUpcomingFeature, setActiveUpcomingFeature] =
    React.useState<OwnerFutureFeatureDefinition | null>(null);
  const [upcomingSheetOpen, setUpcomingSheetOpen] = React.useState(false);

  const mobileTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const lastLockedTriggerRef = React.useRef<HTMLElement | null>(null);
  const openingDialogFromMobileRef = React.useRef(false);

  const canDiscoverOwnerFutureTools = React.useMemo(
    () =>
      OWNER_FUTURE_FEATURE_REGISTRY.some((f) =>
        canRoleDiscoverOwnerFutureFeature(f, roles)
      ),
    [roles]
  );

  const toggleFutureCategory = React.useCallback(
    (categoryId: OwnerFutureCategoryId) => {
      setExpandedFutureCategories((prev) => ({
        ...prev,
        [categoryId]: !prev[categoryId],
      }));
    },
    []
  );

  const openLockedFeatureDialog = React.useCallback(
    (
      feature: OwnerFutureFeatureDefinition,
      triggerEl: HTMLElement | null,
      fromMobileDrawer: boolean
    ) => {
      setOpenCollapsedCategoryId(null);
      if (fromMobileDrawer) {
        openingDialogFromMobileRef.current = true;
        lastLockedTriggerRef.current = mobileTriggerRef.current;
        setMobileMenuOpen(false);
      } else {
        lastLockedTriggerRef.current = triggerEl;
      }
      setActiveUpcomingFeature(feature);
    },
    []
  );

  React.useEffect(() => {
    setLiveUnreadCount(unreadNotifications);
  }, [unreadNotifications]);

  React.useEffect(() => {
    const onSync = (event: Event) => {
      const detail = (event as CustomEvent<{ unreadCount?: number }>).detail;
      if (typeof detail?.unreadCount === "number") {
        setLiveUnreadCount(Math.max(0, detail.unreadCount));
      }
    };
    window.addEventListener(NOTIFICATION_SYNC_EVENT, onSync);
    return () => window.removeEventListener(NOTIFICATION_SYNC_EVENT, onSync);
  }, []);

  React.useEffect(() => {
    if (initialCollapsed !== undefined) return;
    try {
      const stored = window.localStorage.getItem(OWNER_SIDEBAR_STORAGE_KEY);
      if (stored === "1") setCollapsed(true);
      if (stored === "0") setCollapsed(false);
    } catch {
      // Ignore storage access restrictions
    }
  }, [initialCollapsed]);

  const toggleCollapsed = React.useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(OWNER_SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage write failures
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  const sections = React.useMemo(
    () =>
      buildOwnerNavigationSections({
        canPost,
        unreadNotifications: liveUnreadCount,
      }),
    [canPost, liveUnreadCount]
  );

  const activeNavId = React.useMemo(
    () => resolveActiveOwnerNavId(sections, pathname),
    [sections, pathname]
  );

  const breadcrumbs = React.useMemo(
    () => resolveOwnerBreadcrumbs(pathname),
    [pathname]
  );

  const initials = React.useMemo(() => getOwnerInitials(fullName), [fullName]);
  const roleLabel = React.useMemo(
    () => formatOwnerWorkspaceRole(activeRole, roles),
    [activeRole, roles]
  );
  const showRoleSwitcher =
    isAdmin || !roles.some((r) => ["OWNER", "BROKER", "AGENCY_ADMIN"].includes(r));

  function renderSidebarContent(isMobileDrawer: boolean) {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-surface text-foreground">
        {/* Top Brand + Collapse Control */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border/80",
            isCompact ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          {isCompact ? (
            <Link
              href="/dashboard/owner"
              aria-label="Property25 Owner Workspace Home"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-subtle transition hover:bg-primary-hover"
            >
              P25
            </Link>
          ) : (
            <Link
              href="/dashboard/owner"
              aria-label="Property25 Owner Workspace"
              className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo variant="header" />
            </Link>
          )}

          {!isMobileDrawer && !isCompact ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleCollapsed}
              aria-label="Collapse owner sidebar"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : null}
        </div>

        {/* Compact Owner Identity Strip (Approachable, non-broker) */}
        <div
          className={cn(
            "shrink-0 border-b border-border/70",
            isCompact ? "px-2 py-3" : "px-3.5 py-3.5"
          )}
        >
          {isCompact ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/dashboard/owner/profile"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-xs font-bold text-primary transition hover:bg-primary/15"
                  aria-label={`${fullName} — ${roleLabel}`}
                >
                  {initials}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                <p className="font-semibold">{fullName}</p>
                <p className="text-muted-foreground">{roleLabel}</p>
              </TooltipContent>
            </Tooltip>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/70 px-3 py-2.5">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-xs font-bold text-primary"
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {roleLabel}
                  </span>
                  {emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Email Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      Email Pending
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Property Owner Navigation"
          className={cn(
            "flex-1 overflow-y-auto py-3",
            isCompact ? "px-2" : "px-3"
          )}
        >
          <div className="space-y-5">
            {sections.map((section) => (
              <div key={section.id} className="space-y-1">
                {!isCompact ? (
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {section.title}
                  </p>
                ) : (
                  <div className="mx-2 my-1 h-px bg-border/70" aria-hidden="true" />
                )}

                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = item.id === activeNavId;

                    const linkContent = (
                      <Link
                        href={item.href}
                        prefetch={false}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => {
                          if (isMobileDrawer) setMobileMenuOpen(false);
                        }}
                        className={cn(
                          "group relative flex items-center rounded-lg text-[13.5px] font-medium transition-colors duration-150",
                          isCompact
                            ? "mx-auto h-11 w-11 justify-center"
                            : "min-h-[44px] justify-between gap-2.5 px-3 py-2",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-subtle"
                            : "text-foreground/80 hover:bg-background hover:text-foreground"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <OwnerNavIcon
                            name={item.icon}
                            className={cn(
                              "h-[18px] w-[18px] shrink-0 transition-colors",
                              isActive
                                ? "text-primary-foreground"
                                : "text-slate-blue-700 group-hover:text-primary"
                            )}
                          />
                          {!isCompact ? (
                            <span className="truncate">{item.label}</span>
                          ) : null}
                        </span>

                        {!isCompact && typeof item.badge === "number" && item.badge > 0 ? (
                          <span
                            className={cn(
                              "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-primary/10 text-primary"
                            )}
                          >
                            {item.badge > 99 ? "99+" : item.badge}
                          </span>
                        ) : null}

                        {isCompact && typeof item.badge === "number" && item.badge > 0 ? (
                          <span
                            aria-label={`${item.badge} unread`}
                            className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary ring-2 ring-surface"
                          />
                        ) : null}
                      </Link>
                    );

                    return (
                      <li key={item.id}>
                        {isCompact ? (
                          <Tooltip>
                            <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                            <TooltipContent side="right" className="text-xs font-medium">
                              {item.label}
                              {typeof item.badge === "number" && item.badge > 0
                                ? ` (${item.badge})`
                                : ""}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          linkContent
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {/* EXPLORE UPCOMING TOOLS — 6 Collapsible Categories (Collapsed by Default) */}
            {canDiscoverOwnerFutureTools ? (
              <div
                className={cn(
                  "border-t border-border/80 pt-4",
                  isCompact ? "space-y-1.5" : "space-y-1.5"
                )}
                data-testid="owner-upcoming-tools-section"
              >
                {!isCompact ? (
                  <div className="flex items-center justify-between gap-2 px-3 pb-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      Explore Upcoming Tools
                    </p>
                    <span className="rounded-full border border-border bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
                      {OWNER_FUTURE_FEATURE_REGISTRY.length}
                    </span>
                  </div>
                ) : null}

                {isCompact ? (
                  /* Collapsed Sidebar Rail: Category Icon Popovers (Never Forces Expand) */
                  <ul className="space-y-1">
                    {OWNER_FUTURE_CATEGORIES.map((category) => {
                      const features = getOwnerFutureFeaturesByCategory(category.id).filter(
                        (f) => canRoleDiscoverOwnerFutureFeature(f, roles)
                      );
                      if (features.length === 0) return null;
                      const isPopOpen = openCollapsedCategoryId === category.id;

                      return (
                        <li key={category.id}>
                          <Popover
                            open={isPopOpen}
                            onOpenChange={(open) =>
                              setOpenCollapsedCategoryId(open ? category.id : null)
                            }
                          >
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <PopoverTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`${category.name} — ${features.length} upcoming tools`}
                                    aria-expanded={isPopOpen}
                                    className={cn(
                                      "group relative mx-auto flex h-11 w-11 items-center justify-center rounded-lg text-slate-blue-700 transition-colors duration-150 hover:bg-background hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                      isPopOpen && "bg-background text-primary"
                                    )}
                                  >
                                    <OwnerFeatureIcon
                                      name={category.icon}
                                      className="h-[18px] w-[18px]"
                                    />
                                    <Lock
                                      aria-hidden="true"
                                      className="absolute bottom-1.5 right-1.5 h-2.5 w-2.5 text-muted-foreground group-hover:text-primary"
                                    />
                                  </button>
                                </PopoverTrigger>
                              </TooltipTrigger>
                              <TooltipContent side="right" className="text-xs font-medium">
                                {category.name} ({features.length} Coming Soon)
                              </TooltipContent>
                            </Tooltip>

                            <PopoverContent
                              side="right"
                              align="start"
                              sideOffset={10}
                              className="property25-theme property25-owner-shell w-72 rounded-xl border border-border bg-surface p-2 shadow-dropdown"
                            >
                              <div className="border-b border-border/80 px-2.5 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-bold text-foreground">
                                    {category.name}
                                  </p>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-background px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                    Coming Soon
                                  </span>
                                </div>
                              </div>
                              <ul className="mt-1.5 max-h-[60vh] space-y-0.5 overflow-y-auto">
                                {features.map((feature) => (
                                  <li key={feature.id}>
                                    <button
                                      type="button"
                                      aria-label={`${feature.name} — Coming soon`}
                                      onClick={(e) =>
                                        openLockedFeatureDialog(
                                          feature,
                                          e.currentTarget,
                                          false
                                        )
                                      }
                                      className="group flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-blue-700 transition-colors duration-150 hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        <OwnerFeatureIcon
                                          name={feature.icon}
                                          className="h-3.5 w-3.5 shrink-0 text-slate-blue-700/80 group-hover:text-primary"
                                        />
                                        <span className="truncate">{feature.name}</span>
                                      </span>
                                      <Lock
                                        className="h-3 w-3 shrink-0 text-muted-foreground/80 group-hover:text-primary"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </PopoverContent>
                          </Popover>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  /* Expanded Desktop & Mobile Collapsible Future Categories */
                  <>
                    <ul className="space-y-1">
                      {OWNER_FUTURE_CATEGORIES.map((category) => {
                        const features = getOwnerFutureFeaturesByCategory(category.id).filter(
                          (f) => canRoleDiscoverOwnerFutureFeature(f, roles)
                        );
                        if (features.length === 0) return null;
                        const isOpen = Boolean(expandedFutureCategories[category.id]);
                        const panelId = `${isMobileDrawer ? "mobile" : "desktop"}-owner-future-${category.id}`;

                        return (
                          <li key={category.id}>
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              onClick={() => toggleFutureCategory(category.id)}
                              className={cn(
                                "group flex w-full items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                isMobileDrawer ? "min-h-[44px]" : "min-h-[40px]",
                                isOpen
                                  ? "bg-background text-foreground"
                                  : "text-foreground/85 hover:bg-background/80 hover:text-foreground"
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <OwnerFeatureIcon
                                  name={category.icon}
                                  className={cn(
                                    "h-[17px] w-[17px] shrink-0 transition-colors",
                                    isOpen
                                      ? "text-primary"
                                      : "text-slate-blue-700 group-hover:text-primary"
                                  )}
                                />
                                <span className="truncate">{category.name}</span>
                              </span>

                              <span className="flex shrink-0 items-center gap-1">
                                <span className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                                  {features.length}
                                </span>
                                <ChevronRight
                                  aria-hidden="true"
                                  className={cn(
                                    "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                                    isOpen && "rotate-90 text-primary"
                                  )}
                                />
                              </span>
                            </button>

                            {isOpen ? (
                              <ul
                                id={panelId}
                                className="mt-1 ml-3 space-y-0.5 border-l border-border/80 pl-2"
                              >
                                {features.map((feature) => (
                                  <li key={feature.id}>
                                    <button
                                      type="button"
                                      aria-label={`${feature.name} — Coming soon`}
                                      title={`${feature.name} (Coming Soon)`}
                                      onClick={(e) =>
                                        openLockedFeatureDialog(
                                          feature,
                                          e.currentTarget,
                                          isMobileDrawer
                                        )
                                      }
                                      className={cn(
                                        "group flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] font-medium text-slate-blue-700 transition-colors duration-150 hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                        isMobileDrawer ? "min-h-[44px]" : "min-h-[36px]"
                                      )}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        <OwnerFeatureIcon
                                          name={feature.icon}
                                          className="h-3.5 w-3.5 shrink-0 text-slate-blue-700/75 group-hover:text-primary"
                                        />
                                        <span className="truncate">{feature.shortName}</span>
                                      </span>
                                      <Lock
                                        aria-hidden="true"
                                        className="h-3 w-3 shrink-0 text-muted-foreground/80 group-hover:text-primary"
                                      />
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isMobileDrawer) {
                            openingDialogFromMobileRef.current = true;
                            setMobileMenuOpen(false);
                          }
                          setUpcomingSheetOpen(true);
                        }}
                        className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/60 px-3 py-2 text-left text-[12px] font-semibold text-primary transition-colors duration-150 hover:border-primary/35 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="inline-flex items-center gap-2 whitespace-nowrap">
                          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Browse all upcoming tools</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </nav>

        {/* Bottom Utility Links & Sign Out */}
        <div
          className={cn(
            "shrink-0 border-t border-border/80 bg-surface",
            isCompact ? "space-y-2 p-2" : "space-y-2 p-3"
          )}
        >
          {isCompact && !isMobileDrawer ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={toggleCollapsed}
                  aria-label="Expand owner sidebar"
                  className="mx-auto flex h-10 w-10 text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                Expand sidebar
              </TooltipContent>
            </Tooltip>
          ) : (
            <>
              <Link
                href="/"
                className="flex min-h-[40px] items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              >
                <span className="inline-flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Browse Marketplace</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              </Link>

              {isAdmin ? (
                <Link
                  href="/admin"
                  className="flex min-h-[40px] items-center gap-2 rounded-lg bg-secondary/10 px-3 py-2 text-xs font-semibold text-slate-blue-700 transition-colors hover:bg-secondary/15"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Admin Console</span>
                </Link>
              ) : null}

              {showRoleSwitcher ? (
                <div className="pt-1">
                  <RoleSwitcher roles={roles} activeRole={activeRole} />
                </div>
              ) : null}

              <div className="pt-1">
                <SignOutButton />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={180}>
      <div
        data-owner-shell="true"
        data-sidebar-collapsed={collapsed ? "true" : "false"}
        className="property25-theme property25-owner-shell min-h-screen bg-background text-foreground"
      >
        <a
          href="#owner-main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-elevated"
        >
          Skip to owner dashboard content
        </a>

        <div className="flex min-h-screen w-full">
          {/* Desktop Persistent Owner Sidebar */}
          <aside
            aria-label="Owner sidebar"
            className={cn(
              "sticky top-0 hidden h-screen shrink-0 border-r border-border bg-surface transition-[width] duration-200 ease-out lg:block",
              collapsed ? "w-[72px]" : "w-[264px]"
            )}
          >
            {renderSidebarContent(false)}
          </aside>

          {/* Main Workspace Column */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Calm, Lightweight Owner Header */}
            <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-surface/95 px-4 backdrop-blur-sm sm:h-16 sm:px-6 lg:px-8">
              {/* Left: Mobile Menu Button + Breadcrumbs */}
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <Button
                  ref={mobileTriggerRef}
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open owner navigation menu"
                  aria-expanded={mobileMenuOpen}
                  className="h-11 w-11 shrink-0 text-foreground hover:bg-background lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </Button>

                <Link
                  href="/dashboard/owner"
                  aria-label="Property25 Owner Workspace"
                  className="lg:hidden"
                >
                  <BrandLogo variant="mobile-header" />
                </Link>

                <nav
                  aria-label="Owner workspace breadcrumb"
                  className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex"
                >
                  {breadcrumbs.map((crumb, idx) => {
                    const isLast = idx === breadcrumbs.length - 1;
                    return (
                      <React.Fragment key={`${crumb.label}-${idx}`}>
                        {idx > 0 ? (
                          <ChevronRight
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70"
                            aria-hidden="true"
                          />
                        ) : null}
                        {crumb.href && !isLast ? (
                          <Link
                            href={crumb.href}
                            className="truncate font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {crumb.label}
                          </Link>
                        ) : (
                          <span
                            className={cn(
                              "truncate",
                              isLast
                                ? "font-semibold text-foreground"
                                : "font-medium text-muted-foreground"
                            )}
                          >
                            {crumb.label}
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </nav>
              </div>

              {/* Right: Quick Nav Jump + Notification Bell + Primary Post Property CTA + Account Menu */}
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <OwnerQuickJump
                  sections={sections}
                  roles={roles}
                  onSelectUpcomingFeature={(feature) => setActiveUpcomingFeature(feature)}
                />
                {canPost ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="hidden h-10 gap-1.5 rounded-lg border-primary/25 bg-primary/5 px-3.5 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground sm:inline-flex"
                  >
                    <Link href="/post-property">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Post Property</span>
                    </Link>
                  </Button>
                ) : null}

                <GlobalNotificationBell
                  initialUnreadCount={liveUnreadCount}
                  notificationsHref="/dashboard/owner/notifications"
                  preferencesHref="/dashboard/owner/settings"
                />

                {/* Accessible Owner Account Menu */}
                <Popover open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-expanded={accountMenuOpen}
                      className="flex h-11 items-center gap-2 rounded-full border border-border bg-background/70 pl-1.5 pr-2.5 text-left transition-colors hover:border-primary/35 hover:bg-background sm:h-10"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground"
                      >
                        {initials}
                      </span>
                      <span className="sr-only">{`${fullName}: Open owner account menu`}</span>
                      <span aria-hidden="true" className="hidden max-w-[130px] truncate text-xs font-semibold text-foreground md:inline">
                        {fullName}
                      </span>
                      <ChevronDown
                        className="h-3.5 w-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="property25-theme property25-owner-shell w-64 rounded-xl border border-border bg-surface p-0 shadow-dropdown"
                  >
                    <div className="border-b border-border/80 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {fullName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{email}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <Badge
                          variant="secondary"
                          className="border-primary/20 bg-primary/10 text-[10px] font-semibold text-primary"
                        >
                          {roleLabel}
                        </Badge>
                        {emailVerified ? (
                          <Badge variant="success" className="text-[10px]">
                            Email Verified
                          </Badge>
                        ) : (
                          <Badge variant="warning" className="text-[10px]">
                            Email Pending
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="p-1.5">
                      <Link
                        href="/dashboard/owner/profile"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-background"
                      >
                        <UserRound className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        href="/dashboard/owner/settings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-background"
                      >
                        <Settings className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                        <span>Account Settings</span>
                      </Link>
                      <Link
                        href="/dashboard/owner/notifications"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-background"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Bell className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                          <span>Notifications</span>
                        </span>
                        {liveUnreadCount > 0 ? (
                          <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                            {liveUnreadCount}
                          </span>
                        ) : null}
                      </Link>
                      <Link
                        href="/dashboard/buyer/saved-properties"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-background"
                      >
                        <Heart className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                        <span>Saved Properties</span>
                      </Link>
                      <Link
                        href="/dashboard/sessions"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-background"
                      >
                        <Laptop className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                        <span>Active Sessions</span>
                      </Link>
                      <Link
                        href="/"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-background"
                      >
                        <ExternalLink className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                        <span>View Public Marketplace</span>
                      </Link>
                    </div>

                    <div className="border-t border-border/80 p-2">
                      <SignOutButton />
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </header>

            {/* Owner Main Content Container */}
            <main
              id="owner-main-content"
              className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8"
            >
              {children}
            </main>
          </div>
        </div>

        {/* Accessible Mobile Navigation Drawer */}
        <Sheet
          open={mobileMenuOpen}
          onOpenChange={(open) => {
            setMobileMenuOpen(open);
            if (!open) {
              if (openingDialogFromMobileRef.current) {
                openingDialogFromMobileRef.current = false;
              } else {
                requestAnimationFrame(() => mobileTriggerRef.current?.focus());
              }
            }
          }}
        >
          <SheetContent
            side="left"
            className="property25-theme property25-owner-shell w-[296px] max-w-[86vw] p-0"
          >
            <SheetTitle className="sr-only">Property Owner Navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Navigate between your properties, buyer enquiries, payments, upcoming owner tools, and account settings.
            </SheetDescription>
            {renderSidebarContent(true)}
          </SheetContent>
        </Sheet>

        {/* Single Reusable Coming Soon Dialog for All 38 Owner Capabilities */}
        <OwnerComingSoonDialog
          feature={activeUpcomingFeature}
          open={Boolean(activeUpcomingFeature)}
          onOpenChange={(open) => {
            if (!open) setActiveUpcomingFeature(null);
          }}
          onExploreAll={() => setUpcomingSheetOpen(true)}
          restoreFocusRef={lastLockedTriggerRef}
        />

        {/* Compact Upcoming Owner Tools Discovery Sheet (Zero New Top-Level Route) */}
        <OwnerUpcomingToolsSheet
          open={upcomingSheetOpen}
          onOpenChange={setUpcomingSheetOpen}
          onSelectFeature={(feature) => setActiveUpcomingFeature(feature)}
        />
        <LazyToaster />
      </div>
    </TooltipProvider>
  );
}
