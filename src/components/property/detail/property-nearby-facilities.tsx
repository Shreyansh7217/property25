"use client";

import * as React from "react";
import {
  AlertCircle,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  Info,
  RefreshCw,
  ShoppingBag,
  TrainFront,
} from "lucide-react";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

type FilterCategoryKey = "ALL" | LocalityPoiItemDto["category"];

const CATEGORY_META: Record<
  LocalityPoiItemDto["category"],
  {
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  TRANSIT: { label: "Transport", icon: TrainFront },
  SCHOOL: { label: "Schools", icon: GraduationCap },
  HOSPITAL: { label: "Hospitals", icon: HeartPulse },
  SHOPPING_PARK: { label: "Shopping & Parks", icon: ShoppingBag },
};

function formatDistanceBasis(basis: LocalityPoiItemDto["distanceBasis"]): string {
  if (basis === "ROAD") return "Road distance";
  if (basis === "WALKING") return "Walking distance";
  return "Straight-line";
}

export interface NearbyFacilitiesSectionProps {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  hasCoordinates: boolean;
  localityName: string;
  cityName: string;
  /** Optional preloaded facilities (useful for SSR hydration or deterministic tests). */
  initialPois?: readonly LocalityPoiItemDto[];
  initialProviderStatus?: "CONFIGURED" | "UNCONFIGURED" | "PROVIDER_ERROR";
  /** Allows immediate fetch even when IntersectionObserver is unavailable (e.g., isolated tests). */
  autoFetch?: boolean;
  selectedPoiId?: string | null;
  onSelectPoi?: (poiId: string) => void;
  onPoisLoaded?: (pois: readonly LocalityPoiItemDto[]) => void;
}

/**
 * Lazy-loaded Nearby Facilities Explorer connected directly to `/api/maps/nearby`.
 * - Strictly displays verified places returned by configured providers / cached datasets.
 * - Never fabricates stations, schools, hospitals, distances, or commute times.
 * - Explicitly distinguishes straight-line vs road/walking distance.
 * - Synchronizes category filter & active row selection bidirectionally with `PropertyDetailMap`.
 */
