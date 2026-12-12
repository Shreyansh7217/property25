"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  HelpCircle,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  SORT_OPTIONS_LIST,
  clearAllSearchFilters,
  clearFilterChip,
  countActiveSearchFilters,
  extractActiveFilterChips,
} from "@/components/search/filter-helpers";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import {
  CompareTray,
  MAX_COMPARE_PROPERTIES,
} from "@/components/search/property-compare";
import {
  toCompareTrayEntry,
  useCompareOptional,
} from "@/components/compare/compare-context";
import { SavedSearchesControl } from "@/components/search/saved-searches-control";
import {
  SavedSearchAction,
  recordRecentSearchEntry,
} from "@/components/search/share-and-recent-search";
import type { MapGeoBounds } from "@/components/search/search-map-view";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { DemoListingPreviewPanel } from "@/components/property/demo-listing-preview";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyCardSkeleton } from "@/components/ui/skeleton-patterns";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import {
  resolveCategoryImage,
  resolveCityImage,
} from "@/lib/constants/media-assets";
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
import {
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
  type AdvancedSortValue,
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
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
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
  initialSavedIds?: readonly string[];
  initialUrlWarnings?: readonly string[];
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

/**
 * property25 — UI-11 Ultimate Property Search & Discovery Workspace
 * - Shared public theme for surfaces, interactive states and inline feedback.
 * - Desktop: unified top search bar + sticky 288px contextual filter sidebar + List/Grid/Map views.
 * - Mobile-first: compact mobile search bar + Mobile Search Sheet + sticky Filters/Sort/View/Map toolbar
 *   + staged Apply/Cancel Mobile Filter Drawer with zero horizontal overflow.
 * - Lazy-loaded privacy-conscious Interactive Map View with clustering, previews & "Search This Area" bounds.
 * - Anonymous side-by-side Property Comparison Tray + Shareable/Recent Browser Search controls
 *   respecting all Public Launch Mode feature locks.
 */
export function AdvancedSearchWorkspace({
  initialResult,
  purposes,
  categories,
  citiesAndRegions,
  presets,
  cmsContent,
  isAuthenticated,
  initialSavedIds = [],
  initialUrlWarnings = [],
}: AdvancedSearchWorkspaceProps) {
  const publicReadOnly = usePublicReadOnly();
  const router = useRouter();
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

  // List is default on desktop for richer real estate scanability; persisted locally without refetch
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("list");
  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(RESULTS_VIEW_STORAGE_KEY);
      if (stored === "grid" || stored === "list") {
        setViewMode(stored);
      }
    } catch {
      // Ignore restricted storage access
    }
  }, []);

  const handleChangeViewMode = (mode: "grid" | "list") => {
    setViewMode(mode);
    setShowMapView(false);
    try {
      window.localStorage.setItem(RESULTS_VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write restrictions
    }
  };

  // Favorites synced with `/api/account/saved-properties` (when accounts enabled)
  const [savedIds, setSavedIds] = React.useState<string[]>([
    ...initialSavedIds,
  ]);
  const [favoriteError, setFavoriteError] = React.useState<string | null>(null);

  // Anonymous session property comparison synced with global CompareProvider (no login / no Buyer Dashboard unlocked)
  const globalCompare = useCompareOptional();
  const [comparedProperties, setComparedProperties] = React.useState<
    PropertySummary[]
  >([]);
  const comparedIds = React.useMemo(
    () =>
      globalCompare && globalCompare.items.length > 0 && comparedProperties.length === 0
        ? globalCompare.items.map((p) => p.id)
        : comparedProperties.map((p) => p.id),
    [comparedProperties, globalCompare]
  );

  // Sync any browser-stored selections from other pages into search results cards when matching items are visible
  React.useEffect(() => {
    if (!globalCompare || globalCompare.items.length === 0) return;
    setComparedProperties((prev) => {
      const merged = [...prev];
      const existing = new Set(prev.map((p) => p.id));
      for (const entry of globalCompare.items) {
        if (existing.has(entry.id) || merged.length >= MAX_COMPARE_PROPERTIES) continue;
        const foundInFeed = items.find((p) => p.id === entry.id);
        if (foundInFeed) {
          existing.add(foundInFeed.id);
          merged.push(foundInFeed);
        } else {
          existing.add(entry.id);
          merged.push({
            id: entry.id,
            slug: entry.slug,
            referenceCode: entry.id.slice(0, 8).toUpperCase(),
            title: entry.title,
            transactionType: entry.transactionType,
            listingPurposeCode: entry.listingPurposeCode ?? null,
            propertyType: "APARTMENT",
            status: "ACTIVE",
            price: entry.price,
            isPriceNegotiable: false,
            bedrooms: entry.bedrooms ?? null,
            possessionStatus: "READY_TO_MOVE",
            isVerified: false,
            isFeatured: false,
            isExclusive: false,
            listerName: "Verified Advertiser",
            listerType: "OWNER",
            location: {
              id: entry.id,
              slug: entry.slug,
              city: entry.city,
              state: "",
              locality: entry.locality,
            },
            media: entry.coverImageUrl
              ? [
                  {
                    id: `${entry.id}-cover`,
                    url: entry.coverImageUrl,
                    altText: entry.title,
                    isPrimary: true,
                  },
                ]
              : [],
          });
        }
      }
      return merged;
    });
  }, [globalCompare, items]);

  const handleToggleCompare = React.useCallback(
    (property: PropertySummary) => {
      globalCompare?.toggleCompare(toCompareTrayEntry(property));
      setComparedProperties((prev) => {
        if (prev.some((p) => p.id === property.id)) {
          return prev.filter((p) => p.id !== property.id);
        }
        if (prev.length >= MAX_COMPARE_PROPERTIES) return prev;
        return [...prev, property];
      });
    },
    [globalCompare]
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

  const hasGeocodedItems = React.useMemo(
    () =>
      Boolean(filters.bounds) ||
      Boolean(filters.polygon && filters.polygon.length >= 3) ||
      Boolean(filters.radiusKm) ||
      items.some(
        (p) =>
          typeof p.location.latitude === "number" &&
          typeof p.location.longitude === "number" &&
          Number.isFinite(p.location.latitude) &&
          Number.isFinite(p.location.longitude)
      ),
    [items, filters.bounds, filters.polygon, filters.radiusKm]
  );

  const isPopStateUpdateRef = React.useRef(false);

  // Sync browser Back/Forward cleanly
  React.useEffect(() => {
    const onPopState = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const raw: Record<string, string | string[]> = {};
      for (const k of new Set(urlParams.keys())) {
        const vals = urlParams.getAll(k);
        raw[k] = vals.length > 1 ? vals : (vals[0] ?? "");
      }
      const nextParsed = parseAdvancedSearchUrl(raw);
      isPopStateUpdateRef.current = true;
      setFilters(nextParsed.filters);
      setMobileDraftFilters(nextParsed.filters);
      setShowMapView(nextParsed.filters.view === "map");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Local search bar inputs
  const [localityQuery, setLocalityQuery] = React.useState("");
  const [keywordInput, setKeywordInput] = React.useState(
    initialResult.appliedFilters.q ?? ""
  );

  // Mobile sheets: focused search sheet + staged filter drawer
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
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
        const nextHref = `/properties${qsUrl}`;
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
    const nextPurpose = patch.purpose ?? filters.purpose ?? "buy";
    const nextCategory = patch.category ?? filters.category ?? "residential";
    const nextType = "type" in patch ? patch.type : filters.type;

    const candidate: AdvancedPropertySearchFilters = {
      ...filters,
      purpose: nextPurpose,
      category: nextCategory,
      type: nextType,
      types: nextType ? [] : filters.types,
      page: 1,
    };

    try {
      schemaAbortRef.current?.abort();
      const schemaController = new AbortController();
      schemaAbortRef.current = schemaController;
      const schemaParams = new URLSearchParams();
      schemaParams.set("purpose", nextPurpose);
      schemaParams.set("category", nextCategory);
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
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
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

  const activeChips = React.useMemo(
    () => extractActiveFilterChips(filters, filterSchema, locationScope),
    [filters, filterSchema, locationScope]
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

    const purposeLabel =
      filters.purpose === "rent"
        ? "Rent"
        : filters.purpose === "lease"
          ? "Commercial Lease"
          : "Buy";
    const typeObj = activeCategoryObj?.propertyTypes?.find(
      (t) => t.slug === filters.type
    );
    const typeLabel = typeObj?.name ?? activeCategoryObj?.name ?? "Properties";
    if (!cmsContent?.headingTemplate) {
      return `${purposeLabel} ${typeLabel} in ${selectedCityOrRegionLabel}`;
    }
    return interpolateTemplate(cmsContent.headingTemplate, {
      purpose: purposeLabel,
      category: activeCategoryObj?.name ?? "Properties",
      type: typeLabel,
      location: selectedCityOrRegionLabel,
    });
  }, [
    filters.purpose,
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
    parts.push(
      filters.purpose === "rent"
        ? "Rent"
        : filters.purpose === "lease"
          ? "Lease"
          : "Buy"
    );
    return parts.join(" — ");
  }, [selectedCityOrRegionLabel, filters.bhk, filters.purpose]);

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
    return (
      cmsContent?.categoryDescriptions?.[catKey] ||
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

  const contextVisualUrl = React.useMemo(() => {
    if (locationScope.canonicalCitySlug) {
      return resolveCityImage(locationScope.canonicalCitySlug);
    }
    return (
      cmsContent?.bannerImageUrl ||
      resolveCategoryImage(
        filters.category ?? "residential",
        filters.type ?? null
      )
    );
  }, [
    locationScope.canonicalCitySlug,
    cmsContent?.bannerImageUrl,
    filters.category,
    filters.type,
  ]);

  // Ensure any selected Pan-India city/town not in the top-20 popular list still displays in Select
  const selectedCityInPopularList = React.useMemo(() => {
    if (!filters.city) return true;
    const norm = filters.city.toLowerCase();
    return citiesAndRegions.some(
      (item) =>
        item.kind === "CITY" &&
        (item.slug.toLowerCase() === norm || item.name.toLowerCase() === norm)
    );
  }, [filters.city, citiesAndRegions]);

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
      setMobileDraftFilters(filters);
    }
    setMobileSheetOpen(open);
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
    const queryIdx = targetUrl.indexOf("?");
    const qs = queryIdx >= 0 ? targetUrl.slice(queryIdx + 1) : "";
    const urlParams = new URLSearchParams(qs);
    const raw: Record<string, string | string[]> = {};
    for (const k of new Set(urlParams.keys())) {
      const vals = urlParams.getAll(k);
      raw[k] = vals.length > 1 ? vals : (vals[0] ?? "");
    }
    const nextParsed = parseAdvancedSearchUrl(raw);
    setKeywordInput(nextParsed.filters.q ?? "");
    setFilters(nextParsed.filters);
    setMobileDraftFilters(nextParsed.filters);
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

  const handleClearMapBounds = () => {
    setFilters((prev) => ({
      ...prev,
      bounds: undefined,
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

  const handleClearMapPolygon = () => {
    setFilters((prev) => ({
      ...prev,
      polygon: undefined,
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

  const handleClearMapRadius = () => {
    setFilters((prev) => ({
      ...prev,
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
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

  const handleToggleSaveProperty = async (
    propertyId: string,
    nextSaved: boolean
  ) => {
    if (!isAuthenticated) {
      router.push(`/login?redirectTo=${encodeURIComponent(currentUrl)}`);
      return;
    }

    setFavoriteError(null);
    const snapshot = savedIds;
    setSavedIds((prev) =>
      nextSaved
        ? prev.includes(propertyId)
          ? prev
          : [...prev, propertyId]
        : prev.filter((id) => id !== propertyId)
    );

    try {
      const res = nextSaved
        ? await fetch("/api/account/saved-properties", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ propertyId }),
          })
        : await fetch(`/api/account/saved-properties/${propertyId}`, {
            method: "DELETE",
          });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.message ?? "Could not update saved property.");
      }
    } catch (err) {
      setSavedIds(snapshot);
      setFavoriteError(
        err instanceof Error ? err.message : "Could not update favorite status."
      );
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

  const renderUnifiedSearchFields = (idPrefix: string) => (
    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
      {/* City / Region Selector */}
      <div className="md:col-span-3">
        <Select
          value={
            filters.region
              ? `region:${filters.region}`
              : filters.city
                ? `city:${filters.city}`
                : "ALL_INDIA"
          }
          onValueChange={(value) => {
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
            className="h-11 rounded-xl border-input bg-section/60 text-sm font-semibold text-primary hover:border-slate-300"
            aria-label="Select City or Region"
          >
            <div className="flex items-center gap-2 truncate">
              <MapPin
                className="h-4 w-4 shrink-0 text-accent"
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
          placeholder="Search city, locality, sector, or project..."
          inputClassName="h-11 rounded-xl border-input bg-surface text-sm shadow-subtle focus-visible:border-accent"
        />
      </div>

      {/* Property Subtype Selector */}
      <div className="md:col-span-3">
        <Select
          value={filters.type ?? "ALL_TYPES"}
          onValueChange={(value) =>
            void switchTaxonomyScope({
              type: value === "ALL_TYPES" ? undefined : value,
            })
          }
        >
          <SelectTrigger
            className="h-11 rounded-xl border-input bg-surface text-sm font-medium text-primary hover:border-slate-300"
            aria-label="Property subtype"
          >
            <div className="flex items-center gap-2 truncate">
              <Layers
                className="h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <SelectValue placeholder="All Property Types" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL_TYPES">
              All {activeCategoryObj?.name ?? "Property"} Types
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
        className="flex gap-2 md:col-span-2"
        onSubmit={handleKeywordFormSubmit}
      >
        <Input
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
          placeholder="Project, RERA…"
          aria-label="Search keyword"
          className="h-11 rounded-xl border-input bg-surface text-xs"
        />
        <Button
          type="submit"
          variant="accent"
          size="icon"
          className="h-11 w-11 shrink-0 rounded-xl shadow-subtle"
          aria-label="Apply search"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  );

  return (
    <div
      className={cn(
        "min-h-screen bg-section",
        comparedProperties.length > 0 ? "pb-28" : "pb-16"
      )}
    >
      {/* Top Search & Taxonomy Header Bar */}
      <div className="border-b border-border bg-surface shadow-subtle">
        <div className="mx-auto max-w-[1440px] space-y-3 px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8">
          {/* Row 1: Purpose Segmented Control & Category Pills */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Listing purpose"
                className="inline-flex w-fit rounded-xl border border-border bg-section p-1"
              >
                {purposes.map((purpose) => {
                  const codeLower = purpose.code.toLowerCase() as
                    | "buy"
                    | "rent"
                    | "lease";
                  const isSelected = (filters.purpose ?? "buy") === codeLower;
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
                        "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4 sm:text-sm",
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-subtle"
                          : isAllowed
                            ? "text-muted-foreground hover:text-primary"
                            : "cursor-not-allowed text-muted-foreground/40"
                      )}
                    >
                      {purpose.name}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Compact Location & Search Sheet Trigger (< md) */}
              <Sheet open={mobileSearchOpen} onOpenChange={setMobileSearchOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    aria-label="Edit search location and keywords"
                    className="inline-flex h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-input bg-section/70 px-3 text-left text-xs font-semibold text-primary transition-colors hover:border-accent/50 md:hidden"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {selectedCityOrRegionLabel}
                      </span>
                    </span>
                    <Search
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </button>
                </SheetTrigger>
                <SheetContent
                  side="top"
                  className="max-h-[90dvh] overflow-y-auto rounded-b-2xl bg-surface px-4 pb-6 pt-5"
                >
                  <SheetHeader className="mb-4 text-left">
                    <SheetTitle className="font-display text-base font-bold text-foreground">
                      Search Location &amp; Property Type
                    </SheetTitle>
                    <SheetDescription className="text-xs">
                      Choose a city, locality, project, or keyword across India.
                    </SheetDescription>
                  </SheetHeader>
                  {renderUnifiedSearchFields("mobile-sheet")}
                </SheetContent>
              </Sheet>
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((cat) => {
                const isSelected =
                  (filters.category ?? "residential") === cat.slug;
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
                      "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-accent bg-accent-subtle text-accent"
                        : "border-border bg-surface text-primary/80 hover:border-slate-300 hover:bg-section hover:text-primary"
                    )}
                  >
                    <TaxonomyIcon name={cat.icon} className="h-3.5 w-3.5" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Desktop Unified Search Bar (>= md) */}
          <div className="hidden md:block">
            {renderUnifiedSearchFields("desktop")}
          </div>

          {/* Selected Multi-Locality Pills (within active city) */}
          {filters.localities.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Localities:
              </span>
              {filters.localities.map((loc) => (
                <Badge
                  key={loc}
                  variant="outline"
                  className="gap-1.5 rounded-full border-border bg-section py-1 pl-3 pr-2 text-xs font-medium text-primary"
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
                    className="rounded-full p-0.5 text-muted-foreground hover:bg-border/60 hover:text-primary"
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
                  className="ml-1 text-[11px] font-semibold text-accent hover:underline"
                >
                  Clear localities
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Quick Presets Bar */}
          {presets.length > 0 ? (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Quick Filters:
              </span>
              {presets.map((preset) => (
                <button
                  key={preset.slug}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-section/70 px-3 py-1 text-xs font-medium text-primary transition-colors hover:border-accent/40 hover:bg-accent-subtle hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Sparkles
                    className="h-3 w-3 text-accent"
                    aria-hidden="true"
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Main Content Workspace */}
      <div className="mx-auto max-w-[1440px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8">
        {/* Structured Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link href="/" className="transition-colors hover:text-accent">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/properties"
            className="transition-colors hover:text-accent"
          >
            Properties
          </Link>
          {activeCategoryObj ? (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-primary">
                {activeCategoryObj.name}
              </span>
            </>
          ) : null}
          {selectedCityOrRegionLabel !== "India" ? (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-primary">
                {selectedCityOrRegionLabel}
              </span>
            </>
          ) : null}
        </nav>

        {/* Contextual Editorial Results Header Banner */}
        {cmsContent?.showBanner !== false ? (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
            <div className="grid items-center md:grid-cols-12">
              <div className="space-y-2 p-4 sm:p-5 md:col-span-8 md:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-accent-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-accent">
                    {filterSchema.purposeCode} ·{" "}
                    {activeCategoryObj?.name ?? "Properties"}
                  </span>
                  {locationScope.matchedViaAlias ? (
                    <Badge
                      variant="outline"
                      className="gap-1 border-border bg-section text-[11px] font-medium text-primary"
                    >
                      <Compass
                        className="h-3 w-3 text-accent"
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
                    <Badge variant="secondary" className="text-[11px]">
                      Includes: {locationScope.regionCityNames.join(", ")}
                    </Badge>
                  ) : null}
                </div>

                <h1 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                  {dynamicHeading}
                </h1>
                <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {dynamicIntroText}
                </p>
              </div>

              <div className="hidden h-full md:col-span-4 md:block">
                <MarketplaceImage
                  src={contextVisualUrl}
                  alt={cmsContent?.bannerImageAlt || dynamicHeading}
                  aspectClassName="h-full min-h-[150px] w-full"
                  sizes="420px"
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* Mobile Sticky Filter, Sort & Map Toolbar (< lg) */}
        <div className="sticky top-[var(--public-header-offset,68px)] z-30 flex items-center justify-between gap-2 rounded-xl border border-border bg-surface/95 p-2 shadow-card backdrop-blur-md lg:hidden">
          <Sheet open={mobileSheetOpen} onOpenChange={handleOpenMobileDrawer}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 shrink-0 gap-1.5 border-border bg-surface px-3 text-xs font-semibold text-primary"
              >
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-accent"
                  aria-hidden="true"
                />
                <span>Filters</span>
                {activeChips.length > 0 ? (
                  <Badge variant="accent" className="h-5 px-1.5 text-[10px]">
                    {activeChips.length}
                  </Badge>
                ) : null}
              </Button>
            </SheetTrigger>

            <SheetContent
              side="bottom"
              className="flex h-[90dvh] flex-col rounded-t-2xl bg-surface p-0"
            >
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <div className="flex items-center justify-between pr-8">
                  <SheetTitle className="font-display text-base font-bold text-foreground">
                    Filter {activeCategoryObj?.name ?? "Properties"}
                  </SheetTitle>
                  {mobileDraftCount > 0 ? (
                    <Badge variant="accent" className="text-[11px]">
                      {mobileDraftCount} selected
                    </Badge>
                  ) : null}
                </div>
                <SheetDescription className="text-xs">
                  Adjust your criteria below, then tap Apply Filters to update results.
                </SheetDescription>
              </SheetHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                <AdvancedFilterPanel
                  filters={mobileDraftFilters}
                  schema={filterSchema}
                  onChange={setMobileDraftFilters}
                />
              </div>

              <SheetFooter className="flex flex-row items-center justify-between gap-2 border-t border-border bg-surface px-4 py-3.5 shadow-card">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCancelMobileFilters}
                  className="h-10 px-3 text-xs font-semibold text-muted-foreground hover:text-primary"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAllFilters}
                  className="h-10 gap-1 px-3 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear All</span>
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  onClick={applyMobileFilters}
                  className="h-10 flex-1 text-xs font-semibold"
                >
                  Apply Filters
                  {mobileDraftCount > 0 ? ` (${mobileDraftCount})` : ""}
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Select
            value={filters.sort}
            onValueChange={(v) =>
              setFilters((prev) => ({
                ...prev,
                sort: v as AdvancedSortValue,
                page: 1,
              }))
            }
          >
            <SelectTrigger
              className="h-10 min-w-0 flex-1 rounded-lg border-border bg-section/60 text-xs font-medium text-primary"
              aria-label="Sort results mobile"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS_LIST.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant={showMapView ? "accent" : "outline"}
            size="sm"
            onClick={() => setShowMapView((prev) => !prev)}
            className="h-10 shrink-0 gap-1 px-3 text-xs font-semibold"
            aria-label="Toggle map view"
            aria-pressed={showMapView}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Map</span>
          </Button>
        </div>

        {/* 2-Column Desktop Discovery Layout: Sticky 288px Sidebar + Spacious Results Column */}
        <div
          ref={resultsTopRef}
          className="grid grid-cols-1 gap-6 lg:grid-cols-[288px_minmax(0,1fr)]"
        >
          {/* Desktop Sticky Filter Sidebar */}
          <aside aria-label="Property filters" className="hidden lg:block">
            <div className="sticky top-[calc(var(--public-header-offset,68px)+1rem)] max-h-[calc(100dvh-var(--public-header-offset,68px)-1.75rem)] space-y-3 overflow-y-auto pr-1">
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 shadow-subtle">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal
                    className="h-4 w-4 text-accent"
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm font-bold text-primary">
                    Filters
                  </span>
                  {activeChips.length > 0 ? (
                    <Badge variant="accent" className="h-5 px-1.5 text-[10px]">
                      {activeChips.length}
                    </Badge>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetAllFilters}
                  disabled={activeChips.length === 0}
                  className="h-7 px-2 text-xs font-semibold text-muted-foreground hover:text-primary"
                >
                  Clear All
                </Button>
              </div>

              <AdvancedFilterPanel
                filters={filters}
                schema={filterSchema}
                onChange={setFilters}
              />
            </div>
          </aside>

          {/* Main Results Column */}
          <div className="min-w-0 space-y-4">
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
                className="flex items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent-subtle/70 px-4 py-2.5 text-xs text-primary"
              >
                <span>{prunedNotice}</span>
                <button
                  type="button"
                  onClick={() => setPrunedNotice(null)}
                  className="text-muted-foreground hover:text-primary"
                  aria-label="Dismiss notice"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            {/* Results Summary, Share/Recent, View Switcher (List / Grid / Map) & Sort Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-subtle">
              <div
                className="flex flex-wrap items-center gap-2"
                role="status"
                aria-live="polite"
              >
                {loading ? (
                  <Loader2
                    className="h-4 w-4 animate-spin text-accent"
                    aria-hidden="true"
                  />
                ) : null}
                <p className="font-display text-sm font-bold text-primary tabular-nums">
                  {totalCount} {totalCount === 1 ? "property" : "properties"}{" "}
                  found
                </p>
                {selectedCityOrRegionLabel !== "India" ? (
                  <span className="text-xs text-muted-foreground">
                    in{" "}
                    <strong className="font-semibold text-primary">
                      {selectedCityOrRegionLabel}
                    </strong>
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Shareable Search URL & Local Recent/Saved Searches (works anonymously) */}
                <SavedSearchAction
                  currentUrl={currentUrl}
                  searchLabel={searchSummaryLabel}
                  onRestoreUrl={handleRestoreLocalSearchUrl}
                />

                {/* Account-based Saved Searches (only when public accounts unlocked) */}
                {!launchMode ? (
                  <SavedSearchesControl
                    isAuthenticated={isAuthenticated}
                    currentFilters={filters}
                    currentUrl={currentUrl}
                  />
                ) : null}

                {/* List / Grid / Map View Switcher */}
                <div
                  role="group"
                  aria-label="Results view mode"
                  className="inline-flex rounded-lg border border-border bg-section p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={!showMapView && viewMode === "list"}
                    aria-label="List view"
                    onClick={() => handleChangeViewMode("list")}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      !showMapView && viewMode === "list"
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-muted-foreground hover:text-primary"
                    )}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">List</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={!showMapView && viewMode === "grid"}
                    aria-label="Grid view"
                    onClick={() => handleChangeViewMode("grid")}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      !showMapView && viewMode === "grid"
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-muted-foreground hover:text-primary"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Grid</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={showMapView}
                    aria-label="Map view"
                    onClick={() => setShowMapView((prev) => !prev)}
                    className={cn(
                      "hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex",
                      showMapView
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-muted-foreground hover:text-primary"
                    )}
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Map</span>
                  </button>
                </div>

                {/* Desktop Sort Dropdown */}
                <div className="hidden lg:block">
                  <Select
                    value={filters.sort}
                    onValueChange={(v) =>
                      setFilters((prev) => ({
                        ...prev,
                        sort: v as AdvancedSortValue,
                        page: 1,
                      }))
                    }
                  >
                    <SelectTrigger
                      className="h-9 w-[188px] rounded-lg border-border bg-surface text-xs font-semibold text-primary"
                      aria-label="Sort property results"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SORT_OPTIONS_LIST.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Interactive Map View (lazy-loaded for geocoded listings; synchronous honest fallback when 0 coordinates) */}
            {showMapView ? (
              hasGeocodedItems ? (
                <LazySearchMapView
                  items={items}
                  activeBounds={filters.bounds}
                  activePolygon={filters.polygon}
                  activeRadius={
                    filters.lat !== undefined &&
                    filters.lng !== undefined &&
                    filters.radiusKm !== undefined
                      ? {
                          lat: filters.lat,
                          lng: filters.lng,
                          radiusKm: filters.radiusKm,
                        }
                      : null
                  }
                  loading={loading}
                  onApplyBounds={handleApplyMapBounds}
                  onClearBounds={handleClearMapBounds}
                  onApplyPolygon={handleApplyMapPolygon}
                  onClearPolygon={handleClearMapPolygon}
                  onApplyRadius={handleApplyMapRadius}
                  onClearRadius={handleClearMapRadius}
                  onOpenMobileFilters={() => handleOpenMobileDrawer(true)}
                  onReturnToList={() => setShowMapView(false)}
                  onContactAdvertiser={(target) => setContactProperty(target)}
                  comparedIds={comparedIds}
                  onToggleCompare={handleToggleCompare}
                />
              ) : (
                <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
                  <div className="mx-auto max-w-lg space-y-3 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent-subtle text-accent">
                      <MapIcon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Interactive Map View Is Currently Unavailable
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      None of the current matching listings include published locality coordinates. Exact private property addresses remain protected — explore every listing in List or Grid view and narrow by city or locality above.
                    </p>
                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        onClick={() => setShowMapView(false)}
                      >
                        Return to Property Listings
                      </Button>
                    </div>
                  </div>
                </div>
              )
            ) : null}

            {favoriteError ? (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
              >
                <span>{favoriteError}</span>
                <button
                  type="button"
                  onClick={() => setFavoriteError(null)}
                  aria-label="Dismiss favorite error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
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
                    "gap-5",
                    viewMode === "list"
                      ? "flex flex-col"
                      : "grid grid-cols-1 md:grid-cols-2"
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
                    className={cn(
                      "gap-5 transition-opacity duration-150",
                      loading && "pointer-events-none opacity-60",
                      viewMode === "list"
                        ? "flex flex-col"
                        : "grid grid-cols-1 md:grid-cols-2"
                    )}
                  >
                    {items.map((property) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        variant={viewMode}
                        isSaved={savedIds.includes(property.id)}
                        isCompared={comparedIds.includes(property.id)}
                        compareDisabled={
                          comparedIds.length >= MAX_COMPARE_PROPERTIES
                        }
                        onToggleCompare={handleToggleCompare}
                        onToggleSave={
                          launchMode ? undefined : handleToggleSaveProperty
                        }
                        onContactAdvertiser={
                          property.status === "ACTIVE"
                            ? (target) => setContactProperty(target)
                            : undefined
                        }
                      />
                    ))}
                  </div>

                  {/* Scalable Server-Backed Pagination */}
                  {totalPages > 1 ? (
                    <nav
                      aria-label="Results pagination"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-subtle"
                    >
                      <p className="text-xs font-medium text-muted-foreground tabular-nums">
                        Page{" "}
                        <strong className="font-semibold text-primary">
                          {filters.page}
                        </strong>{" "}
                        of{" "}
                        <strong className="font-semibold text-primary">
                          {totalPages}
                        </strong>{" "}
                        · {totalCount} matching listings
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={filters.page <= 1 || loading}
                          onClick={() =>
                            handlePageChange(Math.max(1, filters.page - 1))
                          }
                          className="h-8 gap-1 px-2.5 text-xs"
                        >
                          <ChevronLeft
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Previous</span>
                        </Button>

                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                          .filter(
                            (p) =>
                              p === 1 ||
                              p === totalPages ||
                              Math.abs(p - filters.page) <= 1
                          )
                          .map((p, idx, arr) => {
                            const prevPage = arr[idx - 1];
                            return (
                              <React.Fragment key={p}>
                                {prevPage && p - prevPage > 1 ? (
                                  <span className="px-1.5 text-xs text-muted-foreground">
                                    …
                                  </span>
                                ) : null}
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={loading}
                                  variant={
                                    p === filters.page ? "accent" : "outline"
                                  }
                                  aria-current={
                                    p === filters.page ? "page" : undefined
                                  }
                                  onClick={() => handlePageChange(p)}
                                  className="h-8 min-w-[32px] px-2.5 text-xs font-semibold tabular-nums"
                                >
                                  {p}
                                </Button>
                              </React.Fragment>
                            );
                          })}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={filters.page >= totalPages || loading}
                          onClick={() =>
                            handlePageChange(
                              Math.min(totalPages, filters.page + 1)
                            )
                          }
                          className="h-8 gap-1 px-2.5 text-xs"
                        >
                          <span>Next</span>
                          <ChevronRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </nav>
                  ) : null}
                </>
              ) : (
                <div className="space-y-4">
                  <EmptyState
                    badge="No Matching Results"
                    title={
                      cmsContent?.emptyStateTitle ||
                      (selectedCityOrRegionLabel !== "India" &&
                      activeChips.length <= 2
                        ? `No properties match your filters in ${selectedCityOrRegionLabel}`
                        : "No properties match your current filters.")
                    }
                    description={
                      statusMessage ||
                      cmsContent?.emptyStateBody ||
                      "Adjust your budget, remove a restrictive filter, or explore other Indian cities and property categories."
                    }
                    actions={
                      <div className="flex flex-wrap justify-center gap-2">
                        {activeChips.length > 0 ? (
                          <Button
                            type="button"
                            variant="accent"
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
                            onClick={handleClearMapBounds}
                          >
                            Clear Map Area
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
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
                        >
                          Explore All India
                        </Button>
                      </div>
                    }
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
                      className="h-4 w-4 text-accent"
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

            {/* Subtle Secondary Financial Planning Tools Strip (UI-15 Phase 35) */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:flex-row sm:items-center sm:px-5">
              <div>
                <p className="text-xs font-bold text-primary">
                  Plan Your Budget Before Enquiring
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Free anonymous calculators — no login or phone number required.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {filters.purpose === "rent" ||
                filters.purpose === "lease" ||
                (filters.category ?? "").toLowerCase().includes("pg") ? (
                  <Link
                    href="/resources/rental-yield-calculator"
                    className="rounded-lg border border-border bg-section px-3 py-1.5 text-primary transition hover:border-accent hover:text-accent"
                  >
                    Rental Yield Calculator →
                  </Link>
                ) : (filters.category ?? "").toLowerCase().includes("plot") ||
                  (filters.category ?? "").toLowerCase().includes("land") ? (
                  <>
                    <Link
                      href="/resources/area-converter"
                      className="rounded-lg border border-border bg-section px-3 py-1.5 text-primary transition hover:border-accent hover:text-accent"
                    >
                      Land Area Converter →
                    </Link>
                    <Link
                      href="/resources/buying-cost-calculator"
                      className="rounded-lg border border-border bg-section px-3 py-1.5 text-primary transition hover:border-accent hover:text-accent"
                    >
                      Buying Cost Estimator →
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/resources/emi-calculator"
                      className="rounded-lg border border-border bg-section px-3 py-1.5 text-primary transition hover:border-accent hover:text-accent"
                    >
                      EMI Calculator →
                    </Link>
                    <Link
                      href="/resources/buying-cost-calculator"
                      className="rounded-lg border border-border bg-section px-3 py-1.5 text-primary transition hover:border-accent hover:text-accent"
                    >
                      Buying Cost &amp; Stamp Duty →
                    </Link>
                  </>
                )}
                <Link
                  href="/resources"
                  className="rounded-lg px-2 py-1.5 text-accent hover:underline"
                >
                  All Tools
                </Link>
              </div>
            </div>

            {/* CMS Bottom Conversion CTA */}
            {cmsContent?.showCta !== false && cmsContent?.ctaTitle ? (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/15 bg-primary p-6 text-primary-foreground shadow-elevated sm:flex-row sm:items-center sm:p-7">
                <div className="space-y-1.5">
                  <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                    {cmsContent.ctaTitle}
                  </h2>
                  {cmsContent.ctaBody ? (
                    <p className="max-w-2xl text-xs leading-relaxed text-slate-200 sm:text-sm">
                      {cmsContent.ctaBody}
                    </p>
                  ) : null}
                </div>
                <Button
                  asChild
                  variant="accent"
                  size="default"
                  className="shrink-0 gap-1.5 rounded-xl font-semibold"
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

      {/* Anonymous Side-by-Side Property Comparison Tray (Zero Buyer Dashboard Unlocked) */}
      <CompareTray
        items={comparedProperties}
        onRemove={(id) => {
          globalCompare?.removeCompare(id);
          setComparedProperties((prev) => prev.filter((p) => p.id !== id));
        }}
        onClear={() => {
          globalCompare?.clearCompare();
          setComparedProperties([]);
        }}
      />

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
