"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Command,
  Clock3,
  CreditCard,
  ExternalLink,
  Eye,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { BrokerComingSoonDialog } from "@/components/broker/broker-coming-soon-dialog";
import { BrokerFeatureIcon } from "@/components/broker/broker-feature-icon";
import {
  buildBrokerCommandItems,
  buildBrokerNavigationSections,
  formatBrokerRoleLabel,
  getBrokerInitials,
  resolveActiveBrokerNavId,
  resolveBrokerBreadcrumbs,
  type BrokerAgencySummary,
  type BrokerCommandItem,
  type BrokerNavIconName,
} from "@/components/broker/broker-navigation-config";
import {
  getFeatureDefinition,
  type BrokerFeatureDefinition,
  type BrokerFeatureId,
  type BrokerSidebarGroupId,
} from "@/lib/broker/broker-feature-registry";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";
import { RoleSwitcher } from "@/components/dashboard/role-switcher";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { useBrokerRecordSearch } from "@/components/broker/use-broker-record-search";
import { cn } from "@/lib/utils/cn";
import type { PlatformRoleType } from "@/types";

const SIDEBAR_STORAGE_KEY = "p25.broker.sidebarCollapsed";
const NAV_GROUPS_STORAGE_KEY = "p25.broker.navGroups";

export interface BrokerDashboardShellProps {
  children: React.ReactNode;
  fullName: string;
  email: string;
  emailVerified: boolean;
  roles: readonly PlatformRoleType[];
  activeRole: PlatformRoleType | null;
  canPost: boolean;
  brokerAgency?: BrokerAgencySummary | null;
  isAdmin: boolean;
  unreadNotifications: number;
  /** Optional override for tests & dev preview */
  initialPathname?: string;
  /** Optional override for tests & dev preview */
  initialCollapsed?: boolean;
  /** Optional verification indicator badge */
  verificationStatus?: string | null;
  /** True only when the gated WhatsApp shared inbox rollout flag is active */
  whatsappInboxEnabled?: boolean;
  /** Optional override for tests & dev preview to pre-expand collapsible sidebar groups */
  initialExpandedGroups?: Partial<Record<BrokerSidebarGroupId, boolean>>;
}

