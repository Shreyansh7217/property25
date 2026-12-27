"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  Compass,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Home,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { AdminComingSoonDialog } from "@/components/admin/admin-coming-soon-dialog";
import { AdminCommandCenter } from "@/components/admin/admin-command-center";
import {
  useAdminPermissionContext,
  useAdminProfile,
  useInitialActiveFeatureKeys,
} from "@/components/admin/admin-feature-context";
import {
  AdminFrameContext,
  type AdminFrameContextValue,
  type AdminPageMeta,
} from "@/components/admin/admin-frame-context";
import {
  findActiveAdminHref,
  findAdminNavEntry,
  getVisibleAdminNavGroups,
} from "@/components/admin/admin-navigation-config";
import { AdminFeatureRegistrySheet } from "@/components/admin/admin-feature-registry-sheet";
import { AdminPanelIcon } from "@/components/admin/admin-panel-icon";
import { AdminQuickActionsMenu } from "@/components/admin/admin-quick-actions-menu";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  getSuperAdminCategoriesByTier,
  getSuperAdminRegistryCounts,
  getSuperAdminSidebarCategoryPanels,
  resolveAdminPanelEffectiveStatus,
  SUPER_ADMIN_COMPLETE_REGISTRY,
  type AdminCategoryId,
  type AdminCategoryMeta,
  type AdminPanelDefinition,
} from "@/lib/admin/super-admin-feature-registry";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { cn } from "@/lib/utils/cn";
import {
  LOCKED_FEATURE_MODAL_COPY,
  LOCKED_SIDEBAR_FEATURE_DEFINITIONS,
  resolveFeatureKeyForAdminPath,
  type FeatureIconName,
  type FeatureRegistryDefinition,
} from "@/modules/features/registry";

const SIDEBAR_COLLAPSE_STORAGE_KEY = "lsf_admin_sidebar_collapsed";

const FEATURE_ICON_COMPONENTS: Record<
  FeatureIconName,
  React.ComponentType<{ className?: string }>
> = {
  LayoutDashboard,
  Building2,
  Sparkles,
  MessageSquare,
  FolderTree,
  MapPin,
  Image: ImageIcon,
  FileText,
  LayoutTemplate,
  ShieldCheck,
  Search,
  Settings,
  Lock,
  UserRound,
  Home,
  Briefcase,
  CreditCard,
  Megaphone,
  BarChart3,
  Bot,
  PhoneCall,
  MessageCircle,
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0];
  if (!first) return "SA";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1] ?? "";
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export interface AdminFrameProps {
  /** Page name for the breadcrumb when the page draws its own frame. */
  title?: string;
  eyebrow?: string;
  children: React.ReactNode;
}

/**
 * The admin sidebar, top bar and shared dialogs. Drawn once by the admin layout, so moving
 * between pages keeps the sidebar scroll position, open groups and drawer state.
 */
