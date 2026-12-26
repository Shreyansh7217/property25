/**
 * The last few listings opened in this browser. Only listing slugs are kept, in this browser only,
 * so nothing is sent anywhere until a page asks for their current public details.
 */
const STORAGE_KEY = "property25_recently_viewed";
export const RECENTLY_VIEWED_LIMIT = 12;
const SLUG = /^[a-zA-Z0-9_-]{3,140}$/;

export function readRecentlyViewed(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string" && SLUG.test(item)).slice(0, RECENTLY_VIEWED_LIMIT)
      : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(slug: string) {
  if (!SLUG.test(slug)) return;
  try {
    const next = [slug, ...readRecentlyViewed().filter((item) => item !== slug)].slice(0, RECENTLY_VIEWED_LIMIT);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; the page works without it.
  }
}

export function forgetRecentlyViewed(slug: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(readRecentlyViewed().filter((item) => item !== slug)));
  } catch {
    // Storage can be blocked; there is then nothing to forget.
  }
}

export function clearRecentlyViewed() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
