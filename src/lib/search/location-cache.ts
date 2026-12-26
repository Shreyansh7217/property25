import type { LocationSuggestionItem } from "@/types";

export interface LocationSuggestResult {
  items: LocationSuggestionItem[];
  dbStatus: string;
  fromCache: boolean;
}

interface CacheEntry {
  items: LocationSuggestionItem[];
  dbStatus: string;
  cachedAt: number;
}

const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes
const MAX_CACHE_ENTRIES = 60;

const suggestionCache = new Map<string, CacheEntry>();

/**
 * Normalizes user search input safely:
 * - Trims leading/trailing whitespace
 * - Collapses repeated internal whitespace
 * - Preserves Unicode characters and original display labels separately
 */
export function normalizeSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function buildLocationCacheKey(options: {
  query: string;
  city?: string;
  limit: number;
  directory?: boolean;
}): string {
  const normalizedQ = normalizeSearchQuery(options.query).toLowerCase();
  const normalizedCity =
    options.city && options.city !== "ALL_INDIA"
      ? normalizeSearchQuery(options.city).toLowerCase()
      : "all_india";
  return `${normalizedCity}|${normalizedQ}|${options.limit}${options.directory ? "|directory" : ""}`;
}

export function readCachedLocationSuggestions(options: {
  query: string;
  city?: string;
  limit: number;
  directory?: boolean;
}): LocationSuggestResult | null {
  const key = buildLocationCacheKey(options);
  const entry = suggestionCache.get(key);
  if (!entry) return null;

  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    suggestionCache.delete(key);
    return null;
  }

  // Refresh LRU recency order
  suggestionCache.delete(key);
  suggestionCache.set(key, entry);
  return {
    items: entry.items,
    dbStatus: entry.dbStatus,
    fromCache: true,
  };
}

function writeCachedLocationSuggestions(
  key: string,
  items: LocationSuggestionItem[],
  dbStatus: string
) {
  if (suggestionCache.has(key)) {
    suggestionCache.delete(key);
  }
  suggestionCache.set(key, {
    items,
    dbStatus,
    cachedAt: Date.now(),
  });
  while (suggestionCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = suggestionCache.keys().next().value;
    if (oldestKey !== undefined) {
      suggestionCache.delete(oldestKey);
    } else {
      break;
    }
  }
}

export function clearLocationSuggestionCache() {
  suggestionCache.clear();
}

/**
 * Unified Pan-India location suggestion fetcher with context-keyed LRU caching
 * and strict AbortController support. Preserves server ranking verbatim and
 * throws descriptive errors on HTTP/network failure rather than fabricating results.
 */
export async function fetchLocationSuggestions(options: {
  query: string;
  city?: string;
  limit?: number;
  signal?: AbortSignal;
  bypassCache?: boolean;
  /** Also ask for builders, societies and property references. */
  directory?: boolean;
}): Promise<LocationSuggestResult> {
  const limit = options.limit ?? 10;
  const normalizedQuery = normalizeSearchQuery(options.query);
  const key = buildLocationCacheKey({
    query: normalizedQuery,
    city: options.city,
    limit,
    directory: options.directory,
  });

  if (!options.bypassCache) {
    const hit = readCachedLocationSuggestions({
      query: normalizedQuery,
      city: options.city,
      limit,
      directory: options.directory,
    });
    if (hit) return hit;
  }

  const params = new URLSearchParams();
  if (normalizedQuery) params.set("q", normalizedQuery);
  if (options.city && options.city !== "ALL_INDIA") {
    params.set("city", normalizeSearchQuery(options.city));
  }
  params.set("limit", String(limit));
  if (options.directory) params.set("include", "directory");

  const response = await fetch(`/api/locations/suggest?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(
      response.status >= 500
        ? "Location directory is temporarily unavailable."
        : "Unable to load location suggestions."
    );
  }

  const data = (await response.json()) as {
    items?: unknown;
    dbStatus?: string;
  };

  if (!Array.isArray(data.items)) {
    throw new Error("Received an unexpected location directory response.");
  }

  const items = data.items as LocationSuggestionItem[];
  const dbStatus = typeof data.dbStatus === "string" ? data.dbStatus : "connected";

  writeCachedLocationSuggestions(key, items, dbStatus);
  return {
    items,
    dbStatus,
    fromCache: false,
  };
}
