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
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Home,
  Image as ImageIcon,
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
import {
  useAdminProfile,
  useInitialActiveFeatureKeys,
} from "@/components/admin/admin-feature-context";
import { AdminCommandCenter } from "@/components/admin/admin-command-center";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { cn } from "@/lib/utils/cn";
import {
  LOCKED_FEATURE_MODAL_COPY,
  LOCKED_SIDEBAR_FEATURE_DEFINITIONS,
  resolveFeatureKeyForAdminPath,
  type FeatureIconName,
  type FeatureKey,
  type FeatureRegistryDefinition,
} from "@/modules/features/registry";

const SIDEBAR_COLLAPSE_STORAGE_KEY = "lsf_admin_sidebar_collapsed";

interface AdminNavGroup {
  id: string;
  label: string;
  items: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    exact?: boolean;
  }>;
}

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

const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        href: "/admin",
        label: "Admin Dashboard",
        icon: LayoutDashboard,
        exact: true,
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
      },
      {
        href: "/admin/properties/new",
        label: "Add / Edit Property",
        icon: Sparkles,
      },
    ],
  },
  {
    id: "website-management",
    label: "Website Management",
    items: [
      {
        href: "/admin/website",
        label: "Website Control Center",
        icon: LayoutTemplate,
        exact: true,
      },
      {
        href: "/admin/cms",
        label: "Edit Pages & Text",
        icon: FileText,
      },
      {
        href: "/admin/website/pages",
        label: "Visual Page Builder",
        icon: LayoutTemplate,
      },
      {
        href: "/admin/media",
        label: "Images & Videos",
        icon: ImageIcon,
      },
      {
        href: "/admin/website/branding",
        label: "Logo & Branding",
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: "system",
    label: "System & Governance",
    items: [
      {
        href: "/admin/settings/features",
        label: "Feature Management",
        icon: Lock,
      },
      {
        href: "/admin/leads/captured",
        label: "Potential User Leads",
        icon: ShieldCheck,
      },
      {
        href: "/admin/leads/early-access",
        label: "₹25 Early Access Leads",
        icon: Sparkles,
      },
      {
        href: "/admin/settings/listing-pricing",
        label: "Broker Listing Pricing",
        icon: ShieldCheck,
      },
      {
        href: "/admin/settings/stamp-duty-rules",
        label: "Stamp Duty Rules",
        icon: ShieldCheck,
      },
    ],
  },
];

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

export interface AdminShellProps {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({
  title,
  eyebrow = "Platform Administration",
  description,
  actions,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const initialActiveKeys = useInitialActiveFeatureKeys();
  const adminProfile = useAdminProfile();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});
  const [lockedGroupCollapsed, setLockedGroupCollapsed] = React.useState(false);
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

  // Escape & outside-click handling for profile menu and locked-feature dialog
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

  const visibleNavGroups = ADMIN_NAV_GROUPS;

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
        activeFeatureKeys.has(item.featureKey)
      ),
    [activeFeatureKeys]
  );

  const lockedCurrentRouteFeature: FeatureKey | null = React.useMemo(() => {
    if (!launchMode) return null;
    const routeFeatureKey = resolveFeatureKeyForAdminPath(pathname);
    if (!routeFeatureKey) return null;
    return activeFeatureKeys.has(routeFeatureKey) ? null : routeFeatureKey;
  }, [activeFeatureKeys, launchMode, pathname]);

  const notificationsUnlocked = activeFeatureKeys.has(
    "admin_contact_and_essential_settings"
  );

  const allNavHrefs = React.useMemo(
    () => [
      ...visibleNavGroups.flatMap((g) => g.items.map((i) => i.href)),
      ...unlockedSidebarItems.map((u) => u.adminHref),
    ],
    [visibleNavGroups, unlockedSidebarItems]
  );

  const activeHref = React.useMemo(() => {
    if (!pathname) return null;
    const exactMatch = allNavHrefs.find((href) => pathname === href);
    if (exactMatch) return exactMatch;
    const prefixMatches = allNavHrefs
      .filter((href) => href !== "/admin" && pathname.startsWith(`${href}/`))
      .sort((a, b) => b.length - a.length);
    return prefixMatches[0] ?? null;
  }, [allNavHrefs, pathname]);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNavContent = (isCompact = false) => (
    <div className="flex h-full flex-col justify-between py-4">
      <div className="space-y-5">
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
          {visibleNavGroups.map((group) => {
            const isGroupCollapsed = !isCompact && Boolean(collapsedGroups[group.id]);
            return (
              <div key={group.id} className="space-y-1">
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
                      const isActive = item.href === activeHref;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          prefetch={false}
                          title={isCompact ? item.label : undefined}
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
                          {isActive && !isCompact ? (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-accent"
                            />
                          ) : null}
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-accent" : "text-muted-foreground"
                            )}
                            aria-hidden="true"
                          />
                          {!isCompact ? <span className="truncate">{item.label}</span> : null}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Dynamically Unlocked Modules */}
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

          {/* Locked Future Features */}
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
                  Future &amp; Locked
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
    <div className="min-h-screen min-h-[100dvh] bg-section text-foreground lg:flex">
      {/* Persistent Desktop Sidebar (264px expanded / 80px collapsed) */}
      <aside
        aria-label="Desktop admin sidebar"
        className={cn(
          "hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:block",
          collapsed ? "w-20" : "w-[264px]"
        )}
      >
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">
          {renderNavContent(collapsed)}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Enterprise Sticky Topbar */}
        <header className="sticky top-0 z-30 border-b border-border bg-surface/95 shadow-subtle backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div className="flex min-w-0 items-start gap-3">
              {/* Mobile Sidebar Drawer Trigger */}
              <div className="lg:hidden">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Open admin navigation"
                      className="h-11 w-11 shrink-0"
                    >
                      <Menu className="h-5 w-5" aria-hidden="true" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent
                    side="left"
                    className="overscroll-contain-safe h-[100dvh] w-72 overflow-y-auto p-0 pb-[max(1rem,env(safe-area-inset-bottom))]"
                  >
                    <SheetHeader className="sr-only">
                      <SheetTitle>Admin Navigation</SheetTitle>
                      <SheetDescription>
                        Navigate property25 administration tools
                      </SheetDescription>
                    </SheetHeader>
                    {renderNavContent(false)}
                  </SheetContent>
                </Sheet>
              </div>

              <div className="min-w-0">
                <nav
                  aria-label="Admin breadcrumb"
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                >
                  <Link href="/admin" className="transition-colors hover:text-accent">
                    Admin
                  </Link>
                  <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate text-accent">{eyebrow}</span>
                </nav>
                <h1 className="mt-0.5 truncate font-display text-xl font-bold tracking-tight text-primary sm:text-2xl">
                  {title}
                </h1>
                {description ? (
                  <p className="mt-0.5 max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {description}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:justify-end">
              <AdminCommandCenter activeFeatureKeys={activeFeatureKeys} />
              {!lockedCurrentRouteFeature ? actions : null}
              {notificationsUnlocked ? <GlobalNotificationBell /> : null}

              {/* Admin Profile Menu */}
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  aria-label="Admin profile menu"
                  data-testid="admin-profile-menu-trigger"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-primary transition-colors hover:border-accent/40 hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-white">
                    {getInitials(adminProfile.fullName)}
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {adminProfile.fullName}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-muted-foreground transition-transform",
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
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-elevated"
                  >
                    <div className="border-b border-border px-3 py-2.5">
                      <p className="truncate text-xs font-bold text-primary">
                        {adminProfile.fullName}
                      </p>
                      {adminProfile.email ? (
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {adminProfile.email}
                        </p>
                      ) : null}
                      <span className="mt-1.5 inline-flex rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                        {adminProfile.roleLabel}
                      </span>
                    </div>

                    <div className="py-1">
                      <Link
                        role="menuitem"
                        href="/admin/settings/features"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-section"
                      >
                        <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                        <span>Feature Management</span>
                      </Link>
                      <Link
                        role="menuitem"
                        href="/"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-section"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span>View Public Website</span>
                      </Link>
                    </div>

                    <div className="border-t border-border pt-1">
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

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {lockedCurrentRouteFeature ? (
            <FeatureLockedScreen featureKey={lockedCurrentRouteFeature} />
          ) : (
            children
          )}
        </main>
      </div>

      {/* Feature Locked Information Dialog */}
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
  );
}
