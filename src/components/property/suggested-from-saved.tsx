"use client";

import * as React from "react";
import Link from "next/link";
import { MapListingCard } from "@/components/search/map-listing-card";
import { resolveSavedInterest } from "@/lib/properties/saved-interest";
import type { PropertySummary } from "@/types";

const HIDDEN_KEY = "property25_hide_suggestions";
const LINK =
  "inline-flex min-h-11 items-center text-sm font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * New listings that match what the visitor saves most. The rule runs in the browser, is stated on
 * the page and never uses paid placement. The visitor can turn it off.
 */
export function SuggestedFromSaved({ saved }: { saved: readonly PropertySummary[] }) {
  const [hidden, setHidden] = React.useState(true);
  const [items, setItems] = React.useState<PropertySummary[]>([]);
  const interest = React.useMemo(() => resolveSavedInterest(saved), [saved]);
  const query = interest?.query;

  React.useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(HIDDEN_KEY) === "1");
    } catch {
      setHidden(false);
    }
  }, []);

  React.useEffect(() => {
    if (hidden || !query) return;
    const controller = new AbortController();
    fetch(`/api/search/properties?${query}&sort=newest`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: PropertySummary[] } | null) => {
        if (Array.isArray(data?.items)) setItems(data.items);
      })
      .catch(() => {
        // Suggestions are optional; without a reply they stay hidden.
      });
    return () => controller.abort();
  }, [hidden, query]);

  const setPreference = (hide: boolean) => {
    setHidden(hide);
    try {
      if (hide) window.localStorage.setItem(HIDDEN_KEY, "1");
      else window.localStorage.removeItem(HIDDEN_KEY);
    } catch {
      // The choice then lasts for this page only.
    }
  };

  const suggestions = items.filter((item) => !saved.some((own) => own.id === item.id)).slice(0, 3);
  if (!interest) return null;
  if (hidden) return <SuggestionsOff onShow={() => setPreference(false)} />;
  if (suggestions.length === 0) return null;

  return (
    <section aria-labelledby="suggested-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6">
        <div>
          <h2 id="suggested-heading" className="font-display text-xl font-bold text-foreground">
            More like the ones you saved
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{interest.reason}</p>
        </div>
        <div className="flex gap-5">
          <Link href={`/properties?${interest.query}`} className={LINK}>
            See all
          </Link>
          <button type="button" onClick={() => setPreference(true)} className={LINK}>
            Hide suggestions
          </button>
        </div>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((item) => (
          <li key={item.id}>
            <MapListingCard property={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Shown only to someone who turned suggestions off, so the choice can be undone. */
function SuggestionsOff({ onShow }: { onShow: () => void }) {
  const [chosen, setChosen] = React.useState(false);
  React.useEffect(() => {
    try {
      setChosen(window.localStorage.getItem(HIDDEN_KEY) === "1");
    } catch {
      setChosen(false);
    }
  }, []);
  return chosen ? (
    <p className="text-sm text-muted-foreground">
      Suggestions are hidden.{" "}
      <button type="button" onClick={onShow} className={LINK}>
        Show suggestions
      </button>
    </p>
  ) : null;
}