export function AdminFrame({ title, eyebrow, children }: AdminFrameProps) {
  const pathname = usePathname();
  const router = useRouter();
  const initialActiveKeys = useInitialActiveFeatureKeys();
  const adminProfile = useAdminProfile();
  const permissionContext = useAdminPermissionContext();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});
  /**
   * Command Center 23-category groups start collapsed by default so the sidebar
   * remains clean, compact, and scannable while keeping all 173 capabilities
   * immediately discoverable on demand.
   */
  const [expandedCategories, setExpandedCategories] = React.useState<
    Partial<Record<AdminCategoryId, boolean>>
  >({});
  const [openRailPopoverId, setOpenRailPopoverId] =
    React.useState<AdminCategoryId | null>(null);
  const [selectedComingSoonPanel, setSelectedComingSoonPanel] =
    React.useState<AdminPanelDefinition | null>(null);
  const [comingSoonOpen, setComingSoonOpen] = React.useState(false);
  const [registrySheetOpen, setRegistrySheetOpen] = React.useState(false);
  const lastLockedTriggerRef = React.useRef<HTMLElement | null>(null);

  const [lockedGroupCollapsed, setLockedGroupCollapsed] = React.useState(false);
  const [plannedOpen, setPlannedOpen] = React.useState(false);
  /** Page being opened: its entry lights up on the click, not after the server replies. */
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  const [registeredMeta, setRegisteredMeta] = React.useState<
    (AdminPageMeta & { pathname: string }) | null
  >(null);
  const [selectedLockedFeature, setSelectedLockedFeature] =
    React.useState<FeatureRegistryDefinition | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const profileMenuRef = React.useRef<HTMLDivElement | null>(null);

  const [activeFeatureKeys, setActiveFeatureKeys] = React.useState<Set<string>>(
    () => new Set(initialActiveKeys)
  );
  const launchMode = isPublicLaunchMode();

  // Hydrate persisted desktop sidebar collapse preference safely
  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const toggleDesktopSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Escape & outside-click handling for profile menu and release-lock dialog
  React.useEffect(() => {
    if (!profileMenuOpen && !selectedLockedFeature) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setSelectedLockedFeature(null);
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [profileMenuOpen, selectedLockedFeature]);

  const syncFeatureStates = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings/features", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        features?: Array<{ featureKey: string; currentState: string }>;
      };
      if (Array.isArray(data.features)) {
        const activeKeys = new Set(
          data.features
            .filter((f) => f.currentState === "ACTIVE")
            .map((f) => f.featureKey)
        );
        setActiveFeatureKeys(activeKeys);
      }
    } catch {
      // Ignore fetch errors in offline/unit-test environments
    }
  }, []);

  React.useEffect(() => {
    setActiveFeatureKeys(new Set(initialActiveKeys));
  }, [initialActiveKeys]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = () => {
      void syncFeatureStates();
    };
    window.addEventListener("bhumisetu:features-updated", handler);
    return () => {
      window.removeEventListener("bhumisetu:features-updated", handler);
    };
  }, [syncFeatureStates]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to login even if network logout call returns early
    } finally {
      setProfileMenuOpen(false);
      setSigningOut(false);
      router.replace("/login");
      router.refresh();
    }
  };

  const openComingSoonPanel = React.useCallback(
    (panel: AdminPanelDefinition, triggerElement?: HTMLElement | null) => {
      if (triggerElement) {
        lastLockedTriggerRef.current = triggerElement;
      }
      setOpenRailPopoverId(null);
      setMobileOpen(false);
      setRegistrySheetOpen(false);
      setSelectedComingSoonPanel(panel);
      setComingSoonOpen(true);
    },
    []
  );

  const openRegistrySheet = React.useCallback(() => {
    setOpenRailPopoverId(null);
    setMobileOpen(false);
    setComingSoonOpen(false);
    setRegistrySheetOpen(true);
  }, []);

  const visibleNavGroups = React.useMemo(
    () => getVisibleAdminNavGroups(permissionContext),
    [permissionContext]
  );

  const navHrefs = React.useMemo(
    () => new Set(visibleNavGroups.flatMap((group) => group.items.map((item) => item.href))),
    [visibleNavGroups]
  );

  const registryCounts = React.useMemo(
    () => getSuperAdminRegistryCounts(permissionContext),
    [permissionContext]
  );

  const coreCategoriesWithPanels = React.useMemo(() => {
    return getSuperAdminCategoriesByTier("CORE_MANAGEMENT")
      .map((category) => ({
        category,
        panels: getSuperAdminSidebarCategoryPanels(category.id, permissionContext),
      }))
      .filter((entry) => entry.panels.length > 0);
  }, [permissionContext]);

  const marketplaceCategoriesWithPanels = React.useMemo(
    () =>
      coreCategoriesWithPanels.filter(({ category }) =>
        category.number >= 2 && category.number <= 6
      ),
    [coreCategoriesWithPanels]
  );

  const businessCategoriesWithPanels = React.useMemo(
    () =>
      coreCategoriesWithPanels.filter(({ category }) =>
        category.number >= 7 && category.number <= 10
      ),
    [coreCategoriesWithPanels]
  );

  const futureCategoriesWithPanels = React.useMemo(() => {
    return getSuperAdminCategoriesByTier("FUTURE_EXPANSION")
      .map((category) => ({
        category,
        panels: getSuperAdminSidebarCategoryPanels(category.id, permissionContext),
      }))
      .filter((entry) => entry.panels.length > 0);
  }, [permissionContext]);

  const adminCategoriesWithPanels = React.useMemo(() => {
    return getSuperAdminCategoriesByTier("ADMINISTRATION")
      .map((category) => ({
        category,
        panels: getSuperAdminSidebarCategoryPanels(category.id, permissionContext),
      }))
      .filter((entry) => entry.panels.length > 0);
  }, [permissionContext]);

  const lockedSidebarItems = React.useMemo(
    () =>
      LOCKED_SIDEBAR_FEATURE_DEFINITIONS.filter(
        (item) => !activeFeatureKeys.has(item.featureKey)
      ),
    [activeFeatureKeys]
  );

  const unlockedSidebarItems = React.useMemo(
    () =>
      LOCKED_SIDEBAR_FEATURE_DEFINITIONS.filter((item) =>
        activeFeatureKeys.has(item.featureKey) && !navHrefs.has(item.adminHref)
      ),
    [activeFeatureKeys, navHrefs]
  );

  const isRouteLocked = (href: string): boolean => {
    if (!launchMode) return false;
    const featureKey = resolveFeatureKeyForAdminPath(href);
    return Boolean(featureKey && !activeFeatureKeys.has(featureKey));
  };

  const notificationsUnlocked = activeFeatureKeys.has(
    "admin_contact_and_essential_settings"
  );

  const allNavHrefs = React.useMemo(() => {
    const registryRoutes = SUPER_ADMIN_COMPLETE_REGISTRY.filter(
      (panel) =>
        panel.existingRoute &&
        resolveAdminPanelEffectiveStatus(panel, permissionContext) === "AVAILABLE"
    ).map((panel) => panel.existingRoute!);

    return Array.from(
      new Set([
        ...navHrefs,
        ...unlockedSidebarItems.map((u) => u.adminHref),
        ...registryRoutes,
      ])
    );
  }, [navHrefs, unlockedSidebarItems, permissionContext]);

  const activeHref = React.useMemo(
    () => findActiveAdminHref(pathname, allNavHrefs),
    [allNavHrefs, pathname]
  );
  const highlightedHref = pendingHref ?? activeHref;

  React.useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const handleNavClick = (event: React.MouseEvent, href: string) => {
    setMobileOpen(false);
    const opensElsewhere =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
    if (!opensElsewhere && href !== pathname) setPendingHref(href);
  };

  const currentPathRef = React.useRef(pathname);
  currentPathRef.current = pathname;
  const setPageMeta = React.useCallback((meta: AdminPageMeta) => {
    setRegisteredMeta({ ...meta, pathname: currentPathRef.current ?? "" });
  }, []);

  const frameValue = React.useMemo<AdminFrameContextValue>(
    () => ({ setPageMeta, activeFeatureKeys }),
    [setPageMeta, activeFeatureKeys]
  );

  // Until the page reports its own name, the breadcrumb uses the sidebar's.
  const navEntry = findAdminNavEntry(activeHref);
  const pageMeta =
    registeredMeta && registeredMeta.pathname === (pathname ?? "") ? registeredMeta : null;
  const pageTitle = pageMeta?.title ?? title ?? navEntry?.item.label ?? "Admin";
  const pageSection = navEntry?.group.label ?? pageMeta?.eyebrow ?? eyebrow ?? "Admin";

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCategory = (categoryId: AdminCategoryId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const renderCategoryAccordion = (
    category: AdminCategoryMeta,
    panels: readonly AdminPanelDefinition[],
    isCompact: boolean
  ) => {
    const isExpanded = Boolean(expandedCategories[category.id]);
    const liveCount = panels.filter((p) => p.status === "AVAILABLE").length;
    const lockedCount = panels.length - liveCount;
    const hasActiveRoute = panels.some(
      (p) => p.status === "AVAILABLE" && p.existingRoute === activeHref
    );

    // Collapsed Desktop Icon Rail (w-20): Popover + Tooltip with zero forced expansion
    if (isCompact) {
      return (
        <Popover
          key={category.id}
          open={openRailPopoverId === category.id}
          onOpenChange={(nextOpen) =>
            setOpenRailPopoverId(nextOpen ? category.id : null)
          }
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-testid={`admin-rail-category-${category.id}`}
                  aria-label={`${category.name} (${panels.length} modules)`}
                  className={cn(
                    "relative flex w-full items-center justify-center rounded-lg px-2 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    hasActiveRoute
                      ? "bg-burgundy-50 text-burgundy-700"
                      : "text-slate-blue-700/80 hover:bg-section hover:text-burgundy-700"
                  )}
                >
                  <AdminPanelIcon name={category.icon} className="h-4 w-4 shrink-0" />
                  {lockedCount > 0 && liveCount === 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-slate-blue-400"
                    />
                  ) : null}
                </button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs font-medium">
              {category.name}
            </TooltipContent>
          </Tooltip>

          <PopoverContent
            side="right"
            align="start"
            data-testid={`admin-rail-popover-${category.id}`}
            className="w-72 rounded-xl border border-p25-neutral-200 bg-white p-2.5 shadow-elevated"
          >
            <div className="mb-2 border-b border-border/80 px-2 pb-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                {String(category.number).padStart(2, "0")} · {category.sectionKind === "CORE" ? "Core" : "Future Expansion"}
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-p25-neutral-900">
                {category.name}
              </p>
            </div>
            <div className="max-h-72 space-y-0.5 overflow-y-auto pr-0.5">
              {panels.map((panel) => {
                const effective = resolveAdminPanelEffectiveStatus(
                  panel,
                  permissionContext
                );
                if (effective === "AVAILABLE" && panel.existingRoute) {
                  const isActive = panel.existingRoute === activeHref;
                  return (
                    <Link
                      key={panel.id}
                      href={panel.existingRoute}
                      prefetch={false}
                      onClick={() => setOpenRailPopoverId(null)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
                        isActive
                          ? "bg-burgundy-50 font-semibold text-burgundy-700"
                          : "text-p25-neutral-800 hover:bg-ivory-50 hover:text-burgundy-700"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <AdminPanelIcon
                          name={panel.icon}
                          className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                        />
                        <span className="truncate">{panel.shortName}</span>
                      </span>
                      <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
                        Live
                      </span>
                    </Link>
                  );
                }

                return (
                  <button
                    key={panel.id}
                    type="button"
                    data-testid={`admin-rail-panel-${panel.id}`}
                    onClick={(event) =>
                      openComingSoonPanel(panel, event.currentTarget)
                    }
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-slate-blue-700/85 transition-colors hover:bg-ivory-50 hover:text-burgundy-700"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <AdminPanelIcon
                        name={panel.icon}
                        className="h-3.5 w-3.5 shrink-0 text-slate-blue-500"
                      />
                      <span className="truncate">{panel.shortName}</span>
                    </span>
                    <Lock
                      className="h-3 w-3 shrink-0 text-slate-blue-500"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      );
    }

    // Expanded Desktop & Mobile Accordion
    return (
      <div
        key={category.id}
        data-testid={`admin-category-group-${category.id}`}
        className="space-y-0.5"
      >
        <button
          type="button"
          data-testid={`admin-category-toggle-${category.id}`}
          aria-expanded={isExpanded}
          aria-controls={`admin-category-list-${category.id}`}
          onClick={() => toggleCategory(category.id)}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isExpanded || hasActiveRoute
              ? "bg-ivory-50 text-p25-neutral-900"
              : "text-p25-neutral-700 hover:bg-section hover:text-p25-neutral-900"
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <AdminPanelIcon
              name={category.icon}
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                hasActiveRoute ? "text-burgundy-700" : "text-slate-blue-700"
              )}
            />
            <span className="truncate">{category.shortName}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {category.sectionKind === "ADVANCED" && liveCount === 0 ? (
              <Lock
                className="h-2.5 w-2.5 text-slate-blue-500"
                aria-hidden="true"
              />
            ) : null}
            <span className="rounded bg-p25-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700 tabular-nums">
              {panels.length}
            </span>
            <ChevronDown
              className={cn(
                "h-3 w-3 text-p25-neutral-500 transition-transform duration-150",
                !isExpanded && "-rotate-90"
              )}
              aria-hidden="true"
            />
          </span>
        </button>

        {isExpanded ? (
          <div
            id={`admin-category-list-${category.id}`}
            className="ml-2.5 space-y-0.5 border-l border-p25-neutral-200 pl-2 pt-0.5"
          >
            {panels.map((panel) => {
              const effective = resolveAdminPanelEffectiveStatus(
                panel,
                permissionContext
              );

              if (effective === "AVAILABLE" && panel.existingRoute) {
                const isActive = panel.existingRoute === activeHref;
                return (
                  <Link
                    key={panel.id}
                    href={panel.existingRoute}
                    prefetch={false}
                    data-testid={`admin-panel-item-${panel.id}`}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium transition-colors",
                      isActive
                        ? "bg-burgundy-50 font-semibold text-burgundy-700"
                        : "text-p25-neutral-800 hover:bg-section hover:text-burgundy-700"
                    )}
                  >
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1 left-0 w-[2.5px] rounded-r-full bg-burgundy-700"
                      />
                    ) : null}
                    <span className="flex min-w-0 items-center gap-2">
                      <AdminPanelIcon
                        name={panel.icon}
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          isActive ? "text-burgundy-700" : "text-slate-blue-700"
                        )}
                      />
                      <span className="truncate">{panel.shortName}</span>
                    </span>
                    {category.sectionKind === "ADVANCED" ? (
                      <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
                        Live
                      </span>
                    ) : null}
                  </Link>
                );
              }

              return (
                <button
                  key={panel.id}
                  type="button"
                  data-testid={`admin-panel-item-${panel.id}`}
                  aria-label={
                    effective === "PARTIAL"
                      ? `${panel.name} — Partially available, planned expansion coming soon`
                      : `${panel.name} — Coming Soon`
                  }
                  onClick={(event) =>
                    openComingSoonPanel(panel, event.currentTarget)
                  }
                  className="flex w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-transparent px-2 py-1.5 text-left text-[12px] font-medium text-slate-blue-700/80 transition-colors hover:border-p25-neutral-200 hover:bg-ivory-50 hover:text-burgundy-700 focus-visible:border-burgundy-700 focus-visible:outline-none"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AdminPanelIcon
                      name={panel.icon}
                      className="h-3.5 w-3.5 shrink-0 text-slate-blue-500"
                    />
                    <span className="truncate">{panel.shortName}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded border px-1 py-0.5 text-[9px] font-semibold",
                      effective === "PARTIAL"
                        ? "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
                        : "border-p25-neutral-200 bg-surface text-slate-blue-600"
                    )}
                  >
                    <Lock className="h-2.5 w-2.5" />
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  const renderNavContent = (isCompact = false) => (
    <div className="flex h-full flex-col justify-between py-4">
      <div className="space-y-4">
        {/* Sidebar Brand Header */}
        <div
          className={cn(
            "flex items-center justify-between gap-2 border-b border-border/80 px-4 pb-4",
            isCompact && "flex-col justify-center gap-2 px-2"
          )}
        >
          <BrandIdentity
            href="/admin"
            variant="admin-sidebar"
            subtitle="Admin Console"
            compact={isCompact}
            className="overflow-hidden"
          />

          <button
            type="button"
            onClick={toggleDesktopSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-section hover:text-primary lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Admin navigation" className="space-y-4 px-3">
          {/* TIER 1 — Quick Operational Workspace */}
          {visibleNavGroups.map((group) => {
            const isGroupCollapsed = !isCompact && Boolean(collapsedGroups[group.id]);
            return (
              <div
                key={group.id}
                className={cn(
                  "space-y-1",
                  isCompact && "border-t border-border/80 pt-3 first:border-t-0 first:pt-0"
                )}
              >
                {!isCompact ? (
                  <button
                    type="button"
                    aria-expanded={!isGroupCollapsed}
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-primary"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 transition-transform duration-150",
                        isGroupCollapsed && "-rotate-90"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}

                {!isGroupCollapsed ? (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.href === highlightedHref;
                      const isLocked = isRouteLocked(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          prefetch={false}
                          title={
                            isLocked
                              ? `${item.label} (locked in Feature Management)`
                              : isCompact
                                ? item.label
                                : undefined
                          }
                          aria-label={
                            isLocked
                              ? `${item.label} (locked)`
                              : isCompact
                                ? item.label
                                : undefined
                          }
                          onClick={(event) => handleNavClick(event, item.href)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                            isCompact && "justify-center px-2",
                            isActive
                              ? "bg-burgundy-50 font-semibold text-burgundy-700"
                              : "text-p25-neutral-800 hover:bg-ivory-50 hover:text-burgundy-700"
                          )}
                        >
                          {isActive && !isCompact ? (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-burgundy-700"
                            />
                          ) : null}
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-burgundy-700" : "text-slate-blue-700"
                            )}
                            aria-hidden="true"
                          />
                          {!isCompact ? <span className="truncate">{item.label}</span> : null}
                          {isLocked && !isCompact ? (
                            <Lock
                              className="ml-auto h-3 w-3 shrink-0 text-slate-blue-500"
                              aria-hidden="true"
                            />
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Planned and locked modules stay reachable without crowding the working pages. */}
          <details
            open={plannedOpen}
            onToggle={(event) => setPlannedOpen(event.currentTarget.open)}
            className="group/planned border-t border-border/80 pt-3"
          >
            <summary
              title="Planned and locked modules"
              className={cn(
                "flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-slate-blue-700 transition-colors hover:bg-ivory-50 hover:text-burgundy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden",
                isCompact && "justify-center px-2"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={cn("truncate", isCompact && "sr-only")}>
                  Planned &amp; locked modules
                </span>
              </span>
              {!isCompact ? (
                <ChevronDown
                  className="h-3.5 w-3.5 shrink-0 -rotate-90 transition-transform duration-150 group-open/planned:rotate-0"
                  aria-hidden="true"
                />
              ) : null}
            </summary>
            <div className="mt-3 space-y-4">
          {/* Dynamically Unlocked Release Modules */}
          {unlockedSidebarItems.length > 0 ? (
            <div className="space-y-1 border-t border-border/80 pt-3">
              {!isCompact ? (
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                  Unlocked Modules ({unlockedSidebarItems.length})
                </p>
              ) : null}
              <div className="space-y-0.5">
                {unlockedSidebarItems.map((item) => {
                  const Icon = FEATURE_ICON_COMPONENTS[item.iconName] ?? Building2;
                  const isActive = item.adminHref === activeHref;
                  return (
                    <Link
                      key={item.featureKey}
                      href={item.adminHref}
                      prefetch={false}
                      title={isCompact ? item.shortLabel : undefined}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                        isCompact && "justify-center px-2",
                        isActive
                          ? "bg-accent-subtle font-semibold text-accent"
                          : "text-primary/80 hover:bg-section hover:text-primary"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-accent" : "text-emerald-600"
                        )}
                        aria-hidden="true"
                      />
                      {!isCompact ? (
                        <span className="truncate">{item.shortLabel}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* SECTIONS B & C — MARKETPLACE & BUSINESS MANAGEMENT (Categories 02–10) */}
          {coreCategoriesWithPanels.length > 0 ? (
            <div
              data-testid="admin-sidebar-core-management"
              className="space-y-3 border-t border-p25-neutral-200 pt-3"
            >
              {marketplaceCategoriesWithPanels.length > 0 ? (
                <div className="space-y-1">
                  {!isCompact ? (
                    <div className="flex items-center justify-between px-2 py-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                        Marketplace
                      </span>
                      <span className="rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-semibold text-burgundy-700 tabular-nums">
                        {marketplaceCategoriesWithPanels.length}
                      </span>
                    </div>
                  ) : null}
                  <div className="space-y-0.5">
                    {marketplaceCategoriesWithPanels.map(({ category, panels }) =>
                      renderCategoryAccordion(category, panels, isCompact)
                    )}
                  </div>
                </div>
              ) : null}

              {businessCategoriesWithPanels.length > 0 ? (
                <div className="space-y-1 border-t border-p25-neutral-200/70 pt-2.5">
                  {!isCompact ? (
                    <div className="flex items-center justify-between px-2 py-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                        Business Management
                      </span>
                      <span className="rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-semibold text-burgundy-700 tabular-nums">
                        {businessCategoriesWithPanels.length}
                      </span>
                    </div>
                  ) : null}
                  <div className="space-y-0.5">
                    {businessCategoriesWithPanels.map(({ category, panels }) =>
                      renderCategoryAccordion(category, panels, isCompact)
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* TIER 3 — FUTURE EXPANSION (Categories 12–23) */}
          {futureCategoriesWithPanels.length > 0 ? (
            <div
              data-testid="admin-sidebar-future-expansion"
              className="space-y-1.5 border-t border-p25-neutral-200 pt-3"
            >
              {!isCompact ? (
                <>
                  <div className="flex items-center justify-between px-2 py-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      Future Expansion
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-slate-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700 tabular-nums">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      {futureCategoriesWithPanels.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid="open-admin-registry-sheet"
                    onClick={openRegistrySheet}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-burgundy-200/80 bg-ivory-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-burgundy-700 transition-colors hover:border-burgundy-300 hover:bg-burgundy-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        Explore Registry ({registryCounts.visibleTotal})
                      </span>
                    </span>
                    <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      data-testid="open-admin-registry-sheet-rail"
                      aria-label={`Explore Command Center Registry (${registryCounts.visibleTotal} modules)`}
                      onClick={openRegistrySheet}
                      className="flex w-full items-center justify-center rounded-lg border border-burgundy-200 bg-ivory-50 px-2 py-2 text-burgundy-700 transition-colors hover:bg-burgundy-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Compass className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="text-xs font-medium">
                    Explore Registry ({registryCounts.visibleTotal} modules)
                  </TooltipContent>
                </Tooltip>
              )}

              <div className="space-y-0.5">
                {futureCategoriesWithPanels.map(({ category, panels }) =>
                  renderCategoryAccordion(category, panels, isCompact)
                )}
              </div>
            </div>
          ) : null}

          {/* TIER 4 — ADMINISTRATION & SECURITY (Category 11) */}
          {adminCategoriesWithPanels.length > 0 ? (
            <div
              data-testid="admin-sidebar-administration-security"
              className="space-y-1.5 border-t border-p25-neutral-200 pt-3"
            >
              {!isCompact ? (
                <p className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Administration
                </p>
              ) : null}
              <div className="space-y-0.5">
                {adminCategoriesWithPanels.map(({ category, panels }) =>
                  renderCategoryAccordion(category, panels, isCompact)
                )}
              </div>
            </div>
          ) : null}

          {/* Release Feature Management (Preserved Legacy Contract) */}
          <div
            data-testid="admin-sidebar-locked-features"
            className="space-y-1.5 border-t border-border/80 pt-3"
          >
            {!isCompact ? (
              <button
                type="button"
                aria-expanded={!lockedGroupCollapsed}
                onClick={() => setLockedGroupCollapsed((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left transition-colors hover:bg-section"
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
                  Release Locks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                    {lockedSidebarItems.length}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 text-muted-foreground transition-transform duration-150",
                      lockedGroupCollapsed && "-rotate-90"
                    )}
                    aria-hidden="true"
                  />
                </span>
              </button>
            ) : null}

            {!lockedGroupCollapsed ? (
              <div className="space-y-0.5">
                {lockedSidebarItems.map((item) => {
                  const Icon = FEATURE_ICON_COMPONENTS[item.iconName] ?? Lock;
                  return (
                    <button
                      key={item.featureKey}
                      type="button"
                      data-testid={`locked-sidebar-item-${item.featureKey}`}
                      aria-label={`${item.shortLabel} (Locked module)`}
                      title={
                        isCompact
                          ? `${item.shortLabel} — Locked`
                          : `${item.shortLabel} is locked in the current release — click for details`
                      }
                      onClick={() => {
                        setMobileOpen(false);
                        setSelectedLockedFeature(item);
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-transparent px-2.5 py-1.5 text-left text-[13px] font-medium text-slate-500 transition-colors hover:border-border/80 hover:bg-section hover:text-slate-700 focus-visible:border-accent focus-visible:outline-none",
                        isCompact && "justify-center px-2 py-2"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className="h-4 w-4 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                        {!isCompact ? (
                          <span className="truncate">{item.shortLabel}</span>
                        ) : null}
                      </span>
                      {!isCompact ? (
                        <span
                          aria-hidden="true"
                          className="inline-flex shrink-0 items-center rounded border border-border bg-surface px-1.5 py-0.5 text-slate-500"
                        >
                          <Lock className="h-3 w-3" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
            </div>
          </details>
        </nav>
      </div>

      {/* Sidebar Bottom Quick Links */}
      <div
        className={cn(
          "mt-6 space-y-1 border-t border-border/80 px-3 pt-3 text-xs",
          isCompact && "px-2"
        )}
      >
        <Link
          prefetch={false}
          href="/properties"
          title="Public Property Search"
          className={cn(
            "flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-muted-foreground transition-colors hover:bg-section hover:text-primary",
            isCompact && "justify-center"
          )}
        >
          {!isCompact ? <span>Property Search</span> : null}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Link>
        <Link
          prefetch={false}
          href="/"
          title="Public Website"
          className={cn(
            "flex items-center justify-between rounded-lg px-2.5 py-2 font-medium text-muted-foreground transition-colors hover:bg-section hover:text-primary",
            isCompact && "justify-center"
          )}
        >
          {!isCompact ? <span>Public Website</span> : null}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-screen min-h-[100dvh] bg-ivory-50/45 text-p25-neutral-900 lg:flex">
        {/* Persistent Desktop Sidebar (264px expanded / 80px collapsed) */}
        <aside
          aria-label="Desktop admin sidebar"
          className={cn(
            "hidden shrink-0 border-r border-p25-neutral-200 bg-surface transition-[width] duration-200 lg:block",
            collapsed ? "w-20" : "w-[264px]"
          )}
        >
          <div className="sticky top-0 h-[100dvh] overflow-y-auto">
            {renderNavContent(collapsed)}
          </div>
        </aside>

        {/* Main Content Shell */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Enterprise Compact Single-Row Sticky Global Header (64px) */}
          <header
            data-testid="admin-global-header"
            className="sticky top-0 z-30 border-b border-p25-neutral-200 bg-surface/95 shadow-subtle backdrop-blur-md"
          >
            <div className="mx-auto flex h-16 max-w-[1640px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                {/* Mobile Sidebar Drawer Trigger */}
                <div className="lg:hidden">
                  <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Open admin navigation"
                        className="h-10 w-10 shrink-0 border-p25-neutral-200"
                      >
                        <Menu className="h-5 w-5 text-p25-neutral-800" aria-hidden="true" />
                      </Button>
                    </SheetTrigger>
                    <SheetContent
                      side="left"
                      className="overscroll-contain-safe h-[100dvh] w-72 overflow-y-auto p-0 pb-[max(1rem,env(safe-area-inset-bottom))]"
                    >
                      <SheetHeader className="sr-only">
                        <SheetTitle>Admin Navigation</SheetTitle>
                        <SheetDescription>
                          Open an admin section
                        </SheetDescription>
                      </SheetHeader>
                      {renderNavContent(false)}
                    </SheetContent>
                  </Sheet>
                </div>

                {/* Compact Enterprise Breadcrumb Trail (Overflow-safe across 320px–1920px) */}
                <nav
                  aria-label="Admin breadcrumb"
                  className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-xs font-medium text-slate-blue-700"
                >
                  <Link
                    href="/admin"
                    className="hidden shrink-0 font-bold text-burgundy-700 transition-colors hover:text-burgundy-800 sm:inline"
                  >
                    Admin
                  </Link>
                  <ChevronRight
                    className="hidden h-3.5 w-3.5 shrink-0 text-p25-neutral-400 xl:inline"
                    aria-hidden="true"
                  />
                  <span className="hidden shrink-0 text-slate-blue-700 xl:inline">
                    {pageSection}
                  </span>
                  <ChevronRight
                    className="hidden h-3.5 w-3.5 shrink-0 text-p25-neutral-400 sm:inline"
                    aria-hidden="true"
                  />
                  <span
                    aria-current="page"
                    className="truncate text-[13px] font-semibold text-p25-neutral-900 sm:text-xs"
                  >
                    {pageTitle}
                  </span>
                </nav>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <AdminCommandCenter
                  activeFeatureKeys={activeFeatureKeys}
                  actorPermissionContext={permissionContext}
                  onSelectComingSoonPanel={(panel) => openComingSoonPanel(panel)}
                />
                <AdminQuickActionsMenu
                  permissionContext={permissionContext}
                  activeFeatureKeys={activeFeatureKeys}
                />
                {notificationsUnlocked ? <GlobalNotificationBell /> : null}

                {/* Administrator Account Menu */}
                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                                        data-testid="admin-profile-menu-trigger"
                    onClick={() => setProfileMenuOpen((open) => !open)}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-semibold text-p25-neutral-900 transition-colors hover:border-burgundy-300 hover:bg-ivory-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-burgundy-700 text-[10px] font-bold text-white" aria-hidden="true">
                      {getInitials(adminProfile.fullName)}
                    </span>
                    <span className="sr-only sm:not-sr-only sm:max-w-[120px] sm:truncate">
                      {adminProfile.fullName}
                    </span>
                    <span className="sr-only">: Admin profile menu</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-slate-blue-700 transition-transform",
                        profileMenuOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  {profileMenuOpen ? (
                    <div
                      role="menu"
                      aria-label="Administrator account actions"
                      data-testid="admin-profile-menu"
                      className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-p25-neutral-200 bg-surface p-1.5 shadow-elevated"
                    >
                      <div className="border-b border-p25-neutral-200/80 px-3 py-2.5">
                        <p className="truncate text-xs font-bold text-p25-neutral-900">
                          {adminProfile.fullName}
                        </p>
                        {adminProfile.email ? (
                          <p className="mt-0.5 truncate text-[11px] text-slate-blue-700">
                            {adminProfile.email}
                          </p>
                        ) : null}
                        <span className="mt-1.5 inline-flex rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy-700">
                          {adminProfile.roleLabel}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link
                          role="menuitem"
                          href="/dashboard/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-p25-neutral-900 transition-colors hover:bg-ivory-50"
                        >
                          <UserRound className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          <span>My Profile</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href="/dashboard/settings"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-p25-neutral-900 transition-colors hover:bg-ivory-50"
                        >
                          <Settings className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          <span>Account Settings</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href="/dashboard/sessions"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-p25-neutral-900 transition-colors hover:bg-ivory-50"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          <span>Security &amp; Sessions</span>
                        </Link>
                      </div>

                      <div className="border-t border-p25-neutral-200/80 py-1">
                        <Link
                          role="menuitem"
                          href="/admin/settings/features"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-p25-neutral-900 transition-colors hover:bg-ivory-50"
                        >
                          <Lock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          <span>Feature Management</span>
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            openRegistrySheet();
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-p25-neutral-900 transition-colors hover:bg-ivory-50"
                        >
                          <Compass className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          <span>Command Center Registry</span>
                        </button>
                        <Link
                          role="menuitem"
                          href="/"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-p25-neutral-900 transition-colors hover:bg-ivory-50"
                        >
                          <ExternalLink
                            className="h-3.5 w-3.5 text-slate-blue-700"
                            aria-hidden="true"
                          />
                          <span>View Public Website</span>
                        </Link>
                      </div>

                      <div className="border-t border-p25-neutral-200/80 pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={signingOut}
                          onClick={() => void handleSignOut()}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                        >
                          {signingOut ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1640px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <AdminFrameContext.Provider value={frameValue}>{children}</AdminFrameContext.Provider>
          </main>
        </div>

        {/* Single Reusable Super Admin Coming Soon Modal */}
        <AdminComingSoonDialog
          panel={selectedComingSoonPanel}
          open={comingSoonOpen}
          onOpenChange={(nextOpen) => {
            setComingSoonOpen(nextOpen);
            if (!nextOpen) {
              setSelectedComingSoonPanel(null);
            }
          }}
          onExploreAll={openRegistrySheet}
          restoreFocusRef={lastLockedTriggerRef}
        />

        {/* Compact Searchable Command Center Registry Discovery Sheet */}
        <AdminFeatureRegistrySheet
          open={registrySheetOpen}
          onOpenChange={setRegistrySheetOpen}
          actorContext={permissionContext}
          onSelectComingSoonPanel={(panel) => openComingSoonPanel(panel)}
        />

        {/* Legacy Release Feature Lock Information Dialog (Preserved Contract) */}
        {selectedLockedFeature ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="locked-feature-dialog-title"
            data-testid="feature-locked-dialog"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedLockedFeature(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-section text-primary">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLockedFeature(null)}
                  aria-label="Close Feature Locked dialog"
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-section hover:text-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">LOCKED</Badge>
                <span className="text-xs font-semibold text-muted-foreground">
                  {selectedLockedFeature.categoryLabel}
                </span>
              </div>

              <h2
                id="locked-feature-dialog-title"
                className="mt-3 font-display text-xl font-bold text-primary"
              >
                {LOCKED_FEATURE_MODAL_COPY.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {LOCKED_FEATURE_MODAL_COPY.description}
              </p>

              <div className="mt-4 rounded-xl border border-border bg-section p-3.5 text-xs leading-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-primary">
                    {selectedLockedFeature.displayName}
                  </span>
                  <code className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {selectedLockedFeature.featureKey}
                  </code>
                </div>
                <p className="mt-1.5 text-muted-foreground">
                  {selectedLockedFeature.description}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  <strong className="text-primary">Readiness:</strong>{" "}
                  {selectedLockedFeature.readiness}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                <Link
                  href="/admin/settings/features"
                  onClick={() => setSelectedLockedFeature(null)}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-primary transition-colors hover:bg-section"
                >
                  Manage Features
                </Link>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSelectedLockedFeature(null)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
