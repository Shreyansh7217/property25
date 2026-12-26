import type { PropertySummary } from "@/types";

export interface SavedInterest {
  /** Search URL parameters, shared by the suggestions and their "See all" link. */
  query: string;
  /** Plain words for why these listings are shown. */
  reason: string;
}

/** Types whose stored value maps to one search type. For the rest, purpose and city are used alone. */
const PROPERTY_TYPE_SLUGS: Partial<Record<PropertySummary["propertyType"], string>> = {
  APARTMENT: "apartment",
  BUILDER_FLOOR: "builder-floor",
  INDEPENDENT_HOUSE: "independent-house",
  VILLA: "villa",
  PENTHOUSE: "penthouse",
  STUDIO: "studio-apartment",
  FARMHOUSE: "farmhouse",
  RESIDENTIAL_PLOT: "residential-plot",
};

type Interest = { count: number; typeSlug: string | null; typeName: string; purpose: "buy" | "rent"; city: string };

function interestOf(property: PropertySummary): Interest | null {
  const city = property.location?.city?.trim();
  const code = property.listingPurposeCode ?? property.transactionType;
  if (!city || (code !== "BUY" && code !== "RENT")) return null;
  return {
    count: 1,
    typeSlug: PROPERTY_TYPE_SLUGS[property.propertyType] ?? null,
    typeName: property.propertyTypeName ?? "",
    purpose: code === "BUY" ? "buy" : "rent",
    city,
  };
}

/** The purpose, type and city that appear most often in a saved list. Ties go to the latest save. */
export function resolveSavedInterest(saved: readonly PropertySummary[]): SavedInterest | null {
  const groups = new Map<string, Interest>();
  for (const property of saved) {
    const interest = interestOf(property);
    if (!interest) continue;
    const key = `${interest.purpose}|${interest.typeSlug}|${interest.city.toLowerCase()}`;
    const known = groups.get(key);
    if (known) known.count += 1;
    else groups.set(key, interest);
  }
  const top = [...groups.values()].sort((a, b) => b.count - a.count)[0];
  if (!top) return null;

  const params = new URLSearchParams({
    purpose: top.purpose,
    city: top.city.toLowerCase().replace(/\s+/g, "-"),
  });
  if (top.typeSlug) params.set("type", top.typeSlug);
  const action = top.purpose === "buy" ? "for sale" : "for rent";
  const what = top.typeSlug && top.typeName ? `${top.typeName} listings` : "listings";
  const noun = top.count === 1 ? "a listing" : `${top.count} listings`;
  return {
    query: params.toString(),
    reason: `Newest ${what} ${action} in ${top.city}, because you saved ${noun} like this.`,
  };
}