export function NearbyFacilitiesSection({
  latitude,
  longitude,
  hasCoordinates,
  localityName,
  cityName,
  initialPois,
  initialProviderStatus,
  autoFetch = false,
  selectedPoiId = null,
  onSelectPoi,
  onPoisLoaded,
}: NearbyFacilitiesSectionProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [pois, setPois] = React.useState<readonly LocalityPoiItemDto[]>(initialPois ?? []);
  const [providerStatus, setProviderStatus] = React.useState<
    "IDLE" | "LOADING" | "CONFIGURED" | "UNCONFIGURED" | "PROVIDER_ERROR"
  >(initialProviderStatus ?? (initialPois ? "CONFIGURED" : "IDLE"));
  const [sourceNotice, setSourceNotice] = React.useState<string | null>(null);
  const [activeCategory, setActiveCategory] = React.useState<FilterCategoryKey>("ALL");
  const [fetchNonce, setFetchNonce] = React.useState(0);

  const canFetch =
    hasCoordinates &&
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  React.useEffect(() => {
    if (initialPois) {
      onPoisLoaded?.(initialPois);
      return;
    }
    if (!canFetch || typeof window === "undefined") return;

    let cancelled = false;
    let triggered = false;

    const loadPois = async () => {
      if (triggered || cancelled) return;
      triggered = true;
      setProviderStatus("LOADING");
      try {
        const res = await fetch(
          `/api/maps/nearby?lat=${encodeURIComponent(String(latitude))}&lng=${encodeURIComponent(String(longitude))}&radiusKm=3`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const payload = (await res.json()) as {
          providerStatus?: "CONFIGURED" | "UNCONFIGURED" | "PROVIDER_ERROR";
          sourceNotice?: string;
          items?: LocalityPoiItemDto[];
        };
        if (cancelled) return;
        const nextItems = Array.isArray(payload.items) ? payload.items : [];
        setPois(nextItems);
        setSourceNotice(payload.sourceNotice ?? null);
        setProviderStatus(payload.providerStatus ?? "UNCONFIGURED");
        onPoisLoaded?.(nextItems);
      } catch {
        if (cancelled) return;
        setProviderStatus("PROVIDER_ERROR");
        setSourceNotice(
          "Nearby facilities could not be loaded right now. You can retry without leaving this page."
        );
      }
    };

    if (fetchNonce > 0 || autoFetch) {
      void loadPois();
      return () => {
        cancelled = true;
      };
    }

    if (typeof IntersectionObserver === "undefined") {
      return () => {
        cancelled = true;
      };
    }

    const node = containerRef.current;
    if (!node) {
      return () => {
        cancelled = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void loadPois();
        }
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(node);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [canFetch, latitude, longitude, fetchNonce, autoFetch, initialPois, onPoisLoaded]);

  const availableCategories = React.useMemo(() => {
    const present = new Set<LocalityPoiItemDto["category"]>();
    for (const poi of pois) {
      present.add(poi.category);
    }
    return (Object.keys(CATEGORY_META) as Array<LocalityPoiItemDto["category"]>).filter(
      (key) => present.has(key)
    );
  }, [pois]);

  const filteredPois = React.useMemo(() => {
    if (activeCategory === "ALL") return pois;
    return pois.filter((p) => p.category === activeCategory);
  }, [pois, activeCategory]);

  if (!canFetch && !initialPois) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-testid="nearby-facilities-section"
      className="space-y-3.5 border-t border-border/80 pt-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-foreground">
            Nearby Facilities &amp; Connectivity
          </h3>
          <p className="text-xs text-muted-foreground">
            Verified landmarks around {localityName}, {cityName}
          </p>
        </div>
        {pois.length > 0 ? (
          <span className="text-[11px] font-medium text-slate-blue-700 tabular-nums">
            {filteredPois.length} of {pois.length} verified places
          </span>
        ) : null}
      </div>

      {/* Manual Trigger Fallback when IntersectionObserver is unavailable */}
      {providerStatus === "IDLE" ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/75 bg-warm/30 px-4 py-3 text-xs text-muted-foreground">
          <span>Check verified schools, hospitals, and transit stations near {localityName}.</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFetchNonce((n) => n + 1)}
            className="shrink-0 border-border bg-surface text-xs font-semibold text-foreground hover:bg-warm/60"
          >
            Load Nearby Places
          </Button>
        </div>
      ) : null}

      {/* Section Loading State */}
      {providerStatus === "LOADING" ? (
        <div
          role="status"
          aria-label="Loading nearby facilities"
          className="space-y-2.5"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 border-b border-border/60 py-2.5"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      ) : null}

      {/* Provider Error Recovery State */}
      {providerStatus === "PROVIDER_ERROR" ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-warm/40 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              {sourceNotice ||
                "Nearby facilities service is temporarily unavailable. Property details remain unaffected."}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFetchNonce((n) => n + 1)}
            className="w-fit shrink-0 gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:bg-warm/60"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* Verified Nearby Facilities with Category Filters */}
      {providerStatus === "CONFIGURED" && pois.length > 0 ? (
        <div className="space-y-3">
          {availableCategories.length > 1 ? (
            <div
              role="tablist"
              aria-label="Filter nearby facilities by category"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === "ALL"}
                onClick={() => setActiveCategory("ALL")}
                className={cn(
                  "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  activeCategory === "ALL"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:bg-warm/60"
                )}
              >
                <span>All</span>
                <span className="text-[11px] opacity-80 tabular-nums">
                  ({pois.length})
                </span>
              </button>

              {availableCategories.map((catKey) => {
                const meta = CATEGORY_META[catKey];
                const Icon = meta.icon;
                const count = pois.filter((p) => p.category === catKey).length;
                const isSelected = activeCategory === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveCategory(catKey)}
                    className={cn(
                      "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-foreground hover:bg-warm/60"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{meta.label}</span>
                    <span className="text-[11px] opacity-80 tabular-nums">({count})</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <ul className="divide-y divide-border/70 border-t border-border/80">
            {filteredPois.map((poi) => {
              const meta = CATEGORY_META[poi.category];
              const Icon = meta.icon;
              const isSelected = selectedPoiId === poi.id;
              return (
                <li
                  key={poi.id}
                  className={cn(
                    "flex min-h-[54px] items-center justify-between gap-3 px-2 py-2.5 transition-colors duration-fast",
                    isSelected ? "rounded-lg bg-warm/65" : "hover:bg-warm/35"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPoi?.(poi.id)}
                    aria-pressed={isSelected}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-slate-blue-700"
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {poi.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {poi.subCategory}
                        {poi.operationalStatus
                          ? ` · ${poi.operationalStatus.replaceAll("_", " ")}`
                          : ""}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2.5 text-right">
                    {poi.distanceKm != null ? (
                      <div className="tabular-nums">
                        <p className="text-xs font-bold text-foreground">
                          {poi.distanceKm.toFixed(1)} km
                        </p>
                        <p className="text-[10.5px] text-slate-blue-700">
                          {formatDistanceBasis(poi.distanceBasis)}
                        </p>
                      </div>
                    ) : null}

                    {poi.latitude != null && poi.longitude != null ? (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(
                          String(poi.latitude)
                        )}&mlon=${encodeURIComponent(String(poi.longitude))}#map=16/${encodeURIComponent(
                          String(poi.latitude)
                        )}/${encodeURIComponent(String(poi.longitude))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Directions to ${poi.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:border-border-strong hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="text-[11px] text-muted-foreground">
            Distances are calculated straight-line (geodesic) unless a routing provider specifies
            road or walking distance. Source:{" "}
            {pois[0]?.sourceAttribution || "Verified places feed"}.
          </p>
        </div>
      ) : null}

      {/* Honest Unconfigured / Empty Disclosure */}
      {(providerStatus === "UNCONFIGURED" ||
        (providerStatus === "CONFIGURED" && pois.length === 0)) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-border/75 bg-warm/30 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
          <p>
            Verified nearby schools, hospitals, and transit stations for {localityName} appear here
            when a licensed places feed is connected. Property25 does not estimate or fabricate
            landmark distances.
          </p>
        </div>
      )}
    </div>
  );
}
