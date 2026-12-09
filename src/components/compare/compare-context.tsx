"use client";

import * as React from "react";
import { MAX_COMPARE_PROPERTIES } from "@/lib/compare/comparison-engine";
import type { PropertySummary } from "@/types";
import type { TransactionTypeValue } from "@/validations/search";

const COMPARE_STORAGE_KEY = "lsf_compare_selection_v1";
const SHORTLIST_STORAGE_KEY = "lsf_browser_shortlist_v1";
const MAX_BROWSER_SHORTLIST = 12;

export interface CompareTrayEntry {
  id: string;
  slug: string;
  title: string;
  price: number;
  transactionType: TransactionTypeValue;
  listingPurposeCode?: string | null;
  locality: string;
  city: string;
  coverImageUrl: string | null;
  propertyTypeLabel?: string | null;
  bedrooms?: number | null;
}

export function toCompareTrayEntry(
  input:
    | PropertySummary
    | {
        id: string;
        slug: string;
        title: string;
        price: number;
        transactionType: TransactionTypeValue;
        listingPurposeCode?: string | null;
        location: { locality: string; city: string };
        coverImageUrl?: string | null;
        media?: Array<{ url: string; isPrimary?: boolean }>;
        propertyTypeName?: string | null;
        propertyType?: string;
        bedrooms?: number | null;
      }
): CompareTrayEntry {
  const coverFromMedia =
    "media" in input && Array.isArray(input.media)
      ? (input.media.find((m) => m.isPrimary)?.url ?? input.media[0]?.url ?? null)
      : null;

  return {
    id: input.id,
    slug: input.slug,
    title: input.title,
    price: input.price,
    transactionType: input.transactionType,
    listingPurposeCode: input.listingPurposeCode ?? null,
    locality: input.location.locality,
    city: input.location.city,
    coverImageUrl:
      "coverImageUrl" in input && input.coverImageUrl
        ? input.coverImageUrl
        : coverFromMedia,
    propertyTypeLabel:
      input.propertyTypeName ??
      (input.propertyType
        ? input.propertyType.replaceAll("_", " ")
        : null),
    bedrooms: input.bedrooms ?? null,
  };
}

function safeReadStorage(key: string, maxItems: number): CompareTrayEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: CompareTrayEntry[] = [];
    const seen = new Set<string>();
    for (const row of parsed) {
      if (
        row &&
        typeof row.id === "string" &&
        typeof row.slug === "string" &&
        typeof row.title === "string" &&
        !seen.has(row.id)
      ) {
        seen.add(row.id);
        unique.push({
          id: row.id,
          slug: row.slug,
          title: row.title,
          price: typeof row.price === "number" ? row.price : 0,
          transactionType: row.transactionType ?? "BUY",
          listingPurposeCode: row.listingPurposeCode ?? null,
          locality: typeof row.locality === "string" ? row.locality : "",
          city: typeof row.city === "string" ? row.city : "",
          coverImageUrl:
            typeof row.coverImageUrl === "string" ? row.coverImageUrl : null,
          propertyTypeLabel:
            typeof row.propertyTypeLabel === "string"
              ? row.propertyTypeLabel
              : null,
          bedrooms: typeof row.bedrooms === "number" ? row.bedrooms : null,
        });
      }
      if (unique.length >= maxItems) break;
    }
    return unique;
  } catch {
    return [];
  }
}

function safeWriteStorage(key: string, entries: readonly CompareTrayEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entries));
  } catch {
    // Ignore quota / privacy-mode storage failures gracefully
  }
}

export interface CompareContextValue {
  items: readonly CompareTrayEntry[];
  shortlist: readonly CompareTrayEntry[];
  limitMessage: string | null;
  clearLimitMessage: () => void;
  isCompared: (id: string) => boolean;
  isShortlisted: (id: string) => boolean;
  toggleCompare: (entry: CompareTrayEntry) => {
    added: boolean;
    limitReached: boolean;
  };
  addCompare: (entry: CompareTrayEntry) => {
    added: boolean;
    limitReached: boolean;
  };
  removeCompare: (id: string) => void;
  replaceCompare: (oldId: string, nextEntry: CompareTrayEntry) => void;
  clearCompare: () => void;
  syncFromServer: (validEntries: readonly CompareTrayEntry[]) => void;
  toggleShortlist: (entry: CompareTrayEntry) => boolean;
  removeShortlist: (id: string) => void;
  clearShortlist: () => void;
  buildCompareHref: () => string;
}

