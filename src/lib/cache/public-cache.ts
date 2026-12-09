import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

/**
 * Canonical cache tags for public, non-authenticated marketplace data.
 * Private user data (dashboards, CRM leads, enquiries, notifications, saved properties,
 * authenticated sessions, and draft previews) MUST NEVER use shared public caches.
 */
export const PUBLIC_CACHE_TAGS = {
  CMS_NAVIGATION: "cms:navigation",
  CMS_SETTINGS: "cms:settings",
  CMS_PAGES: "cms:pages",
  SEO_CONFIG: "seo:config",
  SEO_LOCATIONS: "seo:locations",
  TAXONOMY: "taxonomy:active",
  LOCATIONS: "locations:popular",
  SEARCH_PRESETS: "search:presets",
  PUBLIC_PROPERTIES: "properties:public",
  EDITORIAL: "editorial:public",
} as const;

export type PublicCacheTag =
  (typeof PUBLIC_CACHE_TAGS)[keyof typeof PUBLIC_CACHE_TAGS];

/**
 * Wraps an async public data loader in Next.js `unstable_cache` when running inside Next.js,
 * and falls back transparently to direct execution in Vitest/CLI scripts where the Next.js
 * incremental cache store is not mounted.
 */
export function createPublicCachedLoader<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  keyParts: string[],
  options: {
    tags: string[];
    revalidateSeconds?: number;
  }
): (...args: TArgs) => Promise<TResult> {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    return fn;
  }

  const cachedFn = unstable_cache(fn, keyParts, {
    tags: options.tags,
    revalidate: options.revalidateSeconds ?? 60,
  });

  return async (...args: TArgs): Promise<TResult> => {
    try {
      return await cachedFn(...args);
    } catch {
      // Fallback safely in standalone CLI scripts (e.g., tsx seed or verification scripts)
      return await fn(...args);
    }
  };
}

/**
 * Safely invalidates Next.js cache tags and paths after administrative or operational mutations
 * (e.g., property approval/pause/update, CMS publish, navigation update, SEO publish, blog publish).
 * No-ops safely in CLI or test environments where Next.js request context is absent.
 */
export function invalidatePublicMarketplaceCache(params: {
  tags?: readonly string[];
  paths?: readonly string[];
}): void {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    return;
  }

  for (const tag of params.tags ?? []) {
    try {
      revalidateTag(tag);
    } catch {
      // Ignore outside Next.js server request context
    }
  }

  for (const path of params.paths ?? []) {
    try {
      revalidatePath(path);
    } catch {
      // Ignore outside Next.js server request context
    }
  }
}
