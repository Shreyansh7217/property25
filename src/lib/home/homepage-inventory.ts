import {
  ALL_INDIA,
  buildHeroSearchUrl,
  createHeroState,
  heroTypeOptions,
} from "@/lib/search/hero-search-model";
import type { PropertySummary } from "@/types";
import type { SearchIntentValue } from "@/validations/search";
import { serializeAdvancedSearchUrl } from "@/validations/search-config";

/* -------------------------------------------------------------------------- */
/* Which listing appears where                                                 */
/* -------------------------------------------------------------------------- */

const RECENT_WINDOW_DAYS = 30;
const RAIL_SIZE = 8;
const MIN_ROW = 3;

export interface HomepageInventoryPlan {
  /** One featured listing with a photo, shown large. */
  spotlight: PropertySummary | null;
  rail: PropertySummary[];
  /** True when the rail holds listings the team marked as featured. */
  railIsFeatured: boolean;
  recent: PropertySummary[];
}

export function daysSince(iso: string | null | undefined, now: Date): number | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return null;
  return Math.max(0, Math.floor((now.getTime() - time) / 86_400_000));
}

/** Splits the inventory so that no listing appears twice on the homepage. */
export function planHomepageInventory(
  featured: readonly PropertySummary[],
  newest: readonly PropertySummary[],
  now: Date = new Date(),
): HomepageInventoryPlan {
  const total = new Set([...featured, ...newest].map((item) => item.id)).size;
  // With very little inventory, a full row matters more than a spotlight.
  const spotlight =
    total > MIN_ROW ? (featured.find((item) => item.isFeatured && item.media.length > 0) ?? null) : null;

  const used = new Set<string>(spotlight ? [spotlight.id] : []);
  const rail: PropertySummary[] = [];
  const addToRail = (items: readonly PropertySummary[], limit: number) => {
    for (const item of items) {
      if (rail.length >= limit) return;
      if (used.has(item.id)) continue;
      used.add(item.id);
      rail.push(item);
    }
  };
  addToRail(featured, RAIL_SIZE);
  const railIsFeatured = rail.length >= MIN_ROW;
  if (!railIsFeatured) addToRail(newest, 6);

  const unused = newest.filter((item) => {
    const age = daysSince(item.publishedAt, now);
    return !used.has(item.id) && age !== null && age <= RECENT_WINDOW_DAYS;
  });
  // One or two rows look like a mistake, so they join the rail instead.
  if (unused.length < MIN_ROW) {
    addToRail(newest, RAIL_SIZE);
    return { spotlight, rail, railIsFeatured, recent: [] };
  }
  return { spotlight, rail, railIsFeatured, recent: unused.slice(0, 6) };
}

/* -------------------------------------------------------------------------- */
/* Counts and averages, taken only from active public listings                 */
/* -------------------------------------------------------------------------- */

export interface InventoryRow {
  city: string | null;
  locality: string | null;
  price: number | null;
  carpetAreaSqft: number | null;
  purpose: "BUY" | "RENT" | "LEASE" | null;
  typeSlug: string | null;
  /** Property category, such as `PLOT_LAND`. */
  category?: string | null;
}

export interface LocalityInventory {
  city: string;
  locality: string;
  count: number;
  homesForSale: number;
  /** Mean asking price per sq.ft. of carpet area, or null below the minimum sample. */
  averageCarpetRate: number | null;
}

export interface InventorySummary {
  total: number;
  byCity: Record<string, number>;
  /** Keys are `type-slug`, `type-slug:PURPOSE` and `category:CODE`. */
  byType: Record<string, number>;
  localities: LocalityInventory[];
}

export const MIN_RATE_SAMPLE = 3;
const HOME_SLUGS = new Set(
  heroTypeOptions(createHeroState({ intent: "buy", city: ALL_INDIA })).flatMap((option) => option.slugs),
);

export function summariseInventory(rows: readonly InventoryRow[]): InventorySummary {
  const summary: InventorySummary = { total: rows.length, byCity: {}, byType: {}, localities: [] };
  const bump = (map: Record<string, number>, key: string) => {
    map[key] = (map[key] ?? 0) + 1;
  };
  const places = new Map<string, LocalityInventory & { rates: number[] }>();

  for (const row of rows) {
    const city = row.city?.trim();
    const locality = row.locality?.trim();
    if (city) bump(summary.byCity, city.toLowerCase());
    if (row.category) bump(summary.byType, `category:${row.category}`);
    if (row.typeSlug) {
      bump(summary.byType, row.typeSlug);
      if (row.purpose) bump(summary.byType, `${row.typeSlug}:${row.purpose}`);
    }
    if (!city || !locality || locality.toLowerCase() === city.toLowerCase()) continue;
    const key = `${city}|${locality}`.toLowerCase();
    const place = places.get(key) ?? { city, locality, count: 0, homesForSale: 0, averageCarpetRate: null, rates: [] };
    place.count += 1;
    if (row.purpose === "BUY" && row.typeSlug && HOME_SLUGS.has(row.typeSlug)) {
      place.homesForSale += 1;
      if (row.price && row.price > 0 && row.carpetAreaSqft && row.carpetAreaSqft > 0) {
        place.rates.push(row.price / row.carpetAreaSqft);
      }
    }
    places.set(key, place);
  }

  summary.localities = [...places.values()]
    .map(({ rates, ...place }) => ({
      ...place,
      averageCarpetRate:
        rates.length >= MIN_RATE_SAMPLE
          ? Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length)
          : null,
    }))
    .sort((a, b) => b.count - a.count || a.locality.localeCompare(b.locality));
  return summary;
}

