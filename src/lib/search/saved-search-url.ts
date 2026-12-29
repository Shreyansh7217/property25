import {
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

/**
 * The results page of a saved search. Early records hold a bare query ("purpose=buy&bedrooms=3")
 * instead of a path, which as a link opened a missing page and in the daily alert matched every
 * listing, so those are read back into real filters first.
 */
export function savedSearchUrl(
  stored: string | null | undefined,
  filters: Partial<AdvancedPropertySearchFilters> = {}
): string {
  const value = stored?.trim() ?? "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (!value.includes("=") || value.includes("://")) return serializeAdvancedSearchUrl(filters);
  const params = new URLSearchParams(value.replace(/^\?/, ""));
  const bedrooms = params.get("bedrooms");
  if (bedrooms && !params.has("bhk")) params.set("bhk", bedrooms);
  return serializeAdvancedSearchUrl(parseAdvancedSearchUrl(Object.fromEntries(params)).filters);
}

/** The filters of a saved search, taken from its link so that both always agree. */
export function savedSearchFilters(url: string): AdvancedPropertySearchFilters {
  return parseAdvancedSearchUrl(Object.fromEntries(new URL(url, "https://property25.local").searchParams)).filters;
}
