import type { PropertySummary } from "@/types";

export type PurposeFilter = "all" | "buy" | "rent";
export type CategoryFilter = "all" | "residential" | "commercial" | "land";
export type SavedSort = "recent" | "oldest" | "newest" | "price_asc" | "price_desc";

export interface SavedFilters {
  purpose: PurposeFilter;
  category: CategoryFilter;
  city: string;
  locality: string;
  bedrooms: string;
  furnishing: string;
  possession: string;
  /** Highest price to show, in rupees. Empty means any. */
  maxPrice: string;
  query: string;
}

export const NO_SAVED_FILTERS: SavedFilters = {
  purpose: "all",
  category: "all",
  city: "all",
  locality: "all",
  bedrooms: "all",
  furnishing: "all",
  possession: "all",
  maxPrice: "",
  query: "",
};

export function isRentalListing(property: PropertySummary): boolean {
  return (
    property.transactionType === "RENT" ||
    property.transactionType === "PG" ||
    property.listingPurposeCode === "RENT" ||
    property.listingPurposeCode === "LEASE"
  );
}

export function classifyPropertyBucket(property: PropertySummary): Exclude<CategoryFilter, "all"> {
  const raw = `${property.category ?? ""} ${property.categoryName ?? ""} ${property.propertyType ?? ""}`.toLowerCase();
  if (/plot|land|farm|agricultural/.test(raw)) return "land";
  if (/commercial|office|retail|shop|showroom|warehouse|industrial/.test(raw)) {
    return "commercial";
  }
  return "residential";
}

function searchableText(item: PropertySummary): string {
  return [
    item.title,
    item.referenceCode,
    item.location?.locality,
    item.location?.city,
    item.propertyTypeName ?? item.propertyType,
    item.bedrooms ? `${item.bedrooms} bhk` : "",
  ]
    .join(" ")
    .toLowerCase();
}

const priceOf = (item: PropertySummary) => (typeof item.price === "number" && item.price > 0 ? item.price : null);

export function filterSavedProperties(items: readonly PropertySummary[], filters: SavedFilters): PropertySummary[] {
  const words = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const max = Number(filters.maxPrice) || 0;
  return items.filter((item) => {
    if (filters.purpose === "rent" && !isRentalListing(item)) return false;
    if (filters.purpose === "buy" && isRentalListing(item)) return false;
    if (filters.category !== "all" && classifyPropertyBucket(item) !== filters.category) return false;
    if (filters.city !== "all" && (item.location?.city ?? "").trim() !== filters.city) return false;
    if (filters.locality !== "all" && (item.location?.locality ?? "").trim() !== filters.locality) return false;
    if (filters.bedrooms !== "all" && String(item.bedrooms ?? "") !== filters.bedrooms) return false;
    if (filters.furnishing !== "all" && item.furnishingStatus !== filters.furnishing) return false;
    if (filters.possession !== "all" && item.possessionStatus !== filters.possession) return false;
    if (max > 0) {
      const price = priceOf(item);
      if (price === null || price > max) return false;
    }
    return words.every((word) => searchableText(item).includes(word));
  });
}

/** `items` arrives latest save first. Listings without a price always go last. */
export function sortSavedProperties(items: readonly PropertySummary[], sort: SavedSort): PropertySummary[] {
  if (sort === "recent") return [...items];
  if (sort === "oldest") return [...items].reverse();
  if (sort === "newest") {
    return [...items].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  }
  return [...items].sort((a, b) => {
    const pa = priceOf(a);
    const pb = priceOf(b);
    if (pa === null || pb === null) return pa === pb ? 0 : pa === null ? 1 : -1;
    return sort === "price_asc" ? pa - pb : pb - pa;
  });
}