/* -------------------------------------------------------------------------- */
/* Links                                                                       */
/* -------------------------------------------------------------------------- */

const cityOrAll = (city?: string) => (city && city !== ALL_INDIA ? city : ALL_INDIA);

export interface BudgetBand {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

export const BUY_BANDS: readonly BudgetBand[] = [
  { id: "u50l", label: "Under ₹50 Lakh", max: 5_000_000 },
  { id: "50l-1cr", label: "₹50 Lakh to ₹1 Cr", min: 5_000_000, max: 10_000_000 },
  { id: "1-2cr", label: "₹1 Cr to ₹2 Cr", min: 10_000_000, max: 20_000_000 },
  { id: "2-5cr", label: "₹2 Cr to ₹5 Cr", min: 20_000_000, max: 50_000_000 },
  { id: "5cr", label: "Above ₹5 Cr", min: 50_000_000 },
];

export const RENT_BANDS: readonly BudgetBand[] = [
  { id: "u15k", label: "Under ₹15,000", max: 15_000 },
  { id: "15-30k", label: "₹15,000 to ₹30,000", min: 15_000, max: 30_000 },
  { id: "30-50k", label: "₹30,000 to ₹50,000", min: 30_000, max: 50_000 },
  { id: "50k-1l", label: "₹50,000 to ₹1 Lakh", min: 50_000, max: 100_000 },
  { id: "1l", label: "Above ₹1 Lakh", min: 100_000 },
];

export function budgetBandHref(intent: "buy" | "rent", band: BudgetBand, city?: string): string {
  return buildHeroSearchUrl(
    createHeroState({ intent, city: cityOrAll(city), minBudget: band.min, maxBudget: band.max }),
  );
}

export function localityHref(place: { city: string; locality: string }): string {
  return serializeAdvancedSearchUrl(
    { city: place.city, localities: [place.locality.replaceAll(",", " ").replace(/\s+/g, " ").trim()] },
    "/properties",
  );
}

export interface HomepageCategory {
  id: string;
  title: string;
  caption: string;
  image: string;
  /** Property type slugs in the catalogue; the card is hidden when none of them is active. */
  slugs: readonly string[];
  /** Homes open on sale listings. Every other category shows sale, rent and lease together. */
  buyOnly: boolean;
  /** Entries of `InventorySummary.byType` that add up to what the link opens. */
  countKeys: readonly string[];
  href: string;
}

interface CategorySource {
  id: string;
  title: string;
  caption: string;
  image: string;
  intent: SearchIntentValue;
  options: readonly string[];
  category: string;
}

const CATEGORY_SOURCES: readonly CategorySource[] = [
  { id: "apartments", title: "Apartments", caption: "Flats in towers and gated societies", image: "residential-apartments", intent: "buy", options: ["apartment"], category: "residential" },
  { id: "houses-villas", title: "Independent houses and villas", caption: "Your own plot, your own gate", image: "independent-villas", intent: "buy", options: ["independent-house", "villa"], category: "residential" },
  { id: "builder-floors", title: "Builder floors", caption: "One home per floor", image: "builder-floors", intent: "buy", options: ["builder-floor"], category: "residential" },
  { id: "plots", title: "Plots and land", caption: "Residential, commercial and farm land", image: "land-plots", intent: "plots", options: [], category: "land-plots" },
  { id: "pg", title: "PG and co-living", caption: "Rooms and shared stays", image: "pg-coliving", intent: "pg", options: [], category: "pg-coliving" },
  { id: "offices", title: "Offices", caption: "Buy, rent or lease", image: "commercial-offices", intent: "commercial", options: ["office"], category: "commercial" },
  { id: "shops", title: "Shops and showrooms", caption: "High street and retail space", image: "retail-showrooms", intent: "commercial", options: ["retail"], category: "commercial" },
  { id: "coworking", title: "Coworking", caption: "Desks, cabins and managed offices", image: "coworking-spaces", intent: "commercial", options: ["coworking"], category: "commercial" },
  { id: "industrial", title: "Industrial and warehouses", caption: "Factories, sheds and logistics", image: "industrial-warehouses", intent: "commercial", options: ["warehouse", "industrial"], category: "commercial" },
];

export function homepageCategories(city?: string): HomepageCategory[] {
  return CATEGORY_SOURCES.map(({ intent, options, category, image, ...source }) => {
    const state = createHeroState({
      intent,
      city: cityOrAll(city),
      commercialPurpose: "rent",
      types: [...options],
    });
    const available = heroTypeOptions(state);
    const slugs = (options.length ? available.filter((option) => options.includes(option.id)) : available).flatMap(
      (option) => option.slugs,
    );
    const buyOnly = intent === "buy";
    const everyPurpose = serializeAdvancedSearchUrl(
      {
        category,
        type: options.length && slugs.length === 1 ? slugs[0] : undefined,
        types: options.length && slugs.length > 1 ? slugs : undefined,
        city: state.city === ALL_INDIA ? undefined : state.city,
      },
      "/properties",
    );
    return {
      ...source,
      image: `/images/categories/${image}.jpg`,
      slugs,
      buyOnly,
      // A card without type options opens the whole category, including types it does not name.
      countKeys: options.length
        ? slugs.map((slug) => (buyOnly ? `${slug}:BUY` : slug))
        : [`category:${category === "land-plots" ? "PLOT_LAND" : "PG_COLIVING"}`],
      href: buyOnly ? buildHeroSearchUrl(state) : everyPurpose,
    };
  });
}

/** Photographs that ship with the site rather than with a listing. */
export function isStockImage(url: string | null | undefined): boolean {
  return Boolean(url?.startsWith("/images/"));
}
