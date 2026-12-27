"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  HelpCircle,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  RefreshCw,
  Scale,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import {
  analyzeComparisonCompatibility,
  buildComparisonSections,
  filterComparisonSections,
  formatAskingPriceDisplay,
  MAX_COMPARE_PROPERTIES,
  MIN_COMPARE_PROPERTIES,
  type AreaUnit,
  type ComparablePropertyDto,
  type ComparisonCell,
  type ComparisonFilterMode,
  type ComparisonRow,
} from "@/lib/compare/comparison-engine";
import {
  toCompareTrayEntry,
  useCompareOptional,
} from "@/components/compare/compare-context";
import { AddReplacePropertyModal } from "@/components/compare/add-replace-property-modal";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { PropertySummary } from "@/types";

const LazyCompareLocationMap = dynamic(
  () =>
    import("@/components/compare/compare-location-map").then(
      (m) => m.CompareLocationMap
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-64 items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-xs text-muted-foreground"
      >
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        <span>Loading geographic comparison…</span>
      </div>
    ),
  }
);

export interface CompareWorkspaceProps {
  initialItems: readonly ComparablePropertyDto[];
  initialUnavailableIdentifiers: readonly string[];
  initialTruncatedCount?: number;
  initialDbStatus: "connected" | "unconfigured" | "unreachable";
  hadExplicitUrlIds: boolean;
  suggestedProperties: readonly PropertySummary[];
  faqs: ReadonlyArray<{ id: string; question: string; answer: string }>;
}

function comparableToSummaryForContact(
  item: ComparablePropertyDto
): PropertySummary {
  return {
    id: item.id,
    slug: item.slug,
    referenceCode: item.referenceCode,
    title: item.title,
    transactionType: item.transactionType,
    category: item.category,
    categoryName: item.categoryName,
    propertyType: item.propertyType,
    propertyTypeName: item.propertyTypeName,
    listingPurposeCode: item.listingPurposeCode,
    status: item.status,
    price: item.price,
    pricePerSqft: item.pricePerSqft,
    securityDeposit: item.securityDeposit,
    maintenanceMonthly: item.maintenanceMonthly,
    isPriceNegotiable: item.isPriceNegotiable,
    bedrooms: item.bedrooms,
    bathrooms: item.bathrooms,
    balconies: item.balconies,
    carpetAreaSqft: item.carpetAreaSqft,
    builtUpAreaSqft: item.builtUpAreaSqft,
    superBuiltUpAreaSqft: item.superBuiltUpAreaSqft,
    plotAreaSqft: item.plotAreaSqft,
    furnishingStatus: item.furnishingStatus,
    facing: item.facing,
    possessionStatus: item.possessionStatus,
    availableFrom: item.availableFrom,
    propertyAgeYears: item.propertyAgeYears,
    coveredParkingCount: item.coveredParkingCount,
    openParkingCount: item.openParkingCount,
    floorNumber: item.floorNumber,
    totalFloors: item.totalFloors,
    projectName: item.projectName,
    reraRegistrationNo: item.reraRegistrationNo,
    isVerified: item.isVerified,
    isFeatured: item.isFeatured,
    isExclusive: false,
    publishedAt: item.publishedAt,
    location: {
      id: item.id,
      slug: item.slug,
      city: item.location.city,
      state: item.location.state,
      locality: item.location.locality,
      subLocality: item.location.subLocality,
      pincode: item.location.pincode,
      latitude: item.location.latitude,
      longitude: item.location.longitude,
    },
    media: item.coverImageUrl
      ? [
          {
            id: `${item.id}-cover`,
            url: item.coverImageUrl,
            altText: item.coverImageAlt,
            isPrimary: true,
          },
        ]
      : [],
    amenities: item.amenities.map((a) => ({ code: a.code, name: a.name })),
    publicSpecs: item.publicSpecs,
    listerName: item.listerName,
    listerType: item.listerType,
  };
}

function renderCellContent(cell: ComparisonCell, isDiffHighlight: boolean) {
  if (cell.kind === "amenity_present") {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
        <CheckCircle2
          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
          aria-hidden="true"
        />
        <span>Confirmed Present</span>
      </div>
    );
  }
  if (cell.kind === "amenity_absent") {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <X className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
        <span>Confirmed Absent</span>
      </div>
    );
  }
  if (cell.kind === "amenity_unknown" || cell.kind === "unknown") {
    return (
      <div className="space-y-0.5">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Minus className="h-3 w-3 shrink-0 opacity-60" aria-hidden="true" />
          <span>{cell.display}</span>
        </span>
        {cell.subLabel ? (
          <p className="text-xs text-muted-foreground">{cell.subLabel}</p>
        ) : null}
      </div>
    );
  }
  if (cell.kind === "not_comparable") {
    return (
      <div className="space-y-0.5">
        <span className="text-xs font-medium text-amber-800">{cell.display}</span>
        {cell.subLabel ? (
          <p className="text-xs text-muted-foreground">{cell.subLabel}</p>
        ) : null}
      </div>
    );
  }
  return (
    <div className="space-y-0.5">
      <p
        className={cn(
          "tabular-nums",
          cell.kind === "price"
            ? "font-display text-sm font-bold text-primary"
            : isDiffHighlight
              ? "text-xs font-semibold text-primary"
              : "text-xs font-medium text-slate-800"
        )}
      >
        {cell.display}
      </p>
      {cell.subLabel ? (
        <p className="text-xs leading-snug text-muted-foreground">
          {cell.subLabel}
        </p>
      ) : null}
    </div>
  );
}

