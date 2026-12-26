"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Compass,
  HelpCircle,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ActiveFilterChips } from "@/components/search/active-filter-chips";
import { AdvancedFilterPanel } from "@/components/search/advanced-filter-panel";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import {
  clearAllSearchFilters,
  clearFilterChip,
  countActiveSearchFilters,
  extractActiveFilterChips,
} from "@/components/search/filter-helpers";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { MobileSearchOverlay } from "@/components/search/mobile-search-overlay";
import {
  MobileSortSheet,
  PropertyResultsToolbar,
} from "@/components/search/property-results-toolbar";
import { PropertyPagination } from "@/components/search/property-pagination";
import {
  consumeResultsScrollPosition,
  saveResultsScrollPosition,
} from "@/lib/search/scroll-restoration";
import { useCompareOptional } from "@/components/compare/compare-context";
import { SearchAlternatives } from "@/components/search/search-alternatives";
import { SavedSearchesControl } from "@/components/search/saved-searches-control";
import {
  SavedSearchAction,
  recordRecentSearchEntry,
} from "@/components/search/share-and-recent-search";
import type { MapGeoBounds } from "@/components/search/search-map-view";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { getContextualSearchQuickLinks } from "@/lib/marketplace/category-capabilities";
import { DemoListingPreviewPanel } from "@/components/property/demo-listing-preview";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyCardSkeleton } from "@/components/ui/skeleton-patterns";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { pruneIncompatibleFilters } from "@/lib/search/prune-filters";
import type { ResolvedSearchFilterSchema } from "@/lib/search/types";
import type { ResolvedSearchLocationScope } from "@/modules/search/query-compiler";
import type {
  AdvancedPropertySearchResult,
  PublicSearchPresetDto,
} from "@/modules/search/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type {
  PublicCategoryDto,
  PublicListingPurposeDto,
} from "@/modules/taxonomy/service";
import type { LocationSuggestionItem, PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import { filtersFromResultsUrl } from "@/lib/search/legacy-search-url";
import {
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

const LazySearchMapView = dynamic(
  () =>
    import("@/components/search/search-map-view").then((m) => m.SearchMapView),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="flex h-[520px] items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-xs font-medium text-muted-foreground shadow-subtle"
      >
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
        <span>Loading interactive property map…</span>
      </div>
    ),
  }
);

export interface SearchPageCmsContent {
  headingTemplate: string;
  introText: string;
  bannerImageUrl?: string | null;
  bannerImageAlt?: string | null;
  helpTitle?: string | null;
  helpBody?: string | null;
  emptyStateTitle?: string | null;
  emptyStateBody?: string | null;
  ctaTitle?: string | null;
  ctaBody?: string | null;
  ctaButtonLabel?: string | null;
  ctaButtonHref?: string | null;
  showBanner: boolean;
  showFieldReadinessPanel: boolean;
  showHelpSection: boolean;
  showCta: boolean;
  categoryDescriptions?: Record<string, string>;
  locationHeadings?: Record<string, { heading: string; description?: string }>;
  faqs?: Array<{ question: string; answer: string }>;
}

export interface AdvancedSearchWorkspaceProps {
  initialResult: AdvancedPropertySearchResult;
  purposes: readonly PublicListingPurposeDto[];
  categories: readonly PublicCategoryDto[];
  citiesAndRegions: readonly PublicCityOrRegionDto[];
  presets: readonly PublicSearchPresetDto[];
  cmsContent: SearchPageCmsContent | null;
  isAuthenticated: boolean;
  initialUrlWarnings?: readonly string[];
}

/** The CMS default; it only ever produced headings like "Buy Residential in India". */
const STOCK_HEADING_TEMPLATE = "{purpose} {type} in {location}";

const CATEGORY_HEADINGS: Record<string, string> = {
  residential: "Residential Properties",
  commercial: "Commercial Properties",
  "pg-coliving": "PG and Co-living Spaces",
  coworking: "Coworking Spaces",
  "land-plots": "Plots and Land",
  industrial: "Industrial Properties",
};

export function resultsHeading(input: {
  purpose?: "buy" | "rent" | "lease";
  category?: string;
  categoryName?: string;
  typeName?: string;
  place: string;
}): string {
  const subject =
    input.typeName ??
    (input.category
      ? (CATEGORY_HEADINGS[input.category] ?? `${input.categoryName ?? "All"} Properties`)
      : "Properties");
  const purpose = input.purpose
    ? ` for ${{ buy: "Sale", rent: "Rent", lease: "Lease" }[input.purpose]}`
    : "";
  return `${subject}${purpose} in ${input.place}`;
}

function interpolateTemplate(
  template: string,
  params: { purpose: string; category: string; type: string; location: string }
): string {
  return template
    .replaceAll("{purpose}", params.purpose)
    .replaceAll("{category}", params.category)
    .replaceAll("{type}", params.type)
    .replaceAll("{location}", params.location)
    .replace(/\s+/g, " ")
    .trim();
}

const RESULTS_VIEW_STORAGE_KEY = "bhumisetu_results_view";
const EMPTY_STRING_LIST: readonly string[] = [];

/**
 * Property25 — Production Search & Marketplace Discovery Workspace (Concept C)
 * - Unified 1280px rail aligned with Global Header & Footer on a clean light functional surface.
 * - Desktop: compact search refinement bar + semantic breadcrumbs & contextual H1 +
 *   calm unified 272px sticky filter sidebar + List / Grid / Map views with horizontal cards.
 * - Mobile-first: single-row purpose + location sheet trigger + sticky Filters / Sort / Map bar
 *   + staged Apply / Cancel mobile filter sheet with stacked mobile property cards.
 */
