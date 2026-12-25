/**
 * Privacy-safe, session-local scroll position memory for `/properties` results.
 * Restores a visitor's browsing scroll position when returning from a property
 * detail page via Browser Back without persisting any PII or global hacks.
 */

const SCROLL_STORAGE_KEY = "property25_results_scroll_state";
const SCROLL_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface StoredScrollEntry {
  url: string;
  scrollY: number;
  savedAt: number;
}

export function saveResultsScrollPosition(url: string, scrollY: number): void {
  if (typeof window === "undefined" || !url) return;
  const safeY = Math.max(0, Math.round(scrollY));
  try {
    const payload: StoredScrollEntry = {
      url,
      scrollY: safeY,
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Gracefully degrade when sessionStorage is blocked
  }
}

export function consumeResultsScrollPosition(url: string): number | null {
  if (typeof window === "undefined" || !url) return null;
  try {
    const raw = window.sessionStorage.getItem(SCROLL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredScrollEntry> | null;
    if (
      !parsed ||
      typeof parsed.url !== "string" ||
      typeof parsed.scrollY !== "number" ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > SCROLL_TTL_MS) {
      window.sessionStorage.removeItem(SCROLL_STORAGE_KEY);
      return null;
    }
    if (parsed.url !== url) {
      return null;
    }
    window.sessionStorage.removeItem(SCROLL_STORAGE_KEY);
    return Number.isFinite(parsed.scrollY) && parsed.scrollY > 0
      ? parsed.scrollY
      : null;
  } catch {
    return null;
  }
}

export function clearResultsScrollPosition(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SCROLL_STORAGE_KEY);
  } catch {
    // Gracefully degrade
  }
}