export function BrokerNavIcon({
  name,
  className,
}: {
  name: BrokerNavIconName;
  className?: string;
}) {
  switch (name) {
    case "overview":
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case "leads":
      return <MessageSquareText className={className} aria-hidden="true" />;
    case "follow_ups":
      return <Clock3 className={className} aria-hidden="true" />;
    case "site_visits":
      return <CalendarCheck className={className} aria-hidden="true" />;
    case "calendar":
      return <CalendarDays className={className} aria-hidden="true" />;
    case "inbox":
      return <Inbox className={className} aria-hidden="true" />;
    case "properties":
      return <Building2 className={className} aria-hidden="true" />;
    case "add_property":
      return <PlusCircle className={className} aria-hidden="true" />;
    case "pending_approvals":
      return <ClipboardList className={className} aria-hidden="true" />;
    case "property_views":
      return <Eye className={className} aria-hidden="true" />;
    case "analytics":
      return <BarChart3 className={className} aria-hidden="true" />;
    case "payments":
      return <CreditCard className={className} aria-hidden="true" />;
    case "listing_checkout":
      return <Tag className={className} aria-hidden="true" />;
    case "agency":
      return <Briefcase className={className} aria-hidden="true" />;
    case "profile":
      return <UserRound className={className} aria-hidden="true" />;
    case "verification":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "notifications":
      return <Bell className={className} aria-hidden="true" />;
    case "settings":
      return <Settings className={className} aria-hidden="true" />;
    case "support":
      return <LifeBuoy className={className} aria-hidden="true" />;
    case "upcoming_features":
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export function BrokerDashboardShell({
  children,
  fullName,
  email,
  emailVerified,
  roles,
  activeRole,
  canPost,
  brokerAgency = null,
  isAdmin,
  unreadNotifications,
  initialPathname,
  initialCollapsed,
  verificationStatus,
  whatsappInboxEnabled = false,
  initialExpandedGroups,
}: BrokerDashboardShellProps) {
  const routerPathname = usePathname();
  const router = useRouter();
  const pathname = initialPathname ?? routerPathname ?? "/dashboard/broker";

  const [collapsed, setCollapsed] = React.useState<boolean>(
    initialCollapsed ?? false
  );
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [commandQuery, setCommandQuery] = React.useState("");
  const [selectedCommandIdx, setSelectedCommandIdx] = React.useState(0);
  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = React.useState(false);
  const [liveUnreadCount, setLiveUnreadCount] = React.useState(unreadNotifications);
  const [activeComingSoonFeature, setActiveComingSoonFeature] =
    React.useState<BrokerFeatureDefinition | null>(null);
  const [groupOpenOverrides, setGroupOpenOverrides] = React.useState<
    Partial<Record<BrokerSidebarGroupId, boolean>>
  >(initialExpandedGroups ?? {});

  const mobileMenuTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const restoreFocusTargetRef = React.useRef<HTMLElement | null>(null);

  // Sync unread count across GlobalNotificationBell & NotificationCenter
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

  // Hydrate persisted desktop sidebar collapse & group preferences safely (no private user data)
  React.useEffect(() => {
    if (initialCollapsed === undefined) {
      try {
        const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
        if (stored === "1") setCollapsed(true);
        if (stored === "0") setCollapsed(false);
      } catch {
        // Ignore storage access errors in restricted environments
      }
    }
    if (!initialExpandedGroups) {
      try {
        const rawGroups = window.localStorage.getItem(NAV_GROUPS_STORAGE_KEY);
        if (rawGroups) {
          const parsed = JSON.parse(rawGroups) as Partial<
            Record<BrokerSidebarGroupId, boolean>
          >;
          if (parsed && typeof parsed === "object") {
            setGroupOpenOverrides(parsed);
          }
        }
      } catch {
        // Ignore invalid localStorage payloads
      }
    }
  }, [initialCollapsed, initialExpandedGroups]);

  const toggleGroupExpanded = React.useCallback(
    (groupId: BrokerSidebarGroupId, currentOpen: boolean) => {
      setGroupOpenOverrides((prev) => {
        const next = { ...prev, [groupId]: !currentOpen };
        try {
          window.localStorage.setItem(NAV_GROUPS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage write failures
        }
        return next;
      });
    },
    []
  );

  const openLockedFeaturePreview = React.useCallback(
    (
      featureId: BrokerFeatureId,
      options?: { fromMobileDrawer?: boolean; triggerEl?: HTMLElement | null }
    ) => {
      const definition = getFeatureDefinition(featureId);
      if (options?.fromMobileDrawer) {
        // Close mobile drawer cleanly before opening dialog so focus traps never collide
        restoreFocusTargetRef.current = mobileMenuTriggerRef.current;
        setMobileMenuOpen(false);
      } else {
        restoreFocusTargetRef.current = options?.triggerEl ?? null;
      }
      setActiveComingSoonFeature(definition);
    },
    []
  );

  const toggleSidebarCollapsed = React.useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage write failures
      }
      return next;
    });
  }, []);

  // Close mobile drawer when route changes
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Global keyboard shortcuts: Cmd/Ctrl + K (Command Palette), Cmd/Ctrl + B (Toggle Sidebar)
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isMod = event.metaKey || event.ctrlKey;
      if (!isMod) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      } else if (key === "b" && !event.shiftKey) {
        const target = event.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable);
        if (!isTyping) {
          event.preventDefault();
          toggleSidebarCollapsed();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleSidebarCollapsed]);

  const sections = React.useMemo(
    () =>
      buildBrokerNavigationSections({
        unreadNotifications: liveUnreadCount,
        brokerAgency,
        canPost,
        whatsappInboxEnabled,
      }),
    [liveUnreadCount, brokerAgency, canPost, whatsappInboxEnabled]
  );

  const activeNavId = React.useMemo(
    () => resolveActiveBrokerNavId(pathname, sections),
    [pathname, sections]
  );

  const breadcrumbs = React.useMemo(
    () => resolveBrokerBreadcrumbs(pathname),
    [pathname]
  );

  const allCommandItems = React.useMemo(
    () => buildBrokerCommandItems({ sections, canPost }),
    [sections, canPost]
  );

  const recordSearch = useBrokerRecordSearch(commandQuery, commandOpen);

  const filteredCommandItems = React.useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return allCommandItems;
    const pages = allCommandItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(q))
    );
    return [...pages, ...recordSearch.items];
  }, [allCommandItems, commandQuery, recordSearch.items]);

  React.useEffect(() => {
    setSelectedCommandIdx(0);
  }, [commandQuery, commandOpen]);

  const groupedCommands = React.useMemo(() => {
    const map = new Map<BrokerCommandItem["group"], BrokerCommandItem[]>();
    for (const item of filteredCommandItems) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [filteredCommandItems]);

  const handleSelectCommand = React.useCallback(
    (item: BrokerCommandItem) => {
      setCommandOpen(false);
      setCommandQuery("");
      if (item.lockedFeatureId) {
        openLockedFeaturePreview(item.lockedFeatureId);
        return;
      }
      if (item.href) {
        router.push(item.href);
      }
    },
    [router, openLockedFeaturePreview]
  );

  const handleCommandKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredCommandItems.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedCommandIdx((prev) => (prev + 1) % filteredCommandItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedCommandIdx((prev) =>
        prev <= 0 ? filteredCommandItems.length - 1 : prev - 1
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredCommandItems[selectedCommandIdx];
      if (target) handleSelectCommand(target);
    }
  };

  const roleLabel = formatBrokerRoleLabel(activeRole, brokerAgency);
  const initials = getBrokerInitials(fullName);
  const currentBreadcrumbTitle =
    breadcrumbs[breadcrumbs.length - 1]?.label ?? "Overview";

  const showRoleSwitcher =
    isAdmin ||
    !roles.some((role) => ["OWNER", "BROKER", "AGENCY_ADMIN"].includes(role));

  const renderSidebarNavigation = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col">
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border",
            isCompact
              ? "justify-center px-2"
              : isMobileDrawer
                ? "justify-between pl-4 pr-12"
                : "justify-between px-4"
          )}
        >
          {isCompact ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/dashboard/broker"
                  aria-label="Property25 Broker Overview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary font-display text-xs font-extrabold tracking-tight text-primary-foreground shadow-subtle transition-colors hover:bg-primary-hover"
                >
                  P25
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">Property25 Broker Workspace</TooltipContent>
            </Tooltip>
          ) : (
            <div className="flex min-w-0 items-center gap-2.5">
              <Link href="/dashboard/broker" className="min-w-0">
                <BrandLogo variant="header" />
              </Link>
              <span className="hidden rounded-md border border-border bg-warm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-blue-700 sm:inline-flex">
                Broker
              </span>
            </div>
          )}
        </div>

        {/* Workspace Identity Block */}
        <div className={cn("shrink-0 border-b border-border/80", isCompact ? "p-2.5" : "p-3")}>
          {isCompact ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/dashboard/broker/profile"
                  aria-label={`${brokerAgency ? brokerAgency.name : fullName} (${roleLabel})`}
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle font-display text-xs font-bold text-primary transition-colors hover:border-primary/40"
                >
                  {initials}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs">
                <p className="font-semibold text-foreground">
                  {brokerAgency ? brokerAgency.name : fullName}
                </p>
                <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
              </TooltipContent>
            </Tooltip>
          ) : (
            <Link
              href="/dashboard/broker/profile"
              className="group flex items-center gap-2.5 rounded-xl border border-border/80 bg-warm/60 p-2.5 transition-colors hover:border-primary/30 hover:bg-warm"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary-subtle font-display text-xs font-bold text-primary"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold leading-tight text-foreground">
                  {brokerAgency ? brokerAgency.name : fullName}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="truncate">{roleLabel}</span>
                  <span aria-hidden="true" className="text-border-strong">
                    ·
                  </span>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 font-medium",
                      verificationStatus === "VERIFIED" || (!verificationStatus && emailVerified)
                        ? "text-success"
                        : "text-warning"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        verificationStatus === "VERIFIED" || (!verificationStatus && emailVerified)
                          ? "bg-success"
                          : "bg-warning"
                      )}
                    />
                    {verificationStatus === "VERIFIED"
                      ? "Verified"
                      : verificationStatus && verificationStatus !== "VERIFIED"
                        ? "Pending"
                        : emailVerified
                          ? "Active"
                          : "Verify"}
                  </span>
                </div>
              </div>
            </Link>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav
          aria-label="Broker dashboard navigation"
          className={cn(
            "flex-1 overflow-y-auto overscroll-contain py-3",
            isCompact ? "space-y-2.5 px-2" : "space-y-3 px-3"
          )}
        >
          {sections.map((section, sectionIdx) => {
            const hasActiveChild = section.items.some(
              (item) => item.id === activeNavId
            );
            const isGroupOpen =
              isCompact ||
              hasActiveChild ||
              (groupOpenOverrides[section.id] ?? section.defaultOpen ?? true);
            const panelId = `broker-nav-group-${isMobileDrawer ? "mobile" : "desktop"}-${section.id}`;
            const lockedCount = section.items.filter((i) =>
              Boolean(i.lockedFeatureId)
            ).length;

            return (
              <div key={section.id} className="space-y-1">
                {isCompact ? (
                  sectionIdx > 0 ? (
                    <div
                      aria-hidden="true"
                      className="mx-auto my-2 h-px w-7 bg-border/80"
                    />
                  ) : null
                ) : section.collapsible ? (
                  <button
                    type="button"
                    aria-expanded={isGroupOpen}
                    aria-controls={panelId}
                    onClick={() => toggleGroupExpanded(section.id, isGroupOpen)}
                    className="group flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:bg-warm/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <span className="truncate">{section.label}</span>
                      {section.hasOnlyLockedItems && !isGroupOpen ? (
                        <span
                          aria-hidden="true"
                          className="inline-flex items-center gap-0.5 rounded bg-warm px-1 py-0.5 font-mono text-[9px] font-semibold tracking-normal text-slate-blue-700"
                        >
                          <Lock className="h-2.5 w-2.5" />
                          {lockedCount}
                        </span>
                      ) : null}
                    </span>
                    {isGroupOpen ? (
                      <ChevronDown
                        className="h-3 w-3 shrink-0 text-muted-foreground/75 transition-transform group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        className="h-3 w-3 shrink-0 text-muted-foreground/75 transition-transform group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ) : (
                  <p className="px-2.5 pb-1 pt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    {section.label}
                  </p>
                )}

                {isGroupOpen ? (
                  <ul id={panelId} className="space-y-0.5">
                    {section.items.map((item) => {
                      /* ---- LOCKED COMING SOON NAVIGATION ITEM ---- */
                      if (item.lockedFeatureId) {
                        const lockedId = item.lockedFeatureId;
                        const lockedButton = (
                          <button
                            type="button"
                            data-locked-feature-id={lockedId}
                            aria-label={`${item.label} — Coming soon. Open preview dialog.`}
                            onClick={(event) =>
                              openLockedFeaturePreview(lockedId, {
                                fromMobileDrawer: isMobileDrawer,
                                triggerEl: event.currentTarget,
                              })
                            }
                            className={cn(
                              "group relative flex w-full items-center rounded-lg text-[13px] font-medium text-foreground/70 transition-colors duration-150 hover:bg-surface-muted/85 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                              isCompact
                                ? "mx-auto h-10 w-10 justify-center"
                                : isMobileDrawer
                                  ? "min-h-[44px] justify-between gap-2.5 px-3"
                                  : "h-10 justify-between gap-2.5 px-2.5"
                            )}
                          >
                            <span
                              className={cn(
                                "flex min-w-0 items-center",
                                isCompact ? "justify-center" : "gap-2.5"
                              )}
                            >
                              {item.featureIcon ? (
                                <BrokerFeatureIcon
                                  name={item.featureIcon}
                                  className="h-[18px] w-[18px] shrink-0 text-slate-blue-700/70 transition-colors duration-150 group-hover:text-slate-blue-700"
                                />
                              ) : null}
                              {!isCompact ? (
                                <span className="truncate">{item.label}</span>
                              ) : null}
                            </span>

                            {!isCompact ? (
                              <Lock
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0 text-muted-foreground/75 transition-colors duration-150 group-hover:text-primary/80"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="absolute bottom-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-border bg-warm text-slate-blue-700"
                              >
                                <Lock className="h-2 w-2" />
                              </span>
                            )}
                          </button>
                        );

                        return (
                          <li key={item.id}>
                            {!isMobileDrawer ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {lockedButton}
                                </TooltipTrigger>
                                <TooltipContent
                                  side="right"
                                  className="flex items-center gap-2"
                                >
                                  <span>{isCompact ? item.label : "Coming soon"}</span>
                                  {isCompact ? (
                                    <span className="rounded border border-primary/20 bg-primary-subtle px-1.5 py-0.5 text-[10px] font-bold text-primary">
                                      Coming Soon
                                    </span>
                                  ) : null}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              lockedButton
                            )}
                          </li>
                        );
                      }

                      /* ---- OPERATIONAL WORKING NAVIGATION LINK ---- */
                      const isActive = item.id === activeNavId;
                      const linkContent = (
                        <Link
                          href={item.href ?? "/dashboard/broker"}
                          prefetch={false}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => {
                            if (isMobileDrawer) setMobileMenuOpen(false);
                          }}
                          className={cn(
                            "group relative flex items-center rounded-lg text-[13.5px] font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                            isCompact
                              ? "mx-auto h-10 w-10 justify-center"
                              : isMobileDrawer
                                ? "min-h-[44px] justify-between gap-2.5 px-3"
                                : "h-10 justify-between gap-2.5 px-2.5",
                            isActive
                              ? "bg-primary-subtle font-semibold text-primary"
                              : "text-foreground/85 hover:bg-surface-muted hover:text-foreground"
                          )}
                        >
                          {isActive && !isCompact ? (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-1.5 left-0 top-1.5 w-[3px] rounded-r-full bg-primary"
                            />
                          ) : null}

                          <span
                            className={cn(
                              "flex min-w-0 items-center",
                              isCompact ? "justify-center" : "gap-2.5"
                            )}
                          >
                            {item.icon ? (
                              <BrokerNavIcon
                                name={item.icon}
                                className={cn(
                                  "h-[18px] w-[18px] shrink-0 transition-colors",
                                  isActive
                                    ? "text-primary"
                                    : "text-slate-blue-700 group-hover:text-foreground"
                                )}
                              />
                            ) : null}
                            {!isCompact ? (
                              <span className="truncate">{item.label}</span>
                            ) : null}
                          </span>

                          {!isCompact &&
                          item.badgeCount !== undefined &&
                          item.badgeCount > 0 ? (
                            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold tabular-nums text-primary-foreground">
                              {item.badgeCount > 99 ? "99+" : item.badgeCount}
                            </span>
                          ) : !isCompact && item.badgeText ? (
                            <span className="inline-flex shrink-0 items-center rounded-md border border-primary/20 bg-primary-subtle px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-primary">
                              {item.badgeText}
                            </span>
                          ) : null}

                          {isCompact &&
                          item.badgeCount !== undefined &&
                          item.badgeCount > 0 ? (
                            <span
                              aria-label={`${item.badgeCount} unread notifications`}
                              className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-surface"
                            />
                          ) : null}
                        </Link>
                      );

                      return (
                        <li key={item.id}>
                          {isCompact ? (
                            <Tooltip>
                              <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                              <TooltipContent
                                side="right"
                                className="flex items-center gap-2"
                              >
                                <span>{item.label}</span>
                                {item.badgeText ? (
                                  <span className="rounded bg-primary-subtle px-1.5 py-0.5 text-[10px] font-bold text-primary">
                                    {item.badgeText}
                                  </span>
                                ) : null}
                                {item.badgeCount && item.badgeCount > 0 ? (
                                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                                    {item.badgeCount}
                                  </span>
                                ) : null}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            linkContent
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div
          className={cn(
            "shrink-0 border-t border-border bg-surface",
            isCompact ? "space-y-1.5 p-2" : "space-y-1.5 p-3"
          )}
        >
          {isAdmin ? (
            isCompact ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/admin"
                    aria-label="Admin Console"
                    className="mx-auto flex h-9 w-10 items-center justify-center rounded-lg bg-primary-subtle text-primary transition-colors hover:bg-primary/15"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Admin Console</TooltipContent>
              </Tooltip>
            ) : (
              <Link
                href="/admin"
                onClick={() => isMobileDrawer && setMobileMenuOpen(false)}
                className="flex h-9 items-center gap-2.5 rounded-lg bg-primary-subtle px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
            )
          ) : null}

          {isCompact ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/"
                  aria-label="View Public Marketplace"
                  className="mx-auto flex h-9 w-10 items-center justify-center rounded-lg text-slate-blue-700 transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">Public Marketplace</TooltipContent>
            </Tooltip>
          ) : (
            <Link
              href="/"
              onClick={() => isMobileDrawer && setMobileMenuOpen(false)}
              className="flex h-9 items-center justify-between gap-2 rounded-lg px-2.5 text-xs font-medium text-slate-blue-700 transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <span className="inline-flex items-center gap-2">
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Public Marketplace</span>
              </span>
            </Link>
          )}

          {!isMobileDrawer ? (
            isCompact ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={toggleSidebarCollapsed}
                    aria-label="Expand sidebar"
                    aria-expanded={false}
                    className="mx-auto flex h-9 w-10 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:bg-surface-muted hover:text-foreground"
                  >
                    <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Expand sidebar (⌘B)</TooltipContent>
              </Tooltip>
            ) : (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-expanded={true}
                className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-slate-blue-700 transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <span className="inline-flex items-center gap-2">
                  <PanelLeftClose className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Collapse sidebar</span>
                </span>
                <kbd className="rounded border border-border bg-warm px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  ⌘B
                </kbd>
              </button>
            )
          ) : (
            <div className="pt-2">
              {showRoleSwitcher ? (
                <div className="mb-2">
                  <RoleSwitcher roles={roles} activeRole={activeRole} />
                </div>
              ) : null}
              <SignOutButton />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <TooltipProvider delayDuration={120}>
      <div
        data-broker-shell="true"
        data-sidebar-collapsed={collapsed ? "true" : "false"}
        className="property25-theme property25-broker-shell min-h-screen bg-background text-foreground"
      >
        <a
          href="#broker-main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to workspace content
        </a>

        <div className="flex min-h-screen w-full">
          {/* Desktop Collapsible Sidebar */}
          <aside
            aria-label="Broker workspace sidebar"
            className={cn(
              "sticky top-0 hidden h-screen shrink-0 border-r border-border bg-surface transition-[width] duration-base ease-architectural lg:flex lg:flex-col",
              collapsed ? "w-[72px]" : "w-[252px]"
            )}
          >
            {renderSidebarNavigation(false)}
          </aside>

          {/* Main Application Column */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Global Dashboard Header (64px) */}
            <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur-sm sm:gap-3 sm:px-5 lg:px-7">
              {/* Left: Mobile Drawer Trigger + Collapse Toggle + Breadcrumbs */}
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                <button
                  ref={mobileMenuTriggerRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open broker navigation menu"
                  aria-expanded={mobileMenuOpen}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-expanded={!collapsed}
                  className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:bg-surface-muted hover:text-foreground lg:inline-flex"
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                {/* Mobile compact title */}
                <div className="min-w-0 sm:hidden">
                  <p className="truncate font-display text-sm font-bold text-foreground">
                    {currentBreadcrumbTitle}
                  </p>
                </div>

                {/* Tablet & Desktop Breadcrumb Trail */}
                <nav
                  aria-label="Breadcrumb"
                  className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex"
                >
                  {breadcrumbs.map((crumb, idx) => {
                    const isLast = idx === breadcrumbs.length - 1;
                    return (
                      <React.Fragment key={`${crumb.label}-${idx}`}>
                        {idx > 0 ? (
                          <ChevronRight
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        ) : null}
                        {crumb.href && !isLast ? (
                          <Link
                            href={crumb.href}
                            className="truncate font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {crumb.label === "Broker Workspace" ? (
                              <>
                                <span>Broker</span>
                                <span className="hidden xl:inline"> Workspace</span>
                              </>
                            ) : (
                              crumb.label
                            )}
                          </Link>
                        ) : (
                          <span
                            aria-current={isLast ? "page" : undefined}
                            className={cn(
                              "truncate",
                              isLast
                                ? "font-display font-bold text-foreground"
                                : "font-medium text-muted-foreground"
                            )}
                          >
                            {crumb.label === "Broker Workspace" ? (
                              <>
                                <span>Broker</span>
                                <span className="hidden xl:inline"> Workspace</span>
                              </>
                            ) : (
                              crumb.label
                            )}
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </nav>
              </div>

              {/* Right: Command Search + Quick Create + Notifications + Broker Account Menu */}
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {/* Command Palette Trigger */}
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Search workspace… ⌘K"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-warm/50 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:bg-surface hover:text-foreground md:w-44 md:justify-between xl:w-56"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <span className="hidden truncate md:inline">Search workspace…</span>
                  </span>
                  <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground lg:inline-flex">
                    ⌘K
                  </kbd>
                </button>

                {/* Quick Create Action */}
                {canPost ? (
                  <Popover open={quickCreateOpen} onOpenChange={setQuickCreateOpen}>
                    <div className="inline-flex items-center">
                      <Button
                        asChild
                        size="compact"
                        className="hidden h-9 rounded-r-none px-3 text-xs font-semibold sm:inline-flex"
                      >
                        <Link href="/dashboard/broker/properties/new">
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Property</span>
                        </Link>
                      </Button>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label="Quick create menu"
                          className={cn(
                            "inline-flex h-9 items-center justify-center bg-primary text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                            "w-9 rounded-lg sm:w-8 sm:rounded-l-none sm:border-l sm:border-white/20"
                          )}
                        >
                          <Plus className="h-4 w-4 sm:hidden" aria-hidden="true" />
                          <ChevronDown className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
                        </button>
                      </PopoverTrigger>
                    </div>
                    <PopoverContent align="end" className="w-64 p-1.5">
                      <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        Quick Actions
                      </p>
                      <div className="space-y-0.5">
                        <Link
                          href="/dashboard/broker/properties/new"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors hover:bg-warm"
                        >
                          <PlusCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-foreground">Add New Property</p>
                            <p className="text-[11px] text-muted-foreground">
                              Create a residential, commercial, or land draft
                            </p>
                          </div>
                        </Link>
                        <Link
                          href="/dashboard/broker/listing-checkout"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors hover:bg-warm"
                        >
                          <Tag className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-foreground">
                              {BROKER_OFFER.newPrice} Listing Checkout
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Pay for {BROKER_OFFER.minListings} or more new listings
                            </p>
                          </div>
                        </Link>
                        <Link
                          href="/dashboard/broker/leads"
                          onClick={() => setQuickCreateOpen(false)}
                          className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors hover:bg-warm"
                        >
                          <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-foreground">Open Leads CRM</p>
                            <p className="text-[11px] text-muted-foreground">
                              Respond to active buyer & tenant enquiries
                            </p>
                          </div>
                        </Link>
                      </div>
                    </PopoverContent>
                  </Popover>
                ) : null}

                {/* Global Notification Bell (Synced with /api/notifications/bell) */}
                <GlobalNotificationBell
                  initialUnreadCount={liveUnreadCount}
                  notificationsHref="/dashboard/broker/notifications"
                  preferencesHref="/dashboard/broker/settings"
                />

                {/* Broker Account Menu */}
                <Popover open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2 text-left text-xs transition-colors hover:border-border-strong hover:bg-surface-muted"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-subtle font-display text-[11px] font-bold text-primary"
                      >
                        {initials}
                      </span>
                      <span className="sr-only">Broker account menu for {fullName}</span>
                      <span
                        aria-hidden="true"
                        className="hidden max-w-[116px] truncate font-semibold text-foreground xl:inline"
                      >
                        {fullName}
                      </span>
                      <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:inline" aria-hidden="true" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-0">
                    <div className="border-b border-border bg-warm/60 px-4 py-3">
                      <p className="truncate font-display text-sm font-bold text-foreground">
                        {fullName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{email}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="bg-surface text-[10px]">
                          {brokerAgency ? brokerAgency.name : roleLabel}
                        </Badge>
                        <Badge
                          variant={emailVerified ? "success" : "warning"}
                          className="text-[10px]"
                        >
                          {emailVerified ? "Email Verified" : "Email Pending"}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-0.5 p-1.5 text-xs">
                      <Link
                        href="/dashboard/broker/profile"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-foreground transition-colors hover:bg-warm"
                      >
                        <UserRound className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Broker Profile</span>
                      </Link>
                      <Link
                        href="/dashboard/broker/verification"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-foreground transition-colors hover:bg-warm"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Verification Status</span>
                      </Link>
                      <Link
                        href="/dashboard/broker/settings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-foreground transition-colors hover:bg-warm"
                      >
                        <Settings className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Workspace Settings</span>
                      </Link>
                      <Link
                        href="/dashboard/broker/support"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-foreground transition-colors hover:bg-warm"
                      >
                        <LifeBuoy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Help &amp; Support</span>
                      </Link>
                      <Link
                        href="/"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium text-slate-blue-700 transition-colors hover:bg-warm hover:text-foreground"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Public Marketplace</span>
                      </Link>
                    </div>

                    {showRoleSwitcher ? (
                      <div className="border-t border-border px-2 py-2">
                        <RoleSwitcher roles={roles} activeRole={activeRole} />
                      </div>
                    ) : null}

                    <div className="border-t border-border p-2.5">
                      <SignOutButton />
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </header>

            {/* Primary Workspace Content Canvas */}
            <main
              id="broker-main-content"
              className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7"
            >
              {children}
            </main>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent
            side="left"
            closeLabel="Close navigation menu"
            className="property25-theme property25-broker-shell w-[300px] max-w-[86vw] p-0"
          >
            <SheetTitle className="sr-only">Broker navigation menu</SheetTitle>
            <SheetDescription className="sr-only">
              Navigate between Property25 broker dashboard sections.
            </SheetDescription>
            {renderSidebarNavigation(true)}
          </SheetContent>
        </Sheet>

        {/* Keyboard-First Navigation Command Palette (Cmd/Ctrl + K) */}
        <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
          <DialogContent
            showCloseButton={true}
            closeLabel="Close workspace search"
            className="property25-theme property25-broker-shell max-w-xl gap-0 overflow-hidden p-0"
          >
            <DialogTitle className="sr-only">Broker workspace command navigation</DialogTitle>
            <DialogDescription className="sr-only">
              Search and jump to authorized Property25 broker pages and quick actions.
            </DialogDescription>

            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3 pr-12">
              <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <input
                type="text"
                role="searchbox"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={handleCommandKeyDown}
                placeholder="Jump to broker pages or quick actions…"
                aria-label="Filter broker workspace pages and actions"
                autoFocus
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2">
              {filteredCommandItems.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p role="status" className="text-sm font-semibold text-foreground">
                    {recordSearch.state === "loading"
                      ? "Searching your listings and leads…"
                      : recordSearch.state === "failed"
                        ? "Your listings and leads could not be searched"
                        : "Nothing found"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {recordSearch.state === "failed"
                      ? "Check your connection and type again."
                      : "Try a customer name, a property title, a reference code or a page name."}
                  </p>
                </div>
              ) : (
                groupedCommands.map(([groupName, groupItems]) => (
                  <div key={groupName} className="mb-2 last:mb-0">
                    <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      {groupName}
                    </p>
                    <ul role="listbox" aria-label={groupName} className="space-y-0.5">
                      {groupItems.map((item) => {
                        const flatIdx = filteredCommandItems.findIndex(
                          (entry) => entry.id === item.id
                        );
                        const isHighlighted = flatIdx === selectedCommandIdx;

                        return (
                          <li key={item.id} role="option" aria-selected={isHighlighted}>
                            <button
                              type="button"
                              onMouseEnter={() => setSelectedCommandIdx(flatIdx)}
                              onClick={() => handleSelectCommand(item)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                                isHighlighted
                                  ? "bg-primary-subtle text-primary"
                                  : "text-foreground hover:bg-warm"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                {item.featureIcon ? (
                                  <BrokerFeatureIcon
                                    name={item.featureIcon}
                                    className={cn(
                                      "h-4 w-4 shrink-0",
                                      isHighlighted ? "text-primary" : "text-slate-blue-700"
                                    )}
                                  />
                                ) : item.icon ? (
                                  <BrokerNavIcon
                                    name={item.icon}
                                    className={cn(
                                      "h-4 w-4 shrink-0",
                                      isHighlighted ? "text-primary" : "text-slate-blue-700"
                                    )}
                                  />
                                ) : null}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold">
                                    {item.label}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {item.description}
                                  </p>
                                </div>
                              </div>
                              {item.badge ? (
                                <span
                                  className={cn(
                                    "inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold",
                                    item.lockedFeatureId
                                      ? "border-border bg-warm text-slate-blue-700"
                                      : "border-primary/20 bg-surface text-primary"
                                  )}
                                >
                                  {item.lockedFeatureId ? (
                                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                  ) : null}
                                  <span>{item.badge}</span>
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-warm/60 px-4 py-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Command className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                <span>
                  {recordSearch.state === "loading"
                    ? "Searching your listings and leads…"
                    : "Type 2 letters to search your own listings and leads"}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </span>
            </div>
          </DialogContent>
        </Dialog>

        {/* Centralized Reusable Coming Soon Dialog (Zero Duplicate Modals) */}
        <BrokerComingSoonDialog
          feature={activeComingSoonFeature}
          open={Boolean(activeComingSoonFeature)}
          onOpenChange={(open) => {
            if (!open) setActiveComingSoonFeature(null);
          }}
          hideExploreDirectoryLink={
            pathname.replace(/\/+$/, "") === "/dashboard/broker/upcoming-features"
          }
          restoreFocusRef={restoreFocusTargetRef}
        />
      </div>
    </TooltipProvider>
  );
}