export function AdvancedSearchWorkspace({
  initialResult,
  purposes,
  categories,
  citiesAndRegions,
  presets,
  cmsContent,
  isAuthenticated,
  initialUrlWarnings = EMPTY_STRING_LIST,
}: AdvancedSearchWorkspaceProps) {
  const publicReadOnly = usePublicReadOnly();
  const resultsTopRef = React.useRef<HTMLDivElement>(null);

  const [filters, setFilters] = React.useState<AdvancedPropertySearchFilters>(
    initialResult.appliedFilters
  );
  const [filterSchema, setFilterSchema] =
    React.useState<ResolvedSearchFilterSchema>(initialResult.filterSchema);
  const [locationScope, setLocationScope] =
    React.useState<ResolvedSearchLocationScope>(initialResult.locationScope);
  const [items, setItems] = React.useState(initialResult.items);
  const [totalCount, setTotalCount] = React.useState(initialResult.totalCount);
  const [totalPages, setTotalPages] = React.useState(initialResult.totalPages);
  const [statusMessage, setStatusMessage] = React.useState(
    initialResult.statusMessage
  );
  const [dbStatus, setDbStatus] = React.useState(initialResult.dbStatus);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [validationWarnings, setValidationWarnings] = React.useState<string[]>([
    ...initialUrlWarnings,
    ...initialResult.validationErrors,
  ]);
  const [prunedNotice, setPrunedNotice] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [schemaLoading, setSchemaLoading] = React.useState(false);
  const [schemaError, setSchemaError] = React.useState<string | null>(null);

  // List is default on desktop for richer real estate scanability; URL `view=` overrides stored preference
  const [viewMode, setViewMode] = React.useState<"grid" | "list">(
    initialResult.appliedFilters.view === "grid" ? "grid" : "list"
  );
  React.useEffect(() => {
    if (initialResult.appliedFilters.view === "grid" || initialResult.appliedFilters.view === "list") {
      setViewMode(initialResult.appliedFilters.view);
      return;
    }
    try {
      const stored = window.localStorage.getItem(RESULTS_VIEW_STORAGE_KEY);
      if (stored === "grid" || stored === "list") {
        setViewMode(stored);
      }
    } catch {
      // Ignore restricted storage access
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncViewQueryParam = React.useCallback((nextView: "list" | "grid" | "map") => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (nextView === "list") {
        url.searchParams.delete("view");
      } else {
        url.searchParams.set("view", nextView);
      }
      const nextHref = `${url.pathname}${url.search}`;
      const currHref = `${window.location.pathname}${window.location.search}`;
      if (nextHref !== currHref) {
        window.history.replaceState(null, "", nextHref);
      }
    } catch {
      // Ignore history restrictions
    }
  }, []);

  const handleSelectView = (mode: "list" | "grid" | "map") => {
    if (mode === "map") {
      setShowMapView(true);
      syncViewQueryParam("map");
      return;
    }
    setViewMode(mode);
    setShowMapView(false);
    syncViewQueryParam(mode);
    try {
      window.localStorage.setItem(RESULTS_VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write restrictions
    }
  };

  // Restore saved browsing scroll position when returning from a Property Detail Page
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const savedY = consumeResultsScrollPosition(
      `${window.location.pathname}${window.location.search}`
    );
    if (savedY !== null && savedY > 0) {
      const rafId = window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: "auto" });
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, []);

  const globalCompare = useCompareOptional();
  const comparedIds = React.useMemo(
    () => globalCompare?.items.map((item) => item.id) ?? [],
    [globalCompare?.items]
  );
  // Direct Contact Advertiser modal state
  const [contactProperty, setContactProperty] =
    React.useState<PropertySummary | null>(null);

  // Interactive Map View toggle (synced after hydration to avoid SSR/client mismatch)
  const [showMapView, setShowMapView] = React.useState(false);

  React.useEffect(() => {
    if (
      initialResult.appliedFilters.view === "map" ||
      Boolean(
        initialResult.appliedFilters.polygon &&
          initialResult.appliedFilters.polygon.length >= 3
      )
    ) {
      setShowMapView(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isPopStateUpdateRef = React.useRef(false);
  // The chosen view is not a filter, but it belongs in the address when a filter changes.
  const activeViewRef = React.useRef<"list" | "grid" | "map">("list");
  activeViewRef.current = showMapView ? "map" : viewMode;

  // Sync browser Back/Forward cleanly
  React.useEffect(() => {
    const onPopState = () => {
      const { pathname, search } = window.location;
      // Leaving for another page: that page renders itself.
      if (pathname !== "/properties" && pathname !== "/search") return;
      const next = filtersFromResultsUrl(pathname, search);
      isPopStateUpdateRef.current = true;
      setFilters(next);
      setMobileDraftFilters(next);
      setKeywordInput(next.q ?? "");
      setPrunedNotice(null);
      if (next.view === "map") {
        setShowMapView(true);
      } else {
        setShowMapView(false);
        setViewMode(next.view === "grid" ? "grid" : "list");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Local search bar inputs
  const [localityQuery, setLocalityQuery] = React.useState("");
  const [keywordInput, setKeywordInput] = React.useState(
    initialResult.appliedFilters.q ?? ""
  );

  // Mobile sheets: focused search sheet + staged filter drawer + compact sort sheet
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [mobileSortOpen, setMobileSortOpen] = React.useState(false);
  const [mobileDraftFilters, setMobileDraftFilters] =
    React.useState<AdvancedPropertySearchFilters>(initialResult.appliedFilters);

  const requestCounterRef = React.useRef(0);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const schemaAbortRef = React.useRef<AbortController | null>(null);
  const hasMountedRef = React.useRef(false);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      schemaAbortRef.current?.abort();
    };
  }, []);

  const currentUrl = React.useMemo(
    () => serializeAdvancedSearchUrl(filters),
    [filters]
  );

  // Execute live `/api/search/properties` when filters change client-side
  const fetchSearchResults = React.useCallback(
    async (targetFilters: AdvancedPropertySearchFilters, syncUrl = true) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const reqId = ++requestCounterRef.current;
      const qsUrl = serializeAdvancedSearchUrl(targetFilters, "");
      if (syncUrl && typeof window !== "undefined") {
        const nextHref = serializeAdvancedSearchUrl({
          ...targetFilters,
          view: activeViewRef.current,
        });
        const currentHref = `${window.location.pathname}${window.location.search}`;
        if (isPopStateUpdateRef.current) {
          isPopStateUpdateRef.current = false;
        } else if (nextHref !== currentHref) {
          window.history.pushState(null, "", nextHref);
        }
      }

      setLoading(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/search/properties${qsUrl}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const body = await res.json();
        if (reqId !== requestCounterRef.current) return;

        if (!res.ok) {
          setSearchError(
            body.message ??
              "We couldn't refresh property results for those parameters. Please retry or adjust your filters."
          );
          return;
        }

        const data = body as AdvancedPropertySearchResult & {
          warnings?: string[];
        };
        setItems(data.items);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
        setFilterSchema(data.filterSchema);
        setLocationScope(data.locationScope);
        setStatusMessage(data.statusMessage);
        setDbStatus(data.dbStatus);
        setValidationWarnings([
          ...(data.warnings ?? []),
          ...data.validationErrors,
        ]);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        if (reqId !== requestCounterRef.current) return;
        setSearchError(
          "Search request could not be completed due to a network interruption. Please try again."
        );
      } finally {
        if (reqId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  React.useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchSearchResults(filters);
    }, 150);
    return () => clearTimeout(timer);
  }, [filters, fetchSearchResults]);

  // Taxonomy switch helper: fetches updated filter schema and prunes incompatible fields cleanly
  const switchTaxonomyScope = async (patch: {
    purpose?: "buy" | "rent" | "lease";
    category?: string;
    type?: string | undefined;
  }) => {
    const nextPurpose = patch.purpose ?? filters.purpose;
    const nextType = "type" in patch ? patch.type : filters.type;
    // The type list shows homes until a category is chosen, so picking a type settles the category.
    const nextCategory =
      patch.category ?? filters.category ?? (nextType ? "residential" : undefined);

    const candidate: AdvancedPropertySearchFilters = {
      ...filters,
      purpose: nextPurpose,
      category: nextCategory,
      type: nextType,
      types: nextType ? [] : filters.types,
      page: 1,
    };

    setSchemaLoading(true);
    setSchemaError(null);
    try {
      schemaAbortRef.current?.abort();
      const schemaController = new AbortController();
      schemaAbortRef.current = schemaController;
      const schemaParams = new URLSearchParams();
      if (nextPurpose) schemaParams.set("purpose", nextPurpose);
      if (nextCategory) schemaParams.set("category", nextCategory);
      if (nextType) schemaParams.set("type", nextType);

      const res = await fetch(
        `/api/search/filters?${schemaParams.toString()}`,
        {
          cache: "no-store",
          signal: schemaController.signal,
        }
      );
      if (res.ok) {
        const nextSchema = (await res.json()) as ResolvedSearchFilterSchema;
        const { filters: cleaned, removedKeys } = pruneIncompatibleFilters(
          candidate,
          nextSchema
        );
        setFilterSchema(nextSchema);
        setFilters(cleaned);
        setMobileDraftFilters(cleaned);
        setPrunedNotice(
          removedKeys.length > 0
            ? `Updated filters for ${nextSchema.propertyTypeName ?? nextSchema.categoryName}. Cleared non-applicable criteria (${removedKeys.join(", ")}).`
            : null
        );
        return;
      }
      setSchemaError("Could not refresh category-specific filters. Showing last loaded controls.");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setSchemaError("Network interruption while updating category filters.");
    } finally {
      setSchemaLoading(false);
    }

    setFilters(candidate);
    setMobileDraftFilters(candidate);
    setPrunedNotice(null);
  };

  const activeCategoryObj =
    categories.find((c) => c.slug === (filters.category ?? "residential")) ??
    categories[0];

  const availablePurposesForSelection = React.useMemo(() => {
    const typeObj = activeCategoryObj?.propertyTypes?.find(
      (t) => t.slug === filters.type
    );
    const allowedCodes =
      typeObj?.allowedPurposes.map((p) => p.code) ??
      activeCategoryObj?.allowedPurposes.map((p) => p.code) ??
      purposes.map((p) => p.code);
    return purposes.filter((p) => allowedCodes.includes(p.code));
  }, [activeCategoryObj, filters.type, purposes]);

  // A link without a purpose lists sale, rent and lease together.
  const showsAllPurposes = !filters.purpose;

  const activeChips = React.useMemo(
    () => extractActiveFilterChips(filters, filterSchema, locationScope),
    [filters, filterSchema, locationScope]
  );

  /** Filters beyond the place itself: with none of these, an empty result means no inventory. */
  const narrowingChips = activeChips.filter(
    (chip) => !["state", "district", "region", "city", "locality"].includes(chip.key)
  );

  const mobileDraftCount = React.useMemo(
    () =>
      countActiveSearchFilters(mobileDraftFilters, filterSchema, locationScope),
    [mobileDraftFilters, filterSchema, locationScope]
  );

  const selectedCityOrRegionLabel = React.useMemo(() => {
    if (
      filters.localities.length > 0 &&
      (locationScope.canonicalCityName || filters.city)
    ) {
      return `${filters.localities.join(", ")}, ${locationScope.canonicalCityName ?? filters.city}`;
    }
    if (locationScope.canonicalCityName) return locationScope.canonicalCityName;
    if (locationScope.canonicalRegionName)
      return locationScope.canonicalRegionName;
    if (filters.city) return filters.city;
    if (filters.region) return filters.region.toUpperCase();
    if (filters.district && filters.state) {
      return `${filters.district} District, ${filters.state}`;
    }
    if (filters.state) return filters.state;
    return "India";
  }, [filters, locationScope]);

  const dynamicHeading = React.useMemo(() => {
    const cityKey = (
      locationScope.canonicalCitySlug ||
      filters.city ||
      filters.region ||
      ""
    ).toLowerCase();
    const locOverride = cityKey
      ? cmsContent?.locationHeadings?.[cityKey]
      : undefined;
    if (locOverride?.heading) {
      return locOverride.heading;
    }

    const typeObj = activeCategoryObj?.propertyTypes?.find(
      (t) => t.slug === filters.type
    );
    if (!cmsContent?.headingTemplate || cmsContent.headingTemplate === STOCK_HEADING_TEMPLATE) {
      return resultsHeading({
        purpose: filters.purpose,
        category: filters.category,
        categoryName: activeCategoryObj?.name,
        typeName: typeObj?.name,
        place: selectedCityOrRegionLabel,
      });
    }
    const typeLabel = typeObj?.name ?? (filters.category && activeCategoryObj?.name) ?? "Properties";
    return interpolateTemplate(cmsContent.headingTemplate, {
      purpose: filters.purpose === "rent" ? "Rent" : filters.purpose === "lease" ? "Commercial Lease" : filters.purpose === "buy" ? "Buy" : "",
      category: (filters.category && activeCategoryObj?.name) || "Properties",
      type: typeLabel,
      location: selectedCityOrRegionLabel,
    });
  }, [
    filters.purpose,
    filters.category,
    filters.type,
    filters.city,
    filters.region,
    locationScope.canonicalCitySlug,
    activeCategoryObj,
    selectedCityOrRegionLabel,
    cmsContent,
  ]);


  // Record meaningful searches in local browser recent history (privacy-safe)
  const searchSummaryLabel = React.useMemo(() => {
    const parts: string[] = [];
    if (selectedCityOrRegionLabel !== "India") {
      parts.push(selectedCityOrRegionLabel);
    }
    if (filters.bhk.length > 0) {
      parts.push(
        filters.bhk.map((n) => (n === 0 ? "Studio" : `${n} BHK`)).join("/")
      );
    }
    if (!showsAllPurposes) {
      parts.push(
        filters.purpose === "rent"
          ? "Rent"
          : filters.purpose === "lease"
            ? "Lease"
            : "Buy"
      );
    }
    return parts.join(" — ") || "All listings";
  }, [selectedCityOrRegionLabel, filters.bhk, filters.purpose, showsAllPurposes]);

  React.useEffect(() => {
    if (activeChips.length > 0 && !publicReadOnly) {
      recordRecentSearchEntry(currentUrl, searchSummaryLabel);
    }
  }, [currentUrl, searchSummaryLabel, activeChips.length, publicReadOnly]);

  const dynamicIntroText = React.useMemo(() => {
    const cityKey = (
      locationScope.canonicalCitySlug ||
      filters.city ||
      filters.region ||
      ""
    ).toLowerCase();
    const locOverride = cityKey
      ? cmsContent?.locationHeadings?.[cityKey]
      : undefined;
    if (locOverride?.description) return locOverride.description;
    const catKey = (filters.category || "residential").toLowerCase();
    const categoryDefaultDescriptions: Record<string, string> = {
      commercial:
        "Browse published office spaces, high-street retail shops, showrooms, and commercial buildings with clear carpet area, pricing, and lease disclosures.",
      industrial:
        "Browse published warehouses, industrial sheds, factories, and logistics hubs with built-up scale, road access, and infrastructure disclosures.",
      coworking:
        "Browse managed offices, private team cabins, dedicated desks, and meeting rooms with clear monthly pricing and lock-in disclosures.",
      "land-plots":
        "Browse residential plots, commercial plots, industrial land, and agricultural parcels with transparent area units, road width, and ownership disclosures.",
      "pg-coliving":
        "Browse PG accommodations and managed co-living spaces with clear occupancy and monthly tariff details.",
    };
    return (
      cmsContent?.categoryDescriptions?.[catKey] ||
      categoryDefaultDescriptions[catKey] ||
      cmsContent?.introText ||
      "Explore available homes, commercial spaces, and plots with structured specifications across India."
    );
  }, [
    filters.category,
    filters.city,
    filters.region,
    locationScope.canonicalCitySlug,
    cmsContent,
  ]);

  // Resolve canonical popular city slug case-insensitively so mixed-case URLs (?city=Noida) always match SelectItem
  const matchedPopularCitySlug = React.useMemo(() => {
    if (!filters.city) return null;
    const norm = filters.city.toLowerCase();
    const match = citiesAndRegions.find(
      (item) =>
        item.kind === "CITY" &&
        (item.slug.toLowerCase() === norm || item.name.toLowerCase() === norm)
    );
    return match?.slug ?? null;
  }, [filters.city, citiesAndRegions]);
  const selectedCityInPopularList = !filters.city || matchedPopularCitySlug !== null;

  const addLocalityChip = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (
      filters.localities.some((l) => l.toLowerCase() === trimmed.toLowerCase())
    ) {
      setLocalityQuery("");
      return;
    }
    setFilters((prev) => ({
      ...prev,
      localities: [...prev.localities, trimmed],
      bounds: undefined,
      page: 1,
    }));
    setLocalityQuery("");
  };

  const handleLocationSuggestionSelect = (
    suggestion: LocationSuggestionItem
  ) => {
    if (suggestion.kind === "SEARCH_REGION") {
      if (filters.localities.length > 0) {
        setPrunedNotice(
          `Updated search region to ${suggestion.locality} — cleared previous localities (${filters.localities.join(", ")}). Compatible filters preserved.`
        );
      }
      setFilters((prev) => ({
        ...prev,
        state: undefined,
        district: undefined,
        region: suggestion.slug ?? undefined,
        city: undefined,
        localities: [],
        bounds: undefined,
        page: 1,
      }));
      setLocalityQuery("");
      return;
    }

    if (suggestion.kind === "CITY") {
      if (filters.localities.length > 0) {
        setPrunedNotice(
          `Updated location to ${suggestion.city} — cleared previous localities (${filters.localities.join(", ")}). Compatible filters preserved.`
        );
      }
      setFilters((prev) => ({
        ...prev,
        state: undefined,
        district: undefined,
        region: undefined,
        city: suggestion.slug ?? suggestion.city,
        localities: [],
        bounds: undefined,
        page: 1,
      }));
      setLocalityQuery("");
      return;
    }

    if (suggestion.kind === "STATE") {
      if (filters.localities.length > 0) {
        setPrunedNotice(
          `Updated location to ${suggestion.state} — cleared previous localities (${filters.localities.join(", ")}). Compatible filters preserved.`
        );
      }
      setFilters((prev) => ({
        ...prev,
        state: suggestion.state,
        district: undefined,
        region: undefined,
        city: undefined,
        localities: [],
        bounds: undefined,
        page: 1,
      }));
      setLocalityQuery("");
      return;
    }

    if (suggestion.kind === "DISTRICT") {
      if (filters.localities.length > 0) {
        setPrunedNotice(
          `Updated location to ${suggestion.district ?? suggestion.city} — cleared previous localities (${filters.localities.join(", ")}). Compatible filters preserved.`
        );
      }
      setFilters((prev) => ({
        ...prev,
        state: suggestion.state,
        district: suggestion.district ?? suggestion.city,
        region: undefined,
        city: undefined,
        localities: [],
        bounds: undefined,
        page: 1,
      }));
      setLocalityQuery("");
      return;
    }

    if (suggestion.kind === "PROJECT") {
      setKeywordInput(suggestion.locality);
      setFilters((prev) => ({
        ...prev,
        state: undefined,
        district: undefined,
        region: undefined,
        city:
          suggestion.city && suggestion.city !== "India"
            ? suggestion.city
            : prev.city,
        q: suggestion.locality,
        bounds: undefined,
        page: 1,
      }));
      setLocalityQuery("");
      return;
    }

    // Locality or Sub-locality: allow multi-select within same city, reset cleanly when switching cities
    const sameCityNow =
      (filters.city &&
        filters.city.toLowerCase() === suggestion.city.toLowerCase()) ||
      (locationScope.canonicalCityName &&
        locationScope.canonicalCityName.toLowerCase() ===
          suggestion.city.toLowerCase());
    if (filters.localities.length > 0 && !sameCityNow) {
      setPrunedNotice(
        `Switched location to ${suggestion.city} — cleared previous localities (${filters.localities.join(", ")}). Compatible filters preserved.`
      );
    }
    setFilters((prev) => {
      const nextCity = suggestion.city;
      const sameCity =
        (prev.city &&
          prev.city.toLowerCase() === suggestion.city.toLowerCase()) ||
        (locationScope.canonicalCityName &&
          locationScope.canonicalCityName.toLowerCase() ===
            suggestion.city.toLowerCase());
      const existingLocs = sameCity ? prev.localities : [];
      const nextLocs = existingLocs.some(
        (l) => l.toLowerCase() === suggestion.locality.toLowerCase()
      )
        ? existingLocs
        : [...existingLocs, suggestion.locality];
      return {
        ...prev,
        state: undefined,
        district: undefined,
        region: undefined,
        city: nextCity,
        localities: nextLocs,
        bounds: undefined,
        page: 1,
      };
    });
    setLocalityQuery("");
  };

  const handleOpenMobileDrawer = (open: boolean) => {
    if (open) {
      setMobileSearchOpen(false);
      setMobileSortOpen(false);
      setMobileDraftFilters(filters);
    }
    setMobileSheetOpen(open);
  };

  const handleOpenMobileSearch = (open: boolean) => {
    if (open) {
      setMobileSheetOpen(false);
      setMobileSortOpen(false);
    }
    setMobileSearchOpen(open);
  };

  const handleOpenMobileSort = (open: boolean) => {
    if (open) {
      setMobileSearchOpen(false);
      setMobileSheetOpen(false);
    }
    setMobileSortOpen(open);
  };

  const handleCancelMobileFilters = () => {
    setMobileDraftFilters(filters);
    setMobileSheetOpen(false);
  };

  const applyMobileFilters = () => {
    setFilters({ ...mobileDraftFilters, page: 1 });
    setMobileSheetOpen(false);
  };

  const resetAllFilters = () => {
    const reset = clearAllSearchFilters(filters);
    setKeywordInput("");
    setLocalityQuery("");
    setFilters(reset);
    setMobileDraftFilters(reset);
    setPrunedNotice(null);
    setSearchError(null);
    setMobileSheetOpen(false);
  };

  const applyPreset = (preset: PublicSearchPresetDto) => {
    const base = clearAllSearchFilters(filters);
    const next: AdvancedPropertySearchFilters = {
      ...base,
      ...preset.filterParams,
      page: 1,
    };
    setKeywordInput(next.q ?? "");
    setFilters(next);
    setMobileDraftFilters(next);
    setPrunedNotice(null);
  };

  const handleRestoreLocalSearchUrl = (targetUrl: string) => {
    const [pathname = "/properties", query = ""] = targetUrl.split("?");
    const next = filtersFromResultsUrl(pathname, query);
    setKeywordInput(next.q ?? "");
    setFilters(next);
    setMobileDraftFilters(next);
    setPrunedNotice(null);
  };

  const handleApplyMapBounds = (nextBounds: MapGeoBounds) => {
    setFilters((prev) => ({
      ...prev,
      bounds: nextBounds,
      polygon: undefined,
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
      view: "map",
      page: 1,
    }));
  };

  const handleClearMapArea = () => {
    setFilters((prev) => ({
      ...prev,
      bounds: undefined,
      polygon: undefined,
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
      page: 1,
    }));
  };

  const handleApplyMapPolygon = (points: Array<{ lat: number; lng: number }>) => {
    setFilters((prev) => ({
      ...prev,
      polygon: points,
      bounds: undefined,
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
      view: "map",
      page: 1,
    }));
  };

  const handleApplyMapRadius = (radius: {
    lat: number;
    lng: number;
    radiusKm: number;
  }) => {
    setFilters((prev) => ({
      ...prev,
      lat: radius.lat,
      lng: radius.lng,
      radiusKm: radius.radiusKm,
      bounds: undefined,
      polygon: undefined,
      view: "map",
      page: 1,
    }));
  };

  const handlePageChange = (targetPage: number) => {
    setFilters((prev) => ({ ...prev, page: targetPage }));
    if (
      typeof window !== "undefined" &&
      resultsTopRef.current &&
      typeof resultsTopRef.current.scrollIntoView === "function"
    ) {
      resultsTopRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const launchMode = isPublicLaunchMode();

  const handleKeywordFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localityQuery.trim()) {
      addLocalityChip(localityQuery);
    }
    setFilters((prev) => ({
      ...prev,
      q: keywordInput.trim() || undefined,
      page: 1,
    }));
    setMobileSearchOpen(false);
  };

  const currentPurposeLabel =
    filters.purpose === "rent"
      ? "Rent"
      : filters.purpose === "lease"
        ? "Lease"
        : "Buy";

  const rangeStart =
    totalCount === 0 || items.length === 0
      ? 0
      : (filters.page - 1) * filters.pageSize + 1;
  const rangeEnd =
    totalCount === 0 || items.length === 0
      ? 0
      : Math.min(totalCount, rangeStart + items.length - 1);

  const renderUnifiedSearchFields = (idPrefix: string) => (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
      {/* City / Region Selector */}
      <div className="md:col-span-2">
        <Select
          value={
            filters.region
              ? `region:${filters.region}`
              : filters.city
                ? `city:${matchedPopularCitySlug ?? filters.city}`
                : "ALL_INDIA"
          }
          onValueChange={(value) => {
            if (filters.localities.length > 0) {
              const targetName =
                value === "ALL_INDIA"
                  ? "All India"
                  : citiesAndRegions.find(
                      (c) => c.slug === value.replace(/^(region|city):/, "")
                    )?.name ?? value.replace(/^(region|city):/, "");
              setPrunedNotice(
                `Updated location to ${targetName} — cleared previous localities (${filters.localities.join(", ")}). Compatible filters preserved.`
              );
            }
            if (value === "ALL_INDIA") {
              setFilters((prev) => ({
                ...prev,
                state: undefined,
                district: undefined,
                region: undefined,
                city: undefined,
                localities: [],
                bounds: undefined,
                page: 1,
              }));
            } else if (value.startsWith("region:")) {
              setFilters((prev) => ({
                ...prev,
                state: undefined,
                district: undefined,
                region: value.slice(7),
                city: undefined,
                localities: [],
                bounds: undefined,
                page: 1,
              }));
            } else if (value.startsWith("city:")) {
              setFilters((prev) => ({
                ...prev,
                state: undefined,
                district: undefined,
                region: undefined,
                city: value.slice(5),
                localities: [],
                bounds: undefined,
                page: 1,
              }));
            }
          }}
        >
          <SelectTrigger
            className="h-10 rounded-lg border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong sm:text-[13px]"
            aria-label="Select City or Region"
          >
            <div className="flex items-center gap-2 truncate">
              <MapPin
                className="h-4 w-4 shrink-0 text-slate-blue-700"
                aria-hidden="true"
              />
              <SelectValue placeholder="All India" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_INDIA">All India</SelectItem>
            {filters.city && !selectedCityInPopularList ? (
              <SelectItem value={`city:${filters.city}`}>
                {locationScope.canonicalCityName ?? filters.city}
              </SelectItem>
            ) : null}
            {citiesAndRegions.map((item) => (
              <SelectItem
                key={item.id}
                value={
                  item.kind === "SEARCH_REGION"
                    ? `region:${item.slug}`
                    : `city:${item.slug}`
                }
              >
                {item.name}
                {item.kind === "SEARCH_REGION" ? " (Region)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Pan-India Location / Locality / Project Autocomplete */}
      <div className="md:col-span-4">
        <LocationAutocomplete
          id={`${idPrefix}-location-input`}
          city={
            locationScope.canonicalCityName ?? filters.city ?? "ALL_INDIA"
          }
          value={localityQuery}
          onChange={setLocalityQuery}
          onSelectSuggestion={handleLocationSuggestionSelect}
          onRestoreRecentSearch={handleRestoreLocalSearchUrl}
          onBroadenToAllIndia={() =>
            setFilters((prev) => ({
              ...prev,
              state: undefined,
              district: undefined,
              region: undefined,
              city: undefined,
              localities: [],
              bounds: undefined,
              page: 1,
            }))
          }
          placeholder="Search city, locality, sector, or project..."
          inputClassName="h-10 rounded-lg border-border bg-surface text-sm text-foreground focus-visible:border-primary"
        />
      </div>

      {/* Property Subtype Selector */}
      <div className="md:col-span-3">
        <Select
          value={
            filters.type ??
            (filters.types.length === 1 ? filters.types[0] : "ALL_TYPES")
          }
          onValueChange={(value) =>
            void switchTaxonomyScope({
              type: value === "ALL_TYPES" ? undefined : value,
            })
          }
        >
          <SelectTrigger
            className="h-10 rounded-lg border-border bg-surface text-xs font-medium text-foreground hover:border-border-strong sm:text-[13px]"
            aria-label="Property subtype"
          >
            <div className="flex items-center gap-2 truncate">
              <Layers
                className="h-4 w-4 shrink-0 text-slate-blue-700"
                aria-hidden="true"
              />
              <SelectValue placeholder="All Property Types" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_TYPES">
              {filters.category ? `All ${activeCategoryObj?.name ?? "Property"} Types` : "All property types"}
            </SelectItem>
            {(activeCategoryObj?.propertyTypes ?? []).map((pt) => (
              <SelectItem key={pt.slug} value={pt.slug}>
                {pt.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Keyword Input + Search CTA */}
      <form
        className="flex gap-1.5 md:col-span-3"
        onSubmit={handleKeywordFormSubmit}
      >
        <Input
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
          placeholder="Keyword, RERA…"
          aria-label="Search keyword"
          className="h-10 rounded-lg border-border bg-surface text-xs text-foreground"
        />
        <Button
          type="submit"
          variant="primary"
          size="icon"
          disabled={loading}
          aria-busy={loading || undefined}
          className="h-10 w-10 shrink-0 rounded-lg shadow-subtle"
          aria-label="Apply search"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </form>
    </div>
  );

  return (
    <div
      className={cn(
        "min-h-screen bg-warm/25",
        comparedIds.length > 0 ? "pb-28" : "pb-16"
      )}
    >
      {/* Compact Search Refinement Toolbar (Aligned to 1280px Global Rail) */}
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] space-y-2 px-4 py-2 sm:px-6 lg:px-8">
          {/* Row 1: Single-line Purpose Switcher + Desktop Refinement Fields (2 compact rows on md tablet, unified inline on lg+) */}
          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
            <div
              role="tablist"
              aria-label="Listing purpose"
              className="inline-flex h-10 shrink-0 items-center rounded-lg border border-border bg-warm/70 p-0.5"
            >
              {purposes.map((purpose) => {
                const codeLower = purpose.code.toLowerCase() as
                  | "buy"
                  | "rent"
                  | "lease";
                const isSelected = showsAllPurposes
                  ? false
                  : (filters.purpose ?? "buy") === codeLower;
                const isAllowed = availablePurposesForSelection.some(
                  (p) => p.code === purpose.code
                );
                return (
                  <button
                    key={purpose.code}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    disabled={!isAllowed && !isSelected}
                    onClick={() =>
                      void switchTaxonomyScope({ purpose: codeLower })
                    }
                    className={cn(
                      "h-full rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3.5",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : isAllowed
                          ? "text-muted-foreground hover:text-foreground"
                          : "cursor-not-allowed text-muted-foreground/40"
                    )}
                  >
                    {purpose.name}
                  </button>
                );
              })}
            </div>

            {/* Mobile-First Full-Screen Search Overlay (< md) */}
            <MobileSearchOverlay
              open={mobileSearchOpen}
              onOpenChange={handleOpenMobileSearch}
              triggerLabel={selectedCityOrRegionLabel}
              purposes={purposes}
              activePurpose={showsAllPurposes ? undefined : (filters.purpose ?? "buy")}
              allowedPurposeCodes={availablePurposesForSelection.map(
                (p) => p.code
              )}
              onSwitchPurpose={(purpose) =>
                void switchTaxonomyScope({ purpose })
              }
              activeCityLabel={
                locationScope.canonicalCityName ?? filters.city ?? "ALL_INDIA"
              }
              selectedScopeSummary={
                filters.region
                  ? citiesAndRegions.find((c) => c.slug === filters.region)?.name ??
                    filters.region
                  : filters.city
                    ? locationScope.canonicalCityName ?? filters.city
                    : filters.district
                      ? [filters.district, filters.state].filter(Boolean).join(", ")
                      : filters.state ?? null
              }
              onClearScope={() =>
                setFilters((prev) => ({
                  ...prev,
                  state: undefined,
                  district: undefined,
                  region: undefined,
                  city: undefined,
                  localities: [],
                  bounds: undefined,
                  page: 1,
                }))
              }
              selectedLocalities={filters.localities}
              onRemoveLocality={(loc) =>
                setFilters((prev) => ({
                  ...prev,
                  localities: prev.localities.filter((item) => item !== loc),
                  page: 1,
                }))
              }
              localityQuery={localityQuery}
              onLocalityQueryChange={setLocalityQuery}
              onSelectSuggestion={handleLocationSuggestionSelect}
              onRestoreRecentSearch={handleRestoreLocalSearchUrl}
              onBroadenToAllIndia={() =>
                setFilters((prev) => ({
                  ...prev,
                  state: undefined,
                  district: undefined,
                  region: undefined,
                  city: undefined,
                  localities: [],
                  bounds: undefined,
                  page: 1,
                }))
              }
              keywordInput={keywordInput}
              onKeywordInputChange={setKeywordInput}
              onApplySearch={() => {
                if (localityQuery.trim()) {
                  addLocalityChip(localityQuery.trim());
                }
                setFilters((prev) => ({
                  ...prev,
                  q: keywordInput.trim() || undefined,
                  page: 1,
                }));
              }}
            />

            {/* Desktop Inline Search Fields (>= md; single 12-col row on tablet, unified inline with purpose tabs on lg+) */}
            <div className="hidden w-full min-w-0 md:block lg:w-auto lg:flex-1">
              {renderUnifiedSearchFields("desktop")}
            </div>
          </div>

          {/* Row 2: Compact Property Category Tabs + Quiet Quick Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                aria-pressed={!filters.category}
                onClick={() => {
                  if (filters.category) {
                    setFilters((prev) => ({
                      ...prev,
                      category: undefined,
                      type: undefined,
                      types: [],
                      page: 1,
                    }));
                  }
                }}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  !filters.category
                    ? "border-primary/35 bg-primary-subtle text-primary"
                    : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted/60"
                )}
              >
                All
              </button>
              {categories.map((cat) => {
                const isSelected = filters.category === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      void switchTaxonomyScope({
                        category: cat.slug,
                        type: undefined,
                      })
                    }
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-primary/35 bg-primary-subtle text-primary"
                        : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted/60"
                    )}
                  >
                    <TaxonomyIcon
                      name={cat.icon}
                      className={cn(
                        "h-3.5 w-3.5",
                        isSelected ? "text-primary" : "text-slate-blue-700"
                      )}
                    />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {(() => {
              const catSlug = (filters.category ?? "").trim().toLowerCase();
              const isNonResidentialCat =
                Boolean(catSlug) && catSlug !== "residential";

              if (isNonResidentialCat) {
                const contextualLinks = getContextualSearchQuickLinks(
                  catSlug,
                  filters.city
                );
                return (
                  <div className="hidden items-center gap-2 xl:flex">
                    <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      Quick:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {contextualLinks.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className="rounded-md px-2 py-1 text-xs font-medium text-slate-blue-700 transition-colors hover:bg-secondary-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }

              if (presets.length === 0) return null;
              return (
                <div className="hidden items-center gap-2 xl:flex">
                  <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Quick:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {presets.slice(0, 4).map((preset) => (
                      <button
                        key={preset.slug}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="rounded-md px-2 py-1 text-xs font-medium text-slate-blue-700 transition-colors hover:bg-secondary-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Selected Multi-Locality Chips (within active city) */}
          {filters.localities.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                Localities:
              </span>
              {filters.localities.map((loc) => (
                <Badge
                  key={loc}
                  variant="outline"
                  className="gap-1.5 rounded-md border-border bg-warm/70 py-0.5 pl-2.5 pr-1.5 text-xs font-medium text-foreground"
                >
                  <span>{loc}</span>
                  <button
                    type="button"
                    aria-label={`Remove locality ${loc}`}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        localities: prev.localities.filter(
                          (item) => item !== loc
                        ),
                        page: 1,
                      }))
                    }
                    className="rounded p-0.5 text-muted-foreground hover:bg-border/60 hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {filters.localities.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, localities: [], page: 1 }))
                  }
                  className="ml-1 text-xs font-semibold text-primary hover:underline"
                >
                  Clear localities
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Main Content Workspace (1280px Rail Aligned with Header & Footer) */}
      <div className="mx-auto max-w-[1280px] space-y-3 px-4 pt-3 sm:px-6 sm:pt-3.5 lg:px-8">
        {/* Compact Semantic Breadcrumbs + Contextual H1 Heading + Quiet Search Utilities */}
        <header className="space-y-1">
          <Breadcrumb>
            <BreadcrumbList className="text-xs">
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              {showsAllPurposes ? null : (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link
                        href={`/properties?purpose=${filters.purpose ?? "buy"}`}
                      >
                        {currentPurposeLabel}
                      </Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}
              {filters.category && activeCategoryObj ? (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    {selectedCityOrRegionLabel !== "India" ? (
                      <BreadcrumbLink asChild>
                        <Link
                          href={serializeAdvancedSearchUrl({
                            purpose: filters.purpose,
                            category: activeCategoryObj.slug,
                          })}
                        >
                          {activeCategoryObj.name}
                        </Link>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage>{activeCategoryObj.name}</BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </>
              ) : null}
              {selectedCityOrRegionLabel !== "India" ? (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="max-w-[200px] truncate sm:max-w-none">
                      {selectedCityOrRegionLabel}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </>
              ) : null}
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
            <div className="min-w-0 space-y-0.5">
              <h1 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-foreground sm:text-[26px] lg:text-[28px]">
                {dynamicHeading}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <p className="hidden max-w-3xl text-xs leading-relaxed text-muted-foreground sm:block sm:text-[13px]">
                  {dynamicIntroText}
                </p>
                {locationScope.matchedViaAlias ? (
                  <Badge
                    variant="outline"
                    className="gap-1 rounded-md border-border bg-warm/70 text-xs font-medium text-foreground"
                  >
                    <Compass
                      className="h-3 w-3 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <span>
                      Resolved &ldquo;{locationScope.matchedViaAlias}&rdquo; →{" "}
                      {selectedCityOrRegionLabel}
                    </span>
                  </Badge>
                ) : null}
                {locationScope.canonicalRegionName &&
                locationScope.regionCityNames.length > 0 ? (
                  <Badge
                    variant="outline"
                    className="rounded-md border-border bg-secondary-subtle text-xs font-medium text-slate-blue-700"
                  >
                    Includes: {locationScope.regionCityNames.join(", ")}
                  </Badge>
                ) : null}
              </div>
            </div>

            {/* Quiet Search Utility Actions (Desktop & Accessible on Tablet) */}
            <div className="hidden shrink-0 flex-wrap items-center gap-2 sm:flex">
              <SavedSearchAction
                currentUrl={currentUrl}
                searchLabel={searchSummaryLabel}
                onRestoreUrl={handleRestoreLocalSearchUrl}
              />
              {!launchMode ? (
                <SavedSearchesControl
                  isAuthenticated={isAuthenticated}
                  currentFilters={filters}
                  currentUrl={currentUrl}
                />
              ) : null}
            </div>
          </div>
        </header>

        {/* Mobile Sticky Filter, Sort & Map Toolbar (< lg) — Single Unified Mobile Bar */}
        <div className="sticky top-[var(--public-header-offset,68px)] z-20 flex items-center justify-between gap-1.5 rounded-xl border border-border bg-surface/95 p-1.5 shadow-card backdrop-blur-md sm:gap-2 sm:p-2 lg:hidden">
          <Sheet open={mobileSheetOpen} onOpenChange={handleOpenMobileDrawer}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 shrink-0 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:border-border-strong sm:px-3"
              >
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>Filters</span>
                {activeChips.length > 0 ? (
                  <Badge variant="default" className="h-5 px-1.5 text-xs tabular-nums">
                    {activeChips.length}
                  </Badge>
                ) : null}
              </Button>
            </SheetTrigger>

            <SheetContent
              side="bottom"
              className="flex h-[90dvh] flex-col rounded-t-2xl bg-surface p-0"
            >
              <SheetHeader className="min-h-[60px] border-b border-border bg-warm/70 px-5 py-3.5 text-left">
                <div className="flex items-center justify-between pr-8">
                  <SheetTitle className="font-display text-base font-bold text-foreground">
                    Filter {(filters.category && activeCategoryObj?.name) || "Properties"}
                  </SheetTitle>
                  {mobileDraftCount > 0 ? (
                    <Badge variant="default" className="text-xs tabular-nums">
                      {mobileDraftCount} selected
                    </Badge>
                  ) : null}
                </div>
                <SheetDescription className="text-xs">
                  Adjust your criteria below, then tap Apply Filters to update results.
                </SheetDescription>
              </SheetHeader>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <AdvancedFilterPanel
                  filters={mobileDraftFilters}
                  schema={filterSchema}
                  propertyTypes={activeCategoryObj?.propertyTypes ?? []}
                  idPrefix="mobile-filter"
                  loadingSchema={schemaLoading}
                  schemaError={schemaError}
                  onRetrySchema={() =>
                    void switchTaxonomyScope({
                      type: filters.type,
                    })
                  }
                  onChange={setMobileDraftFilters}
                />
              </div>

              <SheetFooter className="flex flex-row items-center justify-between gap-2 border-t border-border bg-surface px-4 pb-[max(0.875rem,var(--safe-bottom))] pt-3.5 shadow-card">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCancelMobileFilters}
                  className="h-11 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setMobileDraftFilters(clearAllSearchFilters(mobileDraftFilters))
                  }
                  className="h-11 gap-1 px-3 text-xs font-semibold text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear All</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={applyMobileFilters}
                  className="h-11 flex-1 text-xs font-semibold"
                >
                  Apply Filters
                  {mobileDraftCount > 0 ? ` (${mobileDraftCount})` : ""}
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <MobileSortSheet
            value={filters.sort}
            open={mobileSortOpen}
            onOpenChange={handleOpenMobileSort}
            onChange={(nextSort) =>
              setFilters((prev) => ({
                ...prev,
                sort: nextSort,
                page: 1,
              }))
            }
          />

          <Button
            type="button"
            variant={showMapView ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              handleSelectView(showMapView ? viewMode : "map");
              resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className={cn(
              "h-10 shrink-0 gap-1.5 rounded-lg px-3 text-xs font-semibold",
              !showMapView &&
                "border-border bg-surface text-foreground hover:border-primary/40 hover:bg-primary-subtle hover:text-primary"
            )}
            aria-label="Toggle map view"
            aria-pressed={showMapView}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Map</span>
          </Button>
        </div>

        {/* 2-Column Desktop Discovery Layout: Calm Sticky 272px Sidebar + Results Column */}
        <div
          ref={resultsTopRef}
          className="grid grid-cols-1 gap-6 lg:grid-cols-[272px_minmax(0,1fr)]"
        >
          {/* Desktop Sticky Calm Filter Sidebar (Single Unified Card) */}
          <aside aria-label="Property filters" className="hidden lg:block">
            <div className="sticky top-[calc(var(--public-header-offset,68px)+1rem)] max-h-[calc(100dvh-var(--public-header-offset,68px)-1.75rem)] overflow-y-auto rounded-xl border border-border bg-surface shadow-subtle">
              <div className="flex items-center justify-between border-b border-border bg-warm/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal
                    className="h-4 w-4 text-slate-blue-700"
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm font-bold text-foreground">
                    Filters
                  </span>
                  {activeChips.length > 0 ? (
                    <Badge
                      variant="default"
                      className="h-5 px-1.5 text-xs tabular-nums"
                    >
                      {activeChips.length}
                    </Badge>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  disabled={activeChips.length === 0}
                  className="text-xs font-semibold text-primary transition-colors hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
                >
                  Clear All
                </button>
              </div>

              <AdvancedFilterPanel
                filters={filters}
                schema={filterSchema}
                propertyTypes={activeCategoryObj?.propertyTypes ?? []}
                idPrefix="desktop-filter"
                loadingSchema={schemaLoading}
                schemaError={schemaError}
                onRetrySchema={() =>
                  void switchTaxonomyScope({
                    type: filters.type,
                  })
                }
                onChange={setFilters}
              />
            </div>
          </aside>

          {/* Main Results Column */}
          <div className="min-w-0 space-y-3.5">
            {/* Removable Active Filter Chips */}
            <ActiveFilterChips
              chips={activeChips}
              validationWarnings={validationWarnings}
              onRemoveChip={(chip) =>
                setFilters((prev) => clearFilterChip(prev, chip))
              }
              onClearAll={resetAllFilters}
            />

            {/* Taxonomy Pruning Notice */}
            {prunedNotice ? (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary-subtle/75 px-3.5 py-2 text-xs text-foreground"
              >
                <span>{prunedNotice}</span>
                <button
                  type="button"
                  onClick={() => setPrunedNotice(null)}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Dismiss notice"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {/* Cohesive Results Toolbar: Honest Count + View Switcher + Desktop Sort */}
            <PropertyResultsToolbar
              loading={loading}
              hasError={Boolean(searchError || dbStatus !== "connected")}
              totalCount={totalCount}
              totalPages={totalPages}
              rangeStart={rangeStart}
              rangeEnd={rangeEnd}
              locationLabel={selectedCityOrRegionLabel}
              viewMode={viewMode}
              showMapView={showMapView}
              sortValue={filters.sort}
              onSelectView={handleSelectView}
              onSortChange={(nextSort) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: nextSort,
                  page: 1,
                }))
              }
            />

            {/* Map view, loaded only when opened */}
            {showMapView ? (
              <LazySearchMapView
                filters={filters}
                onApplyBounds={handleApplyMapBounds}
                onApplyPolygon={handleApplyMapPolygon}
                onApplyRadius={handleApplyMapRadius}
                onClearArea={handleClearMapArea}
                onReturnToList={() => handleSelectView(viewMode)}
                onContactAdvertiser={(target) => setContactProperty(target)}
              />
            ) : null}


            {/* Results Body: Error State -> Loading Skeleton -> Live Results -> Honest Empty State */}
            {!showMapView ? (
              searchError || dbStatus !== "connected" ? (
                <ErrorState
                  title="Unable to load matching properties"
                  description={
                    searchError ??
                    statusMessage ??
                    "The property directory is temporarily unavailable. Please try again in a moment."
                  }
                  onRetry={() => void fetchSearchResults(filters, false)}
                  retryLabel="Retry Search"
                />
              ) : loading && items.length === 0 ? (
                <div
                  data-view-mode={viewMode}
                  role="status"
                  aria-live="polite"
                  aria-label="Refreshing property listings..."
                  className={cn(
                    viewMode === "list"
                      ? "flex flex-col gap-4"
                      : "grid grid-cols-1 gap-5 md:grid-cols-2"
                  )}
                >
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <PropertyCardSkeleton key={idx} variant={viewMode} />
                  ))}
                </div>
              ) : items.length > 0 ? (
                <>
                  <div
                    data-view-mode={viewMode}
                    aria-busy={loading}
                    onClickCapture={(event) => {
                      const target = event.target as HTMLElement | null;
                      const anchor = target?.closest?.('a[href^="/property/"]');
                      if (anchor && typeof window !== "undefined") {
                        saveResultsScrollPosition(
                          `${window.location.pathname}${window.location.search}`,
                          window.scrollY
                        );
                      }
                    }}
                    className={cn(
                      "transition-opacity duration-150",
                      loading && "pointer-events-none opacity-60",
                      viewMode === "list"
                        ? "flex flex-col gap-4"
                        : "grid grid-cols-1 gap-5 md:grid-cols-2"
                    )}
                  >
                    {items.map((property, idx) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        variant={viewMode}
                        priorityImage={idx === 0}
                        onContactAdvertiser={
                          property.status === "ACTIVE"
                            ? (target) => setContactProperty(target)
                            : undefined
                        }
                      />
                    ))}
                  </div>

                  {/* Scalable Server-Backed Pagination */}
                  <PropertyPagination
                    currentPage={filters.page}
                    totalPages={totalPages}
                    totalCount={totalCount}
                    pageSize={filters.pageSize}
                    rangeStart={rangeStart}
                    rangeEnd={rangeEnd}
                    loading={loading}
                    onPageChange={handlePageChange}
                    onPageSizeChange={(nextSize) =>
                      setFilters((prev) => ({
                        ...prev,
                        pageSize: nextSize,
                        page: 1,
                      }))
                    }
                  />
                </>
              ) : totalCount > 0 && filters.page > totalPages ? (
                <PropertyPagination
                  currentPage={filters.page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={filters.pageSize}
                  rangeStart={rangeStart}
                  rangeEnd={rangeEnd}
                  loading={loading}
                  onPageChange={handlePageChange}
                />
              ) : (
                <div className="space-y-4">
                  <EmptyState
                    badge={narrowingChips.length > 0 ? "No exact matches" : "No listings yet"}
                    title={
                      narrowingChips.length > 0
                        ? `Nothing in ${selectedCityOrRegionLabel} matches all of your filters`
                        : `No listings in ${selectedCityOrRegionLabel} yet`
                    }
                    description={
                      narrowingChips.length > 0
                        ? "Remove one or two filters above to see more."
                        : cmsContent?.emptyStateBody ||
                          "No one has published a matching property here yet. Try another place or category."
                    }
                    actions={
                      <div className="flex flex-wrap justify-center gap-2">
                        {activeChips.length > 0 ? (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={resetAllFilters}
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Clear Filters</span>
                          </Button>
                        ) : null}
                        {filters.minPrice !== undefined ||
                        filters.maxPrice !== undefined ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setFilters((prev) => ({
                                ...prev,
                                minPrice: undefined,
                                maxPrice: undefined,
                                page: 1,
                              }))
                            }
                          >
                            Reset Budget
                          </Button>
                        ) : null}
                        {filters.bounds ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleClearMapArea}
                          >
                            Clear Map Area
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant={activeChips.length === 0 ? "primary" : "outline"}
                          size="sm"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              type: undefined,
                              types: [],
                              state: undefined,
                              district: undefined,
                              region: undefined,
                              city: undefined,
                              localities: [],
                              bounds: undefined,
                              page: 1,
                            }))
                          }
                        >
                          Search all of India
                        </Button>
                      </div>
                    }
                  />

                  <SearchAlternatives
                    filters={filters}
                    place={selectedCityOrRegionLabel}
                    onApply={(next) => {
                      setKeywordInput("");
                      setFilters(next);
                    }}
                  />

                  {/* Isolated opt-in Demo Card Layout Preview (dev-only) */}
                  <DemoListingPreviewPanel viewMode={viewMode} />
                </div>
              )
            ) : null}

            {/* CMS Help & Search FAQs */}
            {cmsContent?.showHelpSection &&
            (cmsContent.faqs?.length || cmsContent.helpBody) ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                    <HelpCircle
                      className="h-4 w-4 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <span>
                      {cmsContent.helpTitle || "Search & Filtering Guide"}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-muted-foreground">
                  {cmsContent.helpBody ? <p>{cmsContent.helpBody}</p> : null}
                  {cmsContent.faqs && cmsContent.faqs.length > 0 ? (
                    <FAQAccordion
                      items={cmsContent.faqs.map((faq, idx) => ({
                        id: `search-faq-${idx}`,
                        question: faq.question,
                        answer: faq.answer,
                      }))}
                    />
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            {/* Subtle Secondary Financial Planning Tools Strip */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-warm/70 p-4 sm:flex-row sm:items-center sm:px-5">
              <div>
                <p className="text-xs font-bold text-foreground">
                  Plan Your Budget Before Enquiring
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Free anonymous calculators — no login or phone number required.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {filters.purpose === "rent" ||
                filters.purpose === "lease" ||
                (filters.category ?? "").toLowerCase().includes("pg") ? (
                  <Link
                    href="/resources/rental-yield-calculator"
                    className="rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground transition hover:border-slate-blue-400 hover:text-primary"
                  >
                    Rental Yield Calculator →
                  </Link>
                ) : (filters.category ?? "").toLowerCase().includes("plot") ||
                  (filters.category ?? "").toLowerCase().includes("land") ? (
                  <>
                    <Link
                      href="/resources/area-converter"
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground transition hover:border-slate-blue-400 hover:text-primary"
                    >
                      Land Area Converter →
                    </Link>
                    <Link
                      href="/resources/buying-cost-calculator"
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground transition hover:border-slate-blue-400 hover:text-primary"
                    >
                      Buying Cost Estimator →
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/resources/emi-calculator"
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground transition hover:border-slate-blue-400 hover:text-primary"
                    >
                      EMI Calculator →
                    </Link>
                    <Link
                      href="/resources/buying-cost-calculator"
                      className="rounded-lg border border-border bg-surface px-3 py-1.5 text-foreground transition hover:border-slate-blue-400 hover:text-primary"
                    >
                      Buying Cost &amp; Stamp Duty →
                    </Link>
                  </>
                )}
                <Link
                  href="/resources"
                  className="rounded-lg px-2 py-1.5 text-slate-blue-700 hover:text-primary hover:underline"
                >
                  All Tools
                </Link>
              </div>
            </div>

            {/* CMS Bottom Conversion CTA (Deep Slate surface + Burgundy Prime action) */}
            {cmsContent?.showCta !== false && cmsContent?.ctaTitle ? (
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-inverse p-6 text-inverse-foreground shadow-subtle sm:flex-row sm:items-center sm:p-7">
                <div className="space-y-1.5">
                  <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                    {cmsContent.ctaTitle}
                  </h2>
                  {cmsContent.ctaBody ? (
                    <p className="max-w-2xl text-xs leading-relaxed text-white/80 sm:text-sm">
                      {cmsContent.ctaBody}
                    </p>
                  ) : null}
                </div>
                <Button
                  asChild
                  variant="primary"
                  size="default"
                  className="shrink-0 gap-1.5 rounded-lg font-semibold"
                >
                  <Link
                    href={
                      launchMode &&
                      (!cmsContent.ctaButtonHref ||
                        cmsContent.ctaButtonHref === "/register")
                        ? "/post-property"
                        : cmsContent.ctaButtonHref || "/post-property"
                    }
                  >
                    <span>
                      {cmsContent.ctaButtonLabel || "Submit Property Details"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Anonymous Side-by-Side Property Comparison Tray */}

      {/* Real Database-Persisted Contact Advertiser Modal */}
      <CardContactAdvertiserModal
        property={contactProperty}
        open={Boolean(contactProperty)}
        onClose={() => setContactProperty(null)}
        viewerPrefill={isAuthenticated ? { isAuthenticated: true } : null}
      />
    </div>
  );
}
