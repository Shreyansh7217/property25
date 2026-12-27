import { cache } from "react";
import type { AuthorizationActor } from "@/lib/auth/session";
import { resolveSavedInterest } from "@/lib/properties/saved-interest";
import { getBuyerWelcome } from "@/modules/buyer/overview-service";
import { getNewlyListedProperties } from "@/modules/properties/service";
import { listUserSavedProperties } from "@/modules/properties/saved-property-service";
import { listUserSavedSearches } from "@/modules/search/saved-search-service";
import { executeAdvancedPropertySearch } from "@/modules/search/service";
import type { PropertySummary } from "@/types";
import {
  advancedPropertySearchBaseSchema,
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

export interface RecommendationGroup {
  id: string;
  title: string;
  /** The rule that picked these listings, in plain words. */
  reason: string;
  href: string;
  items: PropertySummary[];
}

export interface BuyerRecommendations {
  groups: RecommendationGroup[];
  /** False when there was nothing of the buyer's own to go on, so only newest listings are shown. */
  personalised: boolean;
}

const PER_GROUP = 6;
const MAX_SAVED_SEARCHES = 3;

/** One saved list per request, shared by every section that needs it. */
export const getCachedSavedList = cache(listUserSavedProperties);
export const getCachedSavedSearches = cache(listUserSavedSearches);

type Candidate = Omit<RecommendationGroup, "items"> & { filters: AdvancedPropertySearchFilters };

/**
 * Suggestions come from what the buyer explicitly did: listings saved, searches saved, city chosen.
 * No score, no paid placement, and no use of page-view tracking.
 */
export const getBuyerRecommendations = cache(async (actor: AuthorizationActor): Promise<BuyerRecommendations> => {
  const [saved, searches, welcome] = await Promise.all([
    getCachedSavedList(actor).catch(() => null),
    getCachedSavedSearches(actor).catch(() => []),
    getBuyerWelcome(actor).catch(() => null),
  ]);

  const candidates: Candidate[] = [];
  const interest = resolveSavedInterest(saved?.items ?? []);
  if (interest) {
    candidates.push({
      id: "saved",
      title: "Similar to your saved properties",
      reason: interest.reason,
      href: `/properties?${interest.query}`,
      filters: parseAdvancedSearchUrl(Object.fromEntries(new URLSearchParams(interest.query))).filters,
    });
  }
  for (const search of searches.slice(0, MAX_SAVED_SEARCHES)) {
    const parsed = advancedPropertySearchBaseSchema.safeParse(search.filters);
    if (!parsed.success) continue;
    candidates.push({
      id: `search-${search.id}`,
      title: `Matches “${search.name}”`,
      reason: `These fit every filter in your saved search${parsed.data.maxPrice ? ", including its budget" : ""}.`,
      href: search.serializedQuery,
      filters: parsed.data,
    });
  }
  if (welcome?.preferredCity) {
    const filters = { city: welcome.preferredCity.toLowerCase().replace(/\s+/g, "-") };
    candidates.push({
      id: "city",
      title: `New in ${welcome.preferredCity}`,
      reason: `${welcome.preferredCity} is the preferred city in your profile.`,
      href: serializeAdvancedSearchUrl(filters),
      filters: advancedPropertySearchBaseSchema.parse(filters),
    });
  }

  const results = await Promise.all(
    candidates.map(({ filters }) =>
      executeAdvancedPropertySearch({ ...filters, sort: "newest", page: 1, pageSize: 24 }).catch(() => null)
    )
  );

  // A listing appears once, under the strongest reason, and never when it is already saved.
  const seen = new Set((saved?.items ?? []).map((item) => item.id));
  const take = (items: readonly PropertySummary[]) => {
    const fresh = items.filter((item) => !seen.has(item.id)).slice(0, PER_GROUP);
    for (const item of fresh) seen.add(item.id);
    return fresh;
  };
  const groups = candidates.flatMap(({ filters: _filters, ...group }, index) => {
    const result = results[index];
    // A search with a problem falls back to wider results, which would make the reason untrue.
    const items = result && result.validationErrors.length === 0 ? take(result.items) : [];
    return items.length ? [{ ...group, items }] : [];
  });
  if (groups.length > 0) return { groups, personalised: true };

  const newest = await getNewlyListedProperties(12);
  const items = take(newest.items);
  return {
    personalised: false,
    groups: items.length
      ? [
          {
            id: "newest",
            title: "Recently listed on Property25",
            reason: "The newest listings across all cities. Save properties or searches to get suggestions of your own.",
            href: "/properties",
            items,
          },
        ]
      : [],
  };
});
