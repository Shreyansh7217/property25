import {
  buildHeroSearchUrl,
  createHeroState,
  sanitizeHeroState,
  typeIdsFromLegacy,
  ALL_INDIA,
} from "@/lib/search/hero-search-model";
import { parseSearchUrlParams, type SearchIntentValue } from "@/validations/search";
import {
  parseAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

type RawParams = Record<string, string | string[] | undefined>;

export function paramsFromQuery(query: string): RawParams {
  const params = new URLSearchParams(query);
  const raw: RawParams = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    raw[key] = values.length > 1 ? values : values[0];
  }
  return raw;
}

const INTENT_NAMES: Record<SearchIntentValue, string> = {
  buy: "homes for sale",
  rent: "homes for rent",
  projects: "new projects",
  commercial: "commercial property",
  pg: "PG and co-living",
  plots: "plots and land",
};

/** Reads a `/search` link as the filters the shared results page uses. Anything it cannot carry over is reported. */
export function filtersFromSearchUrl(raw: RawParams): {
  filters: AdvancedPropertySearchFilters;
  warnings: string[];
} {
  const { filters: legacy, intent, validationErrors } = parseSearchUrlParams(raw);
  const warnings = [...validationErrors];
  const name = INTENT_NAMES[intent];

  const types = typeIdsFromLegacy(intent, legacy.propertyTypes);
  const requested = createHeroState({
    intent,
    // Offices are bought and leased, so a link without a purpose has to show both.
    commercialPurpose: legacy.possessionStatus ? "buy" : "lease",
    city: legacy.city && legacy.city !== ALL_INDIA ? legacy.city : ALL_INDIA,
    state: legacy.state,
    district: legacy.district,
    locality: legacy.localityQuery ?? "",
    types,
    minBudget: legacy.minBudget,
    maxBudget: legacy.maxBudget,
    bhk: [...new Set(legacy.bedrooms.map((n) => Math.min(n, 5)))],
    possession: legacy.possessionStatus,
    pgSharing: legacy.pgSharing,
    postedBy: legacy.listedBy ? [legacy.listedBy] : [],
    verifiedOnly: legacy.reraVerifiedOnly,
  });
  const applied = sanitizeHeroState(requested);

  if (legacy.propertyTypes.length > 0 && applied.types.length < types.length + (types.length === 0 ? 1 : 0)) {
    warnings.push(`That property type does not apply to ${name}, so it was left out.`);
  }
  if (requested.possession && !applied.possession) {
    warnings.push(`Possession status does not apply to ${name}, so it was left out.`);
  }
  if (requested.pgSharing && !applied.pgSharing) {
    warnings.push(`Room sharing does not apply to ${name}, so it was left out.`);
  }

  const url = buildHeroSearchUrl(applied);
  const { filters } = parseAdvancedSearchUrl(paramsFromQuery(url.split("?")[1] ?? ""));
  const { filters: extras } = parseAdvancedSearchUrl({ view: raw.view, q: raw.q });
  return {
    filters: {
      ...filters,
      purpose: intent === "commercial" ? undefined : filters.purpose,
      sort: legacy.sortBy.toLowerCase() as AdvancedPropertySearchFilters["sort"],
      page: legacy.page,
      view: extras.view,
      q: extras.q,
    },
    warnings,
  };
}

/** Filters for a results URL on either route; used when the browser goes back or forward. */
export function filtersFromResultsUrl(pathname: string, query: string): AdvancedPropertySearchFilters {
  const raw = paramsFromQuery(query);
  return pathname === "/search" ? filtersFromSearchUrl(raw).filters : parseAdvancedSearchUrl(raw).filters;
}
