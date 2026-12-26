"use client";

import * as React from "react";
import { PropertyCard } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import { clearAllSearchFilters } from "@/components/search/filter-helpers";
import type { AdvancedPropertySearchResult } from "@/modules/search/service";
import {
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

interface Alternative {
  title: string;
  note: string;
  filters: AdvancedPropertySearchFilters;
}

const NO_PLACE: Partial<AdvancedPropertySearchFilters> & { localities: string[] } = {
  state: undefined,
  district: undefined,
  region: undefined,
  city: undefined,
  localities: [],
  subLocality: undefined,
};

/** Wider searches to try, nearest to the original first. */
export function widerSearches(
  filters: AdvancedPropertySearchFilters,
  place: string
): Alternative[] {
  const base: AdvancedPropertySearchFilters = {
    ...clearAllSearchFilters(filters),
    ...NO_PLACE,
    bounds: undefined,
    polygon: undefined,
    lat: undefined,
    lng: undefined,
    radiusKm: undefined,
    sort: "relevance",
    page: 1,
    pageSize: 4,
  };
  const inPlace = {
    ...base,
    state: filters.state,
    district: filters.district,
    region: filters.region,
    city: filters.city,
  };
  const hasPlace = Boolean(filters.state || filters.district || filters.region || filters.city);
  const cityName = place.split(", ").at(-1) ?? place;
  return [
    ...(hasPlace
      ? [
          {
            title: `Other properties in ${cityName}`,
            note: "These do not match every filter you chose.",
            filters: inPlace,
          },
        ]
      : []),
    {
      title: hasPlace ? "Properties in other cities" : "Other properties",
      note: hasPlace
        ? `None of these are in ${cityName}.`
        : "These do not match every filter you chose.",
      filters: base,
    },
  ];
}

/** Real listings from a wider search, always labelled as not matching the original one. */
export function SearchAlternatives({
  filters,
  place,
  onApply,
}: {
  filters: AdvancedPropertySearchFilters;
  place: string;
  onApply: (filters: AdvancedPropertySearchFilters) => void;
}) {
  const [found, setFound] = React.useState<{
    option: Alternative;
    result: AdvancedPropertySearchResult;
  } | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    setFound(null);
    void (async () => {
      const original = serializeAdvancedSearchUrl({ ...filters, view: undefined, pageSize: 4, page: 1 }, "");
      for (const option of widerSearches(filters, place)) {
        const query = serializeAdvancedSearchUrl(option.filters, "");
        if (query === original) continue;
        try {
          const response = await fetch(`/api/search/properties${query}`, {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!response.ok) continue;
          const result = (await response.json()) as AdvancedPropertySearchResult;
          if (result.items.length > 0) {
            setFound({ option, result });
            return;
          }
        } catch {
          // Suggestions are optional; the message above already explains the empty result.
          if (controller.signal.aborted) return;
        }
      }
    })();
    return () => controller.abort();
  }, [filters, place]);

  if (!found) return null;
  const { option, result } = found;
  return (
    <section aria-labelledby="search-alternatives" className="space-y-4 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="search-alternatives" className="font-display text-lg font-bold text-foreground">
            {option.title}
          </h2>
          <p className="text-sm text-muted-foreground">{option.note}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onApply({ ...option.filters, pageSize: filters.pageSize })}
        >
          See all {result.totalCount}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {result.items.map((property) => (
          <PropertyCard key={property.id} property={property} variant="grid" />
        ))}
      </div>
    </section>
  );
}