const CompareContext = React.createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CompareTrayEntry[]>([]);
  const [shortlist, setShortlist] = React.useState<CompareTrayEntry[]>([]);
  const [hydrated, setHydrated] = React.useState(false);
  const [limitMessage, setLimitMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setItems(safeReadStorage(COMPARE_STORAGE_KEY, MAX_COMPARE_PROPERTIES));
    setShortlist(safeReadStorage(SHORTLIST_STORAGE_KEY, MAX_BROWSER_SHORTLIST));
    setHydrated(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key === COMPARE_STORAGE_KEY) {
        setItems(safeReadStorage(COMPARE_STORAGE_KEY, MAX_COMPARE_PROPERTIES));
      } else if (event.key === SHORTLIST_STORAGE_KEY) {
        setShortlist(
          safeReadStorage(SHORTLIST_STORAGE_KEY, MAX_BROWSER_SHORTLIST)
        );
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(COMPARE_STORAGE_KEY, items);
  }, [items, hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(SHORTLIST_STORAGE_KEY, shortlist);
  }, [shortlist, hydrated]);

  React.useEffect(() => {
    if (!limitMessage) return;
    const timer = setTimeout(() => setLimitMessage(null), 4200);
    return () => clearTimeout(timer);
  }, [limitMessage]);

  const isCompared = React.useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items]
  );

  const isShortlisted = React.useCallback(
    (id: string) => shortlist.some((item) => item.id === id),
    [shortlist]
  );

  const addCompare = React.useCallback(
    (entry: CompareTrayEntry): { added: boolean; limitReached: boolean } => {
      let result = { added: false, limitReached: false };
      setItems((prev) => {
        if (prev.some((item) => item.id === entry.id)) {
          result = { added: false, limitReached: false };
          return prev;
        }
        if (prev.length >= MAX_COMPARE_PROPERTIES) {
          result = { added: false, limitReached: true };
          setLimitMessage(
            `You can compare up to ${MAX_COMPARE_PROPERTIES} properties at a time. Remove one to add another.`
          );
          return prev;
        }
        setLimitMessage(null);
        result = { added: true, limitReached: false };
        return [...prev, entry];
      });
      return result;
    },
    []
  );

  const toggleCompare = React.useCallback(
    (entry: CompareTrayEntry): { added: boolean; limitReached: boolean } => {
      let result = { added: false, limitReached: false };
      setItems((prev) => {
        if (prev.some((item) => item.id === entry.id)) {
          setLimitMessage(null);
          result = { added: false, limitReached: false };
          return prev.filter((item) => item.id !== entry.id);
        }
        if (prev.length >= MAX_COMPARE_PROPERTIES) {
          result = { added: false, limitReached: true };
          setLimitMessage(
            `You can compare up to ${MAX_COMPARE_PROPERTIES} properties at a time. Remove one to add another.`
          );
          return prev;
        }
        setLimitMessage(null);
        result = { added: true, limitReached: false };
        return [...prev, entry];
      });
      return result;
    },
    []
  );

  const removeCompare = React.useCallback((id: string) => {
    setLimitMessage(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const replaceCompare = React.useCallback(
    (oldId: string, nextEntry: CompareTrayEntry) => {
      setLimitMessage(null);
      setItems((prev) => {
        const withoutDup = prev.filter((item) => item.id !== nextEntry.id);
        const idx = withoutDup.findIndex((item) => item.id === oldId);
        if (idx === -1) {
          return withoutDup.length < MAX_COMPARE_PROPERTIES
            ? [...withoutDup, nextEntry]
            : withoutDup;
        }
        const clone = [...withoutDup];
        clone[idx] = nextEntry;
        return clone;
      });
    },
    []
  );

  const clearCompare = React.useCallback(() => {
    setLimitMessage(null);
    setItems([]);
  }, []);

  const syncFromServer = React.useCallback(
    (validEntries: readonly CompareTrayEntry[]) => {
      setItems(validEntries.slice(0, MAX_COMPARE_PROPERTIES));
    },
    []
  );

  const toggleShortlist = React.useCallback((entry: CompareTrayEntry): boolean => {
    let added = false;
    setShortlist((prev) => {
      if (prev.some((item) => item.id === entry.id)) {
        added = false;
        return prev.filter((item) => item.id !== entry.id);
      }
      added = true;
      return [entry, ...prev].slice(0, MAX_BROWSER_SHORTLIST);
    });
    return added;
  }, []);

  const removeShortlist = React.useCallback((id: string) => {
    setShortlist((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearShortlist = React.useCallback(() => {
    setShortlist([]);
  }, []);

  const buildCompareHref = React.useCallback(() => {
    if (items.length === 0) return "/compare";
    const ids = items.map((i) => encodeURIComponent(i.slug || i.id)).join(",");
    return `/compare?ids=${ids}`;
  }, [items]);

  const value = React.useMemo<CompareContextValue>(
    () => ({
      items,
      shortlist,
      limitMessage,
      clearLimitMessage: () => setLimitMessage(null),
      isCompared,
      isShortlisted,
      toggleCompare,
      addCompare,
      removeCompare,
      replaceCompare,
      clearCompare,
      syncFromServer,
      toggleShortlist,
      removeShortlist,
      clearShortlist,
      buildCompareHref,
    }),
    [
      items,
      shortlist,
      limitMessage,
      isCompared,
      isShortlisted,
      toggleCompare,
      addCompare,
      removeCompare,
      replaceCompare,
      clearCompare,
      syncFromServer,
      toggleShortlist,
      removeShortlist,
      clearShortlist,
      buildCompareHref,
    ]
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

export function useCompareOptional(): CompareContextValue | null {
  return React.useContext(CompareContext);
}
