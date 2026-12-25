"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Building2,
  Clock,
  Command,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  buildDefaultSuperAdminActorContext,
  getSuperAdminCategoryById,
  resolveAdminPanelEffectiveStatus,
  SUPER_ADMIN_COMPLETE_REGISTRY,
  type AdminActorPermissionContext,
  type AdminPanelDefinition,
} from "@/lib/admin/super-admin-feature-registry";
import { cn } from "@/lib/utils/cn";
import type { CommandSearchItem } from "@/app/api/admin/command-search/route";

const RECENT_COMMANDS_KEY = "lsf_admin_recent_commands_v1";

interface StaticCommandOption {
  id: string;
  group: "NAVIGATION" | "QUICK_ACTIONS";
  title: string;
  subtitle: string;
  href: string;
  keywords: string;
  requiredFeatureKey?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_STATIC_COMMANDS: readonly StaticCommandOption[] = [
  {
    id: "nav-dashboard",
    group: "NAVIGATION",
    title: "Operations Overview Dashboard",
    subtitle: "Live KPIs, priority work queue, and recent activity",
    href: "/admin",
    keywords: "home overview dashboard kpi queue",
    icon: LayoutDashboard,
  },
  {
    id: "act-add-property",
    group: "QUICK_ACTIONS",
    title: "Add New Property Listing",
    subtitle: "Create a residential, commercial, plot, or PG draft",
    href: "/admin/properties/new",
    keywords: "create add new listing property draft",
    icon: PlusCircle,
  },
  {
    id: "nav-properties",
    group: "NAVIGATION",
    title: "Property Management",
    subtitle: "Search, filter, sort, bulk publish, or export inventory",
    href: "/admin/properties",
    keywords: "properties inventory listings bulk moderation",
    icon: Building2,
  },
  {
    id: "nav-enquiries",
    group: "NAVIGATION",
    title: "Enquiries & Listing Requests",
    subtitle: "Inspect inbound buyer enquiries, callbacks, and public listing requests",
    href: "/admin/enquiries",
    keywords: "enquiries leads callbacks listing requests inbox",
    requiredFeatureKey: "admin_enquiries_and_listing_requests",
    icon: MessageSquare,
  },
  {
    id: "nav-locations",
    group: "NAVIGATION",
    title: "All-India Location Management",
    subtitle: "Manage States/UTs, Districts, Cities, Localities & Aliases",
    href: "/admin/locations",
    keywords: "locations cities states districts localities aliases",
    requiredFeatureKey: "admin_location_management",
    icon: MapPin,
  },
  {
    id: "nav-categories",
    group: "NAVIGATION",
    title: "Property Categories & Field Schemas",
    subtitle: "Manage taxonomy categories, types, and dynamic fields",
    href: "/admin/properties/categories",
    keywords: "categories taxonomy fields property types",
    requiredFeatureKey: "admin_category_management",
    icon: FolderTree,
  },
  {
    id: "nav-media",
    group: "NAVIGATION",
    title: "Media Library (Images, Videos & PDFs)",
    subtitle: "Upload and organize reusable assets and alt text",
    href: "/admin/media",
    keywords: "media images photos videos brochures upload",
    icon: ImageIcon,
  },
  {
    id: "nav-cms",
    group: "NAVIGATION",
    title: "Website CMS & Homepage Editor",
    subtitle: "Manage homepage hero, copy, sections, and legal drafts",
    href: "/admin/cms",
    keywords: "cms homepage text copy edit website",
    icon: FileText,
  },
  {
    id: "nav-page-builder",
    group: "NAVIGATION",
    title: "Visual Page Builder",
    subtitle: "Build, preview, and publish custom landing pages",
    href: "/admin/website/pages",
    keywords: "page builder visual preview sections",
    icon: LayoutTemplate,
  },
  {
    id: "nav-branding",
    group: "NAVIGATION",
    title: "Logo, Favicon & Branding Studio",
    subtitle: "Configure header/footer brand identity and social share images",
    href: "/admin/website/branding",
    keywords: "branding logo favicon og",
    icon: ShieldCheck,
  },
  {
    id: "nav-seo",
    group: "NAVIGATION",
    title: "SEO & Location Metadata",
    subtitle: "Manage canonical settings, redirects, and location SEO",
    href: "/admin/seo",
    keywords: "seo sitemap redirects meta canonical",
    requiredFeatureKey: "admin_seo_and_metadata",
    icon: Search,
  },
  {
    id: "nav-audit-logs",
    group: "NAVIGATION",
    title: "Audit Logs & Admin Accountability",
    subtitle: "Review recorded admin mutations and moderation events",
    href: "/admin/audit-logs",
    keywords: "audit logs history security trail",
    requiredFeatureKey: "admin_contact_and_essential_settings",
    icon: ShieldCheck,
  },
  {
    id: "nav-features",
    group: "NAVIGATION",
    title: "Feature Management & Locks",
    subtitle: "Inspect active and locked platform release modules",
    href: "/admin/settings/features",
    keywords: "features locks release flags governance",
    icon: Lock,
  },
  {
    id: "nav-stamp-duty",
    group: "NAVIGATION",
    title: "Statutory Stamp Duty Rule Registry",
    subtitle: "Review verified Indian state stamp duty rules and citations",
    href: "/admin/settings/stamp-duty-rules",
    keywords: "stamp duty registration rules governance",
    icon: ShieldCheck,
  },
];

interface ResolvedPaletteEntry {
  id: string;
  groupLabel: string;
  title: string;
  subtitle: string;
  badge?: string;
  href?: string;
  comingSoonPanel?: AdminPanelDefinition;
}

export function AdminCommandCenter({
  activeFeatureKeys,
  actorPermissionContext,
  onSelectComingSoonPanel,
}: {
  activeFeatureKeys: ReadonlySet<string>;
  actorPermissionContext?: AdminActorPermissionContext;
  onSelectComingSoonPanel?: (panel: AdminPanelDefinition) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [remoteResults, setRemoteResults] = React.useState<CommandSearchItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [searchError, setSearchError] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [recentIds, setRecentIds] = React.useState<string[]>([]);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const effectivePermissionContext = React.useMemo(
    () => actorPermissionContext ?? buildDefaultSuperAdminActorContext(),
    [actorPermissionContext]
  );

  // Hydrate recent navigation command IDs from browser storage
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_COMMANDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentIds(parsed.filter((x): x is string => typeof x === "string").slice(0, 4));
        }
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Global Cmd+K / Ctrl+K shortcut (Phase 07 & 54)
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Focus search input and lock body scroll when open
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = prevOverflow;
      window.cancelAnimationFrame(raf);
    };
  }, [open]);

  // Debounced server-authorized search with AbortController
  React.useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemoteResults([]);
      setLoading(false);
      setSearchError("");
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError("");
      try {
        const res = await fetch(
          `/api/admin/command-search?q=${encodeURIComponent(trimmed)}`,
          { cache: "no-store", signal: controller.signal }
        );
        if (!res.ok) {
          setSearchError("Unable to search backend records right now.");
          setRemoteResults([]);
          return;
        }
        const json = (await res.json()) as { results?: CommandSearchItem[] };
        setRemoteResults(Array.isArray(json.results) ? json.results : []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSearchError("Search request interrupted. Try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const permittedStaticCommands = React.useMemo(
    () =>
      ADMIN_STATIC_COMMANDS.filter(
        (cmd) => !cmd.requiredFeatureKey || activeFeatureKeys.has(cmd.requiredFeatureKey)
      ),
    [activeFeatureKeys]
  );

  const flatEntries = React.useMemo<ResolvedPaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const entries: ResolvedPaletteEntry[] = [];
    const seenHrefs = new Set<string>();

    if (!q && recentIds.length > 0) {
      for (const id of recentIds) {
        const match = permittedStaticCommands.find((c) => c.id === id);
        if (match) {
          entries.push({
            id: `recent-${match.id}`,
            groupLabel: "Recent",
            title: match.title,
            subtitle: match.subtitle,
            href: match.href,
          });
        }
      }
    }

    const matchingNav = permittedStaticCommands.filter((cmd) => {
      if (!q) return true;
      return (
        cmd.title.toLowerCase().includes(q) ||
        cmd.subtitle.toLowerCase().includes(q) ||
        cmd.keywords.includes(q)
      );
    });

    for (const cmd of matchingNav.slice(0, q ? 6 : 8)) {
      seenHrefs.add(cmd.href);
      entries.push({
        id: cmd.id,
        groupLabel: cmd.group === "QUICK_ACTIONS" ? "Quick Actions" : "Admin Navigation",
        title: cmd.title,
        subtitle: cmd.subtitle,
        href: cmd.href,
      });
    }

    const groupTitles: Record<CommandSearchItem["group"], string> = {
      PROPERTIES: "Properties",
      ENQUIRIES: "Enquiries & Requests",
      LOCATIONS: "Locations",
      CMS_PAGES: "Website Management",
    };

    for (const item of remoteResults) {
      entries.push({
        id: item.id,
        groupLabel: groupTitles[item.group],
        title: item.title,
        subtitle: item.subtitle,
        badge: item.badge,
        href: item.href,
      });
    }

    // Only surface Command Center registry matches when the admin actively
    // searches (>= 2 chars) so empty state remains focused on live operations
    // and restricted modules NEVER appear.
    if (q.length >= 2) {
      const matchedLivePanels: ResolvedPaletteEntry[] = [];
      const matchedPlannedPanels: ResolvedPaletteEntry[] = [];

      for (const panel of SUPER_ADMIN_COMPLETE_REGISTRY) {
        const effective = resolveAdminPanelEffectiveStatus(
          panel,
          effectivePermissionContext
        );
        if (effective === "RESTRICTED") continue;

        const matches =
          panel.name.toLowerCase().includes(q) ||
          panel.shortName.toLowerCase().includes(q) ||
          panel.description.toLowerCase().includes(q) ||
          panel.keywords.some((kw) => kw.toLowerCase().includes(q));

        if (!matches) continue;

        const category = getSuperAdminCategoryById(panel.category);
        const categoryPrefix = category ? `${category.name} · ` : "";

        if (effective === "AVAILABLE" && panel.existingRoute) {
          if (seenHrefs.has(panel.existingRoute)) continue;
          seenHrefs.add(panel.existingRoute);
          matchedLivePanels.push({
            id: `registry-${panel.id}`,
            groupLabel: "Admin Panels",
            title: panel.name,
            subtitle: `${categoryPrefix}${panel.description}`,
            badge: "LIVE",
            href: panel.existingRoute,
          });
        } else if (onSelectComingSoonPanel) {
          matchedPlannedPanels.push({
            id: `planned-${panel.id}`,
            groupLabel: "Planned Modules (Coming Soon)",
            title: panel.name,
            subtitle: `${categoryPrefix}${panel.description}`,
            badge: effective === "PARTIAL" ? "PARTIAL · COMING SOON" : "COMING SOON",
            comingSoonPanel: panel,
          });
        }
      }

      entries.push(...matchedLivePanels.slice(0, 4));
      entries.push(...matchedPlannedPanels.slice(0, 6));
    }

    return entries;
  }, [
    query,
    recentIds,
    permittedStaticCommands,
    remoteResults,
    effectivePermissionContext,
    onSelectComingSoonPanel,
  ]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query, remoteResults.length, open]);

  const executeEntry = React.useCallback(
    (entry: ResolvedPaletteEntry) => {
      if (entry.comingSoonPanel && onSelectComingSoonPanel) {
        setOpen(false);
        setQuery("");
        onSelectComingSoonPanel(entry.comingSoonPanel);
        return;
      }

      const staticId = entry.id.replace(/^recent-/, "");
      if (ADMIN_STATIC_COMMANDS.some((c) => c.id === staticId)) {
        const nextRecent = [staticId, ...recentIds.filter((x) => x !== staticId)].slice(0, 4);
        setRecentIds(nextRecent);
        try {
          window.localStorage.setItem(RECENT_COMMANDS_KEY, JSON.stringify(nextRecent));
        } catch {
          // Ignore storage restrictions
        }
      }
      setOpen(false);
      setQuery("");
      if (entry.href) {
        router.push(entry.href);
      }
    },
    [onSelectComingSoonPanel, recentIds, router]
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        flatEntries.length === 0 ? 0 : (prev + 1) % flatEntries.length
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        flatEntries.length === 0 ? 0 : (prev - 1 + flatEntries.length) % flatEntries.length
      );
    } else if (event.key === "Enter" && flatEntries[activeIndex]) {
      event.preventDefault();
      executeEntry(flatEntries[activeIndex]!);
    }
  };

  // Group flatEntries preserving index for keyboard navigation
  const grouped = React.useMemo(() => {
    const map = new Map<string, Array<{ entry: ResolvedPaletteEntry; index: number }>>();
    flatEntries.forEach((entry, index) => {
      const bucket = map.get(entry.groupLabel) ?? [];
      bucket.push({ entry, index });
      map.set(entry.groupLabel, bucket);
    });
    return Array.from(map.entries());
  }, [flatEntries]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="admin-command-trigger"
        aria-label="Open Global Command Center (Cmd+K)"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-p25-neutral-200 bg-ivory-50/70 px-2.5 text-xs font-medium text-slate-blue-700 transition-colors hover:border-burgundy-300 hover:bg-surface hover:text-p25-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
      >
        <Search className="h-3.5 w-3.5 shrink-0 text-burgundy-700" aria-hidden="true" />
        <span className="hidden md:inline">Search admin...</span>
        <kbd className="hidden items-center gap-0.5 rounded border border-p25-neutral-200 bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-blue-700 sm:inline-flex">
          <Command className="h-2.5 w-2.5" aria-hidden="true" />
          <span>K</span>
        </kbd>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Global Admin Command Center"
              data-testid="admin-command-dialog"
              className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-3 pt-12 backdrop-blur-sm sm:pt-20"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
            >
              <div className="flex max-h-[80dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl border border-p25-neutral-200 bg-white shadow-modal">
            <div className="flex items-center gap-2.5 border-b border-p25-neutral-200 px-4 py-3">
              {loading ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-burgundy-700" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4 shrink-0 text-burgundy-700" aria-hidden="true" />
              )}
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                aria-label="Search admin navigation, properties, enquiries, locations, or CMS pages"
                placeholder="Search properties, enquiries, cities, pages, or 174 command modules..."
                className="h-10 flex-1 bg-transparent text-sm text-p25-neutral-900 outline-none placeholder:text-slate-blue-600/80"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear command search"
                  className="rounded-md p-1 text-muted-foreground hover:bg-section hover:text-primary"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Command Center"
                className="rounded-lg border border-border bg-section px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-primary"
              >
                ESC
              </button>
            </div>

            <div className="overscroll-contain-safe flex-1 overflow-y-auto p-2">
              {searchError ? (
                <div
                  role="alert"
                  className="mb-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
                >
                  {searchError}
                </div>
              ) : null}

              {grouped.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-muted-foreground">
                  <p className="font-semibold text-primary">
                    No matching authorized admin records for &ldquo;{query}&rdquo;
                  </p>
                  <p className="mt-1">
                    Try searching a property title, reference code, city name, or navigation section.
                  </p>
                </div>
              ) : (
                <div className="space-y-3" role="listbox" aria-label="Command Center results">
                  {grouped.map(([groupLabel, groupItems]) => (
                    <div key={groupLabel}>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        {groupLabel}
                      </p>
                      <div className="space-y-0.5">
                        {groupItems.map(({ entry, index }) => {
                          const isSelected = index === activeIndex;
                          const isPlanned = Boolean(entry.comingSoonPanel);
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onMouseEnter={() => setActiveIndex(index)}
                              onClick={() => executeEntry(entry)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                                isSelected
                                  ? "bg-burgundy-50 text-burgundy-900"
                                  : "text-p25-neutral-900 hover:bg-ivory-50"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                {isPlanned ? (
                                  <Lock
                                    className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                                    aria-hidden="true"
                                  />
                                ) : groupLabel === "Recent" ? (
                                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-blue-600" aria-hidden="true" />
                                ) : (
                                  <Search className="h-3.5 w-3.5 shrink-0 text-burgundy-700" aria-hidden="true" />
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-primary sm:text-sm">
                                    {entry.title}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {entry.subtitle}
                                  </p>
                                </div>
                              </div>
                              {entry.badge ? (
                                <span
                                  className={cn(
                                    "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                                    isPlanned
                                      ? "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
                                      : "border-border bg-surface text-muted-foreground"
                                  )}
                                >
                                  {entry.badge}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-section/60 px-4 py-2 text-[11px] text-muted-foreground">
              <span>↑↓ Navigate · Enter Open · Esc Close</span>
              <span>Server-authorized search · No destructive shortcuts</span>
            </div>
          </div>
        </div>,
            document.body
          )
        : null}
    </>
  );
}
