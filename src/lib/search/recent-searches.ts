import type { LocationSuggestionItem } from "@/types";

export interface RecentSearchRecord {
  url: string;
  label: string;
  savedAt: string;
}

export const RECENT_LOCATIONS_STORAGE_KEY = "lsf_recent_locations";
export const RECENT_SEARCHES_STORAGE_KEY = "lsf_local_recent_searches";
export const BOOKMARKED_SEARCHES_STORAGE_KEY = "lsf_local_saved_searches";
export const RECENT_SEARCHES_UPDATED_EVENT = "property25:recent-searches-updated";

const MAX_RECENT_LOCATIONS = 5;
const MAX_RECENT_SEARCHES = 6;
const ALLOWED_ROUTE_PREFIXES = ["/properties", "/search", "/projects"];

function emitUpdateEvent() {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_UPDATED_EVENT));
  } catch {
    // Ignore restricted window environments
  }
}

/**
 * Ensures only safe relative marketplace search URLs without sensitive
 * tokens or PII parameters are persisted in browser-local recent history.
 */
function sanitizeSearchUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/")) return null;
  if (!ALLOWED_ROUTE_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return null;
  }
  try {
    const parsed = new URL(trimmed, "https://property25.local");
    const blockedParams = ["token", "email", "phone", "mobile", "password", "auth", "session"];
    for (const key of blockedParams) {
      parsed.searchParams.delete(key);
    }
    const qs = parsed.searchParams.toString();
    return qs ? `${parsed.pathname}?${qs}` : parsed.pathname;
  } catch {
    return null;
  }
}

/**
 * Strips any non-essential fields before persisting a recent location pick
 * so only canonical public geographic metadata is stored locally.
 */
function sanitizeLocationItem(item: LocationSuggestionItem): LocationSuggestionItem {
  return {
    id: String(item.id),
    city: String(item.city),
    state: String(item.state),
    locality: String(item.locality),
    subLocality: item.subLocality ?? null,
    district: item.district ?? null,
    pincode: item.pincode ?? null,
    source: item.source ?? "database",
    kind: item.kind,
    slug: item.slug,
    matchedAlias: item.matchedAlias ?? null,
  };
}

export function isLocalStorageAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const testKey = "__p25_storage_probe__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

// ===========================================================================
// RECENT LOCATION PICKS (Bounded to 5, browser-local, privacy-minimized)
// ===========================================================================

export function readRecentLocations(): LocationSuggestionItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_LOCATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is LocationSuggestionItem =>
          Boolean(
            entry &&
              typeof entry === "object" &&
              typeof (entry as LocationSuggestionItem).id === "string" &&
              typeof (entry as LocationSuggestionItem).locality === "string" &&
              typeof (entry as LocationSuggestionItem).city === "string"
          )
      )
      .slice(0, MAX_RECENT_LOCATIONS)
      .map(sanitizeLocationItem);
  } catch {
    return [];
  }
}

export function saveRecentLocation(item: LocationSuggestionItem): LocationSuggestionItem[] {
  if (typeof window === "undefined") return [];
  const clean = sanitizeLocationItem(item);
  const next = [
    clean,
    ...readRecentLocations().filter((entry) => entry.id !== clean.id),
  ].slice(0, MAX_RECENT_LOCATIONS);
  try {
    window.localStorage.setItem(RECENT_LOCATIONS_STORAGE_KEY, JSON.stringify(next));
    emitUpdateEvent();
  } catch {
    // Gracefully degrade when storage is blocked or full
  }
  return next;
}

export function removeRecentLocation(id: string): LocationSuggestionItem[] {
  if (typeof window === "undefined") return [];
  const next = readRecentLocations().filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(RECENT_LOCATIONS_STORAGE_KEY, JSON.stringify(next));
    emitUpdateEvent();
  } catch {
    // Gracefully degrade
  }
  return next;
}

export function clearRecentLocations(): LocationSuggestionItem[] {
  if (typeof window === "undefined") return [];
  try {
    window.localStorage.removeItem(RECENT_LOCATIONS_STORAGE_KEY);
    emitUpdateEvent();
  } catch {
    // Gracefully degrade
  }
  return [];
}

// ===========================================================================
// RECENT SEARCH QUERIES (Bounded to 6, browser-local, relative URLs only)
// ===========================================================================

export function readRecentSearches(): RecentSearchRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentSearchRecord =>
          Boolean(
            item &&
              typeof item === "object" &&
              typeof (item as RecentSearchRecord).url === "string" &&
              typeof (item as RecentSearchRecord).label === "string" &&
              sanitizeSearchUrl((item as RecentSearchRecord).url) !== null
          )
      )
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveRecentSearch(url: string, label: string): RecentSearchRecord[] {
  if (typeof window === "undefined") return [];
  const safeUrl = sanitizeSearchUrl(url);
  const cleanLabel = label.trim().slice(0, 120);
  if (!safeUrl || !cleanLabel) return readRecentSearches();

  const existing = readRecentSearches().filter((item) => item.url !== safeUrl);
  const next: RecentSearchRecord[] = [
    { url: safeUrl, label: cleanLabel, savedAt: new Date().toISOString() },
    ...existing,
  ].slice(0, MAX_RECENT_SEARCHES);

  try {
    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(next));
    emitUpdateEvent();
  } catch {
    // Gracefully degrade when storage is unavailable
  }
  return next;
}

export function removeRecentSearch(url: string): RecentSearchRecord[] {
  if (typeof window === "undefined") return [];
  const next = readRecentSearches().filter((item) => item.url !== url);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(next));
    emitUpdateEvent();
  } catch {
    // Gracefully degrade
  }
  return next;
}

export function clearRecentSearches(): RecentSearchRecord[] {
  if (typeof window === "undefined") return [];
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
    emitUpdateEvent();
  } catch {
    // Gracefully degrade
  }
  return [];
}