/**
 * property25 — UI-13 Complete Side-by-Side Property Comparison Workspace
 * - Supports 2–4 genuine published properties with server-validated URLs.
 * - Category-aware sections, Buy vs Rent separation, Area unit switcher, Amenities matrix,
 *   Show Differences Only / Show Similarities modes, Add/Replace modal, Share link,
 *   Geographic comparison, per-column Guest Enquiry, and Mobile Two-Property Focus Switcher.
 */
export function CompareWorkspace({
  initialItems,
  initialUnavailableIdentifiers,
  initialTruncatedCount = 0,
  initialDbStatus,
  hadExplicitUrlIds,
  suggestedProperties,
  faqs,
}: CompareWorkspaceProps) {
  const router = useRouter();
  const compareCtx = useCompareOptional();

  const [items, setItems] = React.useState<ComparablePropertyDto[]>([
    ...initialItems,
  ]);
  const [unavailableIds, setUnavailableIds] = React.useState<string[]>([
    ...initialUnavailableIdentifiers,
  ]);
  const [hydratingFromBrowser, setHydratingFromBrowser] = React.useState(false);
  const [refreshError, setRefreshError] = React.useState<string | null>(null);

  const [filterMode, setFilterMode] = React.useState<ComparisonFilterMode>("ALL");
  const [areaUnit, setAreaUnit] = React.useState<AreaUnit>("SQFT");
  const [copiedShare, setCopiedShare] = React.useState(false);
  const [shareFeedback, setShareFeedback] = React.useState<string | null>(null);

  // Add / Replace Modal state
  const [pickerState, setPickerState] = React.useState<{
    open: boolean;
    mode: "add" | "replace";
    replaceId: string | null;
    replaceTitle: string | null;
  }>({ open: false, mode: "add", replaceId: null, replaceTitle: null });

  // Direct Guest Enquiry Modal linked strictly to clicked column
  const [contactProperty, setContactProperty] =
    React.useState<PropertySummary | null>(null);

  // Mobile Two-Property Pair Selector (defaults to index 0 & 1)
  const [mobileLeftIdx, setMobileLeftIdx] = React.useState(0);
  const [mobileRightIdx, setMobileRightIdx] = React.useState(1);
  const mobileTouchStartX = React.useRef<number | null>(null);

  // Sync incoming server items when URL navigates
  React.useEffect(() => {
    setItems([...initialItems]);
    setUnavailableIds([...initialUnavailableIdentifiers]);
  }, [initialItems, initialUnavailableIdentifiers]);

  // Keep mobile pair indices valid whenever items length changes
  React.useEffect(() => {
    if (items.length < 2) {
      setMobileLeftIdx(0);
      setMobileRightIdx(0);
      return;
    }
    setMobileLeftIdx((prev) => Math.min(prev, items.length - 1));
    setMobileRightIdx((prev) => {
      const clamped = Math.min(prev, items.length - 1);
      return clamped === Math.min(mobileLeftIdx, items.length - 1)
        ? clamped === 0
          ? 1
          : 0
        : clamped;
    });
  }, [items.length, mobileLeftIdx]);

  // Sync validated server items into browser context OR hydrate from browser storage if /compare opened bare
  const hydratedOnceRef = React.useRef(false);
  React.useEffect(() => {
    if (!compareCtx) return;

    if (hadExplicitUrlIds) {
      compareCtx.syncFromServer(items.map(toCompareTrayEntry));
      return;
    }

    if (
      !hydratedOnceRef.current &&
      items.length === 0 &&
      compareCtx.items.length > 0
    ) {
      hydratedOnceRef.current = true;
      const storedTokens = compareCtx.items.map((i) => i.slug || i.id);
      setHydratingFromBrowser(true);
      fetch(
        `/api/properties/compare?ids=${encodeURIComponent(storedTokens.join(","))}`
      )
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("fetch failed"))))
        .then((data) => {
          const fetched: ComparablePropertyDto[] = Array.isArray(data?.items)
            ? data.items
            : [];
          const missing: string[] = Array.isArray(data?.unavailableIdentifiers)
            ? data.unavailableIdentifiers
            : [];
          setItems(fetched);
          setUnavailableIds(missing);
          compareCtx.syncFromServer(fetched.map(toCompareTrayEntry));
          if (fetched.length > 0) {
            const nextQuery = fetched
              .map((i) => encodeURIComponent(i.slug || i.id))
              .join(",");
            router.replace(`/compare?ids=${nextQuery}`, { scroll: false });
          }
        })
        .catch(() => {
          setRefreshError(
            "Unable to verify previously selected properties right now."
          );
        })
        .finally(() => {
          setHydratingFromBrowser(false);
        });
    }
  }, [compareCtx, hadExplicitUrlIds, items, router]);

  const navigateWithIdentifiers = React.useCallback(
    async (nextIdentifiers: string[]) => {
      const unique = Array.from(new Set(nextIdentifiers)).slice(
        0,
        MAX_COMPARE_PROPERTIES
      );
      if (unique.length === 0) {
        setItems([]);
        setUnavailableIds([]);
        compareCtx?.clearCompare();
        router.push("/compare");
        return;
      }

      setRefreshError(null);
      try {
        const res = await fetch(
          `/api/properties/compare?ids=${encodeURIComponent(unique.join(","))}`
        );
        if (res.ok) {
          const data = await res.json();
          const freshItems: ComparablePropertyDto[] = Array.isArray(data?.items)
            ? data.items
            : [];
          setItems(freshItems);
          setUnavailableIds(
            Array.isArray(data?.unavailableIdentifiers)
              ? data.unavailableIdentifiers
              : []
          );
          compareCtx?.syncFromServer(freshItems.map(toCompareTrayEntry));
          const canonicalTokens = freshItems.map((i) =>
            encodeURIComponent(i.slug || i.id)
          );
          router.replace(
            canonicalTokens.length > 0
              ? `/compare?ids=${canonicalTokens.join(",")}`
              : "/compare",
            { scroll: false }
          );
          return;
        }
      } catch {
        // Fallback to standard route navigation
      }
      router.push(
        `/compare?ids=${unique.map((t) => encodeURIComponent(t)).join(",")}`
      );
    },
    [compareCtx, router]
  );

  const handleRemoveProperty = (propertyId: string) => {
    const remaining = items
      .filter((i) => i.id !== propertyId)
      .map((i) => i.slug || i.id);
    void navigateWithIdentifiers(remaining);
  };

  const handleClearAll = () => {
    void navigateWithIdentifiers([]);
  };

  const handleSelectFromPicker = (identifier: string) => {
    setPickerState({ open: false, mode: "add", replaceId: null, replaceTitle: null });
    if (pickerState.mode === "replace" && pickerState.replaceId) {
      const updated = items.map((item) =>
        item.id === pickerState.replaceId ? identifier : item.slug || item.id
      );
      void navigateWithIdentifiers(updated);
    } else {
      const updated = [...items.map((i) => i.slug || i.id), identifier];
      void navigateWithIdentifiers(updated);
    }
  };

  const handleShareComparison = async () => {
    if (items.length < 2) return;
    const ids = items.map((i) => encodeURIComponent(i.slug || i.id)).join(",");
    const canonicalPath = `/compare?ids=${ids}`;
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${canonicalPath}`
        : canonicalPath;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: `Compare ${items.length} Properties — property25`,
          text: items.map((i) => i.title).join(" vs "),
          url: fullUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(fullUrl);
        setCopiedShare(true);
        setShareFeedback("Public comparison link copied to clipboard.");
        setTimeout(() => {
          setCopiedShare(false);
          setShareFeedback(null);
        }, 2800);
        return;
      }
      setShareFeedback(`Share URL: ${fullUrl}`);
    } catch {
      // User cancelled native share sheet
    }
  };

  const compatibility = React.useMemo(
    () => analyzeComparisonCompatibility(items),
    [items]
  );

  const allSections = React.useMemo(
    () => buildComparisonSections(items, { areaUnit }),
    [items, areaUnit]
  );

  const visibleSections = React.useMemo(
    () => filterComparisonSections(allSections, filterMode),
    [allSections, filterMode]
  );

  const canCompare = items.length >= MIN_COMPARE_PROPERTIES;
  const atLimit = items.length >= MAX_COMPARE_PROPERTIES;

  const cycleMobileRight = (dir: 1 | -1) => {
    if (items.length <= 2) return;
    let next = (mobileRightIdx + dir + items.length) % items.length;
    if (next === mobileLeftIdx) {
      next = (next + dir + items.length) % items.length;
    }
    setMobileRightIdx(next);
  };

  const handleMobileTouchStart = (e: React.TouchEvent) => {
    mobileTouchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleMobileTouchEnd = (e: React.TouchEvent) => {
    if (mobileTouchStartX.current === null || items.length <= 2) return;
    const endX = e.changedTouches[0]?.clientX ?? mobileTouchStartX.current;
    const delta = endX - mobileTouchStartX.current;
    mobileTouchStartX.current = null;
    if (Math.abs(delta) > 48) {
      cycleMobileRight(delta < 0 ? 1 : -1);
    }
  };

  const mobileLeftProp = items[mobileLeftIdx] ?? items[0];
  const mobileRightProp = items[mobileRightIdx] ?? items[1];

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1 border-accent/25 bg-accent/5 text-xs font-semibold text-accent">
                <Scale className="h-3 w-3" aria-hidden="true" />
                <span>Side-by-Side Analysis</span>
              </Badge>
              <Badge variant="secondary" className="text-xs font-semibold">
                {items.length} of {MAX_COMPARE_PROPERTIES} Selected
              </Badge>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Compare Properties
            </h1>
            <p className="text-sm text-muted-foreground">
              Explore prices, specifications and features side by side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={atLimit}
              onClick={() =>
                setPickerState({
                  open: true,
                  mode: "add",
                  replaceId: null,
                  replaceTitle: null,
                })
              }
              title={
                atLimit
                  ? `Maximum ${MAX_COMPARE_PROPERTIES} properties reached. Remove or replace one.`
                  : "Add another published property"
              }
              className="h-9 gap-1.5 bg-surface text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>
                {atLimit ? "Limit Reached (4/4)" : "Add Property"}
              </span>
            </Button>

            {canCompare ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShareComparison}
                className="h-9 gap-1.5 bg-surface text-xs font-semibold"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Share Comparison</span>
                  </>
                )}
              </Button>
            ) : null}

            {items.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All</span>
              </Button>
            ) : null}
          </div>
        </div>

        {shareFeedback ? (
          <p aria-live="polite" className="mt-2.5 text-xs font-medium text-accent">
            {shareFeedback}
          </p>
        ) : null}

        {/* Filter Mode + Area Unit Switcher (Only when >= 2 properties) */}
        {canCompare ? (
          <div className="mt-5 flex flex-col justify-between gap-3 border-t border-border/80 pt-4 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Comparison detail filter"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-section p-1"
            >
              {(
                [
                  { value: "ALL", label: "All Attributes" },
                  { value: "DIFFERENCES", label: "Show Differences Only" },
                  { value: "SIMILARITIES", label: "Show Similarities" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={filterMode === opt.value}
                  onClick={() => setFilterMode(opt.value)}
                  className={cn(
                    "min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                    filterMode === opt.value
                      ? "bg-primary text-white shadow-subtle"
                      : "text-slate-600 hover:text-primary"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Area Unit:
              </span>
              <div
                role="group"
                aria-label="Select area display unit"
                className="inline-flex items-center rounded-lg border border-border bg-section p-0.5"
              >
                {(
                  [
                    { value: "SQFT", label: "sq.ft." },
                    { value: "SQM", label: "sq.m." },
                    { value: "SQYD", label: "sq.yd." },
                  ] as const
                ).map((u) => (
                  <button
                    key={u.value}
                    type="button"
                    aria-pressed={areaUnit === u.value}
                    onClick={() => setAreaUnit(u.value)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-semibold transition",
                      areaUnit === u.value
                        ? "bg-surface text-primary shadow-subtle"
                        : "text-muted-foreground hover:text-primary"
                    )}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* Unavailable / Unpublished / Truncated / DB Error Notices */}
      {initialDbStatus === "unreachable" || refreshError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {refreshError ??
                "Property comparison service is temporarily unavailable."}
            </p>
            <p className="mt-0.5 opacity-90">
              Please refresh the page or try again in a moment.
            </p>
          </div>
        </div>
      ) : null}

      {unavailableIds.length > 0 ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-xs text-amber-950 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                {unavailableIds.length}{" "}
                {unavailableIds.length === 1
                  ? "selected listing is no longer available"
                  : "selected listings are no longer available"}
              </p>
              <p className="mt-0.5 text-amber-900/90">
                Unpublished, sold, rented, or removed properties are excluded from
                public comparison. Remaining active selections are preserved.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setUnavailableIds([])}
            className="w-fit shrink-0 border-amber-300 bg-white text-xs text-amber-950"
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      {initialTruncatedCount > 0 ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground"
        >
          <Info className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <span>
            Comparison is capped at {MAX_COMPARE_PROPERTIES} properties.{" "}
            {initialTruncatedCount} additional URL parameter(s) were omitted.
          </span>
        </div>
      ) : null}

      {/* Semantic Compatibility Notices (Buy vs Rent, Mixed Categories, Area Basis) */}
      {canCompare && compatibility.warnings.length > 0 ? (
        <div className="space-y-2.5">
          {compatibility.warnings.map((warn) => (
            <div
              key={warn.id}
              role="status"
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed",
                warn.severity === "warning"
                  ? "border-amber-300 bg-amber-50/75 text-amber-950"
                  : "border-border bg-surface text-slate-700"
              )}
            >
              {warn.severity === "warning" ? (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="font-semibold text-primary">{warn.title}</p>
                <p className="mt-0.5">{warn.description}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Hydration Loading State */}
      {hydratingFromBrowser ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-16 text-sm text-muted-foreground"
        >
          <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
          <span>Validating selected published properties…</span>
        </div>
      ) : items.length === 0 ? (
        /* EMPTY STATE (0 Properties) */
        <section className="space-y-6">
          <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle sm:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/20 bg-accent/5 text-accent">
              <GitCompareArrows className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-foreground sm:text-2xl">
              Start Comparing Properties
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Select 2 to 4 published properties to evaluate asking prices, carpet
              and plot areas, furnishing, floor levels, amenities, and locations
              side by side — no login required.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild variant="accent" size="sm" className="h-10 gap-1.5 px-5 font-semibold">
                <Link href="/properties">
                  <span>Explore Properties</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPickerState({
                    open: true,
                    mode: "add",
                    replaceId: null,
                    replaceTitle: null,
                  })
                }
                className="h-10 gap-1.5 bg-surface px-4"
              >
                <Plus className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Pick from Published Listings</span>
              </Button>
            </div>
          </div>

          {/* Quick-Pick Published Properties */}
          {suggestedProperties.length >= 2 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground">
                    Quick-Start Comparison from Live Listings
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Add any two published listings below to open a side-by-side matrix immediately.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {suggestedProperties.slice(0, 6).map((prop) => {
                  const cover = prop.media[0]?.url ?? null;
                  return (
                    <Card
                      key={prop.id}
                      className="flex flex-col justify-between overflow-hidden border-border bg-surface shadow-subtle"
                    >
                      <div className="flex items-start gap-3 p-4">
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-section">
                          {cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cover}
                              alt={prop.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <Building2 className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Badge variant="outline" className="text-xs">
                            {prop.transactionType}
                          </Badge>
                          <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-foreground">
                            {prop.title}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {prop.location.locality}, {prop.location.city}
                          </p>
                          <p className="mt-1 font-display text-sm font-bold text-accent">
                            {formatAskingPriceDisplay(prop)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-border/70 bg-section/50 px-4 py-2.5">
                        <Link
                          href={`/property/${prop.slug}`}
                          className="text-xs font-medium text-muted-foreground hover:text-primary"
                        >
                          View Details
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="accent"
                          onClick={() =>
                            void navigateWithIdentifiers([prop.slug || prop.id])
                          }
                          className="h-8 gap-1 text-xs font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to Compare</span>
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      ) : items.length === 1 ? (
        /* SINGLE PROPERTY PROMPT (Never render a misleading 1-column comparison table!) */
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="border-border bg-surface shadow-subtle lg:col-span-5">
            <CardHeader className="border-b border-border/70 pb-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="accent" className="text-xs">
                  1 Property Selected
                </Badge>
                <button
                  type="button"
                  onClick={() => handleRemoveProperty(items[0]!.id)}
                  className="text-xs font-semibold text-muted-foreground hover:text-destructive"
                >
                  Remove
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 p-5">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-section">
                {items[0]!.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={items[0]!.coverImageUrl}
                    alt={items[0]!.coverImageAlt}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <Building2 className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
              </div>
              <h2 className="font-display text-lg font-bold text-foreground">
                {items[0]!.title}
              </h2>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>
                  {items[0]!.location.locality}, {items[0]!.location.city}
                </span>
              </p>
              <p className="font-display text-xl font-bold text-primary">
                {formatAskingPriceDisplay(items[0]!)}
              </p>
              <Button asChild variant="outline" size="sm" className="w-full gap-1.5">
                <Link href={`/property/${items[0]!.slug}`}>
                  <span>View Property Details</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-dashed border-border bg-surface shadow-subtle lg:col-span-7">
            <CardContent className="flex h-full flex-col justify-between gap-5 p-6">
              <div className="space-y-2">
                <h2 className="font-display text-xl font-bold text-foreground">
                  Select at least 1 more property to compare
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Side-by-side comparison activates once 2 to 4 published properties
                  are selected. Pick a second listing below or browse search results.
                </p>
              </div>

              {suggestedProperties.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Suggested Published Listings
                  </p>
                  {suggestedProperties
                    .filter((p) => p.id !== items[0]!.id)
                    .slice(0, 3)
                    .map((prop) => (
                      <div
                        key={prop.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-section/60 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-primary">
                            {prop.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatAskingPriceDisplay(prop)} · {prop.location.locality},{" "}
                            {prop.location.city}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="accent"
                          onClick={() =>
                            void navigateWithIdentifiers([
                              items[0]!.slug || items[0]!.id,
                              prop.slug || prop.id,
                            ])
                          }
                          className="shrink-0 gap-1 text-xs font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Compare With This</span>
                        </Button>
                      </div>
                    ))}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={() =>
                    setPickerState({
                      open: true,
                      mode: "add",
                      replaceId: null,
                      replaceTitle: null,
                    })
                  }
                  className="gap-1.5"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Search Listings to Add</span>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/properties">
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to Search</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      ) : (
        /* ACTIVE COMPARISON WORKSPACE (2 to 4 Properties) */
        <>
          {/* Sticky Section Navigation */}
          {visibleSections.length > 1 ? (
            <nav
              aria-label="Comparison sections"
              className="sticky top-[var(--public-header-offset,68px)] z-30 -mx-4 border-y border-border bg-surface/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
            >
              <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto py-2.5">
                {visibleSections.map((section) => (
                  <a
                    key={section.id}
                    href={`#compare-section-${section.id}`}
                    className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-section hover:text-primary"
                  >
                    {section.title}
                  </a>
                ))}
                <a
                  href="#compare-section-map"
                  className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-section hover:text-primary"
                >
                  Map View
                </a>
              </div>
            </nav>
          ) : null}

          {/* DESKTOP & TABLET COMPARISON MATRIX */}
          <div className="hidden overflow-clip rounded-2xl border border-border bg-surface shadow-subtle md:block">
            <div className="overflow-x-auto lg:overflow-visible">
              <table className="w-full min-w-[740px] border-collapse text-left">
                {/* Sticky Property Header Columns */}
                <thead>
                  <tr className="border-b border-border bg-surface">
                    <th
                      scope="col"
                      className="sticky left-0 z-20 w-48 border-r border-border bg-section p-4 align-bottom lg:w-56"
                    >
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Selected Listings
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {filterMode === "DIFFERENCES"
                          ? "Highlighting measurable differences while preserving key context."
                          : filterMode === "SIMILARITIES"
                            ? "Showing confirmed identical attributes across all selected listings."
                            : "Evidence-based side-by-side specifications — no fabricated scores."}
                      </p>
                    </th>

                    {items.map((item) => (
                      <th
                        key={item.id}
                        scope="col"
                        className="min-w-[215px] max-w-[300px] border-r border-border/80 p-4 align-top last:border-r-0 lg:min-w-0"
                      >
                        <div className="flex h-full flex-col justify-between gap-3">
                          <div className="space-y-2.5">
                            {/* Cover Image + Remove/Replace overlay */}
                            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border/70 bg-section">
                              {item.coverImageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.coverImageUrl}
                                  alt={item.coverImageAlt}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                  <Building2 className="h-6 w-6 opacity-50" aria-hidden="true" />
                                </div>
                              )}
                              <div className="absolute right-2 top-2 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPickerState({
                                      open: true,
                                      mode: "replace",
                                      replaceId: item.id,
                                      replaceTitle: item.title,
                                    })
                                  }
                                  aria-label={`Replace ${item.title}`}
                                  title="Replace property"
                                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-surface/95 text-primary shadow-subtle transition hover:text-accent"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveProperty(item.id)}
                                  aria-label={`Remove ${item.title} from comparison`}
                                  title="Remove property"
                                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-surface/95 text-primary shadow-subtle transition hover:text-destructive"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {/* Badges */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="outline" className="text-xs font-semibold">
                                {item.transactionType}
                              </Badge>
                              {item.bedrooms ? (
                                <Badge variant="secondary" className="text-xs">
                                  {item.bedrooms} BHK
                                </Badge>
                              ) : null}
                            </div>

                            {/* Title & Location */}
                            <div>
                              <Link
                                href={`/property/${encodeURIComponent(item.slug)}`}
                                className="line-clamp-2 font-display text-sm font-bold leading-snug text-primary transition hover:text-accent hover:underline"
                              >
                                {item.title}
                              </Link>
                              <p className="mt-1 flex items-center gap-1 truncate text-xs font-normal text-muted-foreground">
                                <MapPin className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
                                <span className="truncate">
                                  {item.location.locality}, {item.location.city}
                                </span>
                              </p>
                            </div>

                            {/* Asking Price */}
                            <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                              {formatAskingPriceDisplay(item)}
                            </p>
                          </div>

                          {/* Column Action Buttons */}
                          <div className="flex flex-col gap-1.5 border-t border-border/70 pt-3">
                            <Button
                              asChild
                              size="sm"
                              variant="accent"
                              className="h-8 w-full gap-1 text-xs font-semibold"
                            >
                              <Link href={`/property/${encodeURIComponent(item.slug)}`}>
                                <span>View Property Details</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setContactProperty(comparableToSummaryForContact(item))
                              }
                              className="h-8 w-full gap-1.5 bg-surface text-xs font-semibold text-primary hover:border-accent hover:text-accent"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                              <span>Contact Advertiser</span>
                            </Button>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                  {/* Keeps each column's listing in view while the specifications scroll. */}
                  <tr aria-hidden="true" className="hidden lg:table-row">
                    <td className="sticky top-[calc(var(--public-header-offset,68px)+52px)] z-20 border-r border-border bg-section px-4 py-2 text-xs font-semibold text-muted-foreground shadow-[0_1px_0_0_hsl(var(--border))]">
                      Specification
                    </td>
                    {items.map((item) => (
                      <td
                        key={item.id}
                        className="sticky top-[calc(var(--public-header-offset,68px)+52px)] z-20 max-w-[300px] border-r border-border/80 bg-surface px-4 py-2 shadow-[0_1px_0_0_hsl(var(--border))] last:border-r-0"
                      >
                        <span className="block truncate text-xs font-semibold text-foreground">{item.title}</span>
                        <span className="block text-xs font-bold tabular-nums text-primary">{formatAskingPriceDisplay(item)}</span>
                      </td>
                    ))}
                  </tr>
                </thead>

                {/* Categorized Comparison Sections */}
                <tbody>
                  {visibleSections.length === 0 ? (
                    <tr>
                      <td
                        colSpan={items.length + 1}
                        className="p-10 text-center text-sm text-muted-foreground"
                      >
                        {filterMode === "SIMILARITIES"
                          ? "No confirmed identical attributes matched across all selected properties."
                          : "No differences detected for the selected filter."}
                      </td>
                    </tr>
                  ) : (
                    visibleSections.map((section) => (
                      <React.Fragment key={section.id}>
                        <tr
                          id={`compare-section-${section.id}`}
                          className="scroll-mt-32 border-y border-border bg-section"
                        >
                          <th
                            colSpan={items.length + 1}
                            scope="colgroup"
                            className="px-4 py-3"
                          >
                            <p className="font-display text-sm font-bold text-primary">
                              {section.title}
                            </p>
                            <p className="mt-0.5 text-xs font-normal text-muted-foreground">
                              {section.subtitle}
                            </p>
                          </th>
                        </tr>

                        {section.rows.map((row: ComparisonRow) => {
                          const isDiff = row.diffState === "DIFFERENT";
                          return (
                            <tr
                              key={row.id}
                              className={cn(
                                "border-b border-border/70 transition-colors hover:bg-section/40",
                                isDiff && filterMode === "DIFFERENCES" && "bg-secondary-subtle/60"
                              )}
                            >
                              <th
                                scope="row"
                                className="sticky left-0 z-10 border-r border-border bg-section px-4 py-3 align-top text-xs font-semibold text-primary"
                              >
                                <div className="flex items-start justify-between gap-1.5">
                                  <span>{row.label}</span>
                                  {isDiff ? (
                                    <span
                                      title="Values differ across selected listings"
                                      className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                                      aria-label="Differs"
                                    />
                                  ) : null}
                                </div>
                                {row.helpText ? (
                                  <p className="mt-1 text-xs font-normal leading-snug text-muted-foreground">
                                    {row.helpText}
                                  </p>
                                ) : null}
                              </th>

                              {row.cells.map((cell) => (
                                <td
                                  key={`${row.id}-${cell.propertyId}`}
                                  className="border-r border-border/60 px-4 py-3 align-top last:border-r-0"
                                >
                                  {renderCellContent(cell, isDiff)}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* MOBILE-FIRST TWO-PROPERTY FOCUS COMPARISON (320px–767px, Zero Horizontal Page Overflow) */}
          <div
            className="space-y-4 md:hidden"
            onTouchStart={handleMobileTouchStart}
            onTouchEnd={handleMobileTouchEnd}
          >
            {/* Mobile Pair Switcher Controls */}
            {items.length > 2 ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-subtle">
                <span className="font-semibold text-primary">
                  Comparing 2 of {items.length} properties
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => cycleMobileRight(-1)}
                    aria-label="Previous comparison property"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-section text-primary"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cycleMobileRight(1)}
                    aria-label="Next comparison property"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-section text-primary"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}

            {/* Two-Column Mobile Property Cards */}
            {mobileLeftProp && mobileRightProp ? (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      side: "left" as const,
                      prop: mobileLeftProp,
                      idx: mobileLeftIdx,
                      onChangeIdx: (val: number) => {
                        setMobileLeftIdx(val);
                        if (val === mobileRightIdx) {
                          setMobileRightIdx(val === 0 ? 1 : 0);
                        }
                      },
                    },
                    {
                      side: "right" as const,
                      prop: mobileRightProp,
                      idx: mobileRightIdx,
                      onChangeIdx: (val: number) => {
                        setMobileRightIdx(val);
                        if (val === mobileLeftIdx) {
                          setMobileLeftIdx(val === 0 ? 1 : 0);
                        }
                      },
                    },
                  ].map(({ side, prop, idx, onChangeIdx }) => (
                    <div
                      key={`${side}-${prop.id}`}
                      className="flex min-w-0 flex-col justify-between gap-2.5 rounded-2xl border border-border bg-surface p-3 shadow-subtle"
                    >
                      <div className="space-y-2">
                        {items.length > 2 ? (
                          <select
                            aria-label={`Choose ${side} property to compare`}
                            value={idx}
                            onChange={(e) => onChangeIdx(Number(e.target.value))}
                            className="h-8 w-full rounded-lg border border-border bg-section px-2 text-xs font-semibold text-primary"
                          >
                            {items.map((opt, optIdx) => (
                              <option key={opt.id} value={optIdx}>
                                #{optIdx + 1}: {opt.title.slice(0, 26)}
                              </option>
                            ))}
                          </select>
                        ) : null}

                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-section">
                          {prop.coverImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={prop.coverImageUrl}
                              alt={prop.coverImageAlt}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <Building2 className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveProperty(prop.id)}
                            aria-label={`Remove ${prop.title}`}
                            className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-surface/95 text-primary shadow-subtle"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        <Link
                          href={`/property/${encodeURIComponent(prop.slug)}`}
                          className="line-clamp-2 font-display text-xs font-bold leading-snug text-primary"
                        >
                          {prop.title}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {prop.location.locality}, {prop.location.city}
                        </p>
                        <p className="font-display text-sm font-extrabold text-primary tabular-nums">
                          {formatAskingPriceDisplay(prop)}
                        </p>
                      </div>

                      <div className="space-y-1.5 border-t border-border/70 pt-2">
                        <Button
                          asChild
                          size="sm"
                          variant="accent"
                          className="min-h-[36px] w-full text-xs font-semibold"
                        >
                          <Link href={`/property/${encodeURIComponent(prop.slug)}`}>
                            View Details
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setContactProperty(comparableToSummaryForContact(prop))
                          }
                          className="min-h-[36px] w-full bg-surface text-xs font-semibold"
                        >
                          Enquire
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Stacked Attribute Cards for Active Pair */}
                <div className="space-y-4">
                  {visibleSections.map((section) => (
                    <Card
                      key={section.id}
                      id={`compare-mobile-section-${section.id}`}
                      className="overflow-hidden border-border bg-surface shadow-subtle"
                    >
                      <CardHeader className="border-b border-border bg-section px-4 py-3">
                        <CardTitle className="font-display text-sm font-bold text-foreground">
                          {section.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="divide-y divide-border/70 p-0">
                        {section.rows.map((row) => {
                          const leftCell = row.cells.find(
                            (c) => c.propertyId === mobileLeftProp.id
                          );
                          const rightCell = row.cells.find(
                            (c) => c.propertyId === mobileRightProp.id
                          );
                          const isDiff = row.diffState === "DIFFERENT";

                          return (
                            <div
                              key={row.id}
                              className={cn(
                                "space-y-1.5 px-3.5 py-3",
                                isDiff && filterMode === "DIFFERENCES" && "bg-secondary-subtle/60"
                              )}
                            >
                              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                                {row.label}
                              </p>
                              <div className="grid grid-cols-2 gap-3 [overflow-wrap:anywhere]">
                                <div className="min-w-0">
                                  {leftCell
                                    ? renderCellContent(leftCell, isDiff)
                                    : null}
                                </div>
                                <div className="min-w-0 border-l border-border/60 pl-3">
                                  {rightCell
                                    ? renderCellContent(rightCell, isDiff)
                                    : null}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {/* Geographic Location Comparison */}
          <section id="compare-section-map" className="scroll-mt-32">
            <LazyCompareLocationMap items={items} />
          </section>
        </>
      )}

      {/* Helpful Comparison FAQs */}
      {faqs.length > 0 ? (
        <section aria-labelledby="compare-faq-heading" className="space-y-4 pt-2">
          <h2
            id="compare-faq-heading"
            className="flex items-center gap-2 font-display text-lg font-bold text-foreground"
          >
            <HelpCircle className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>Property Comparison Guidance</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {faqs.slice(0, 4).map((faq) => (
              <Card key={faq.id} className="border-border bg-surface shadow-subtle">
                <CardContent className="space-y-1.5 p-4">
                  <h3 className="font-display text-sm font-bold text-foreground">
                    {faq.question}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Add / Replace Property Picker Modal */}
      <AddReplacePropertyModal
        open={pickerState.open}
        mode={pickerState.mode}
        replacingTitle={pickerState.replaceTitle}
        selectedIds={items.map((i) => i.id)}
        suggestedProperties={suggestedProperties}
        shortlist={compareCtx?.shortlist ?? []}
        onClose={() =>
          setPickerState({
            open: false,
            mode: "add",
            replaceId: null,
            replaceTitle: null,
          })
        }
        onSelectProperty={handleSelectFromPicker}
      />

      {/* Per-Column Real Persisted Guest Enquiry Modal */}
      <CardContactAdvertiserModal
        property={contactProperty}
        open={Boolean(contactProperty)}
        onClose={() => setContactProperty(null)}
      />
    </div>
  );
}
