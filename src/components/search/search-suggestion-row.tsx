"use client";

import * as React from "react";
import { BriefcaseBusiness, Building2, Check, Compass, House, Landmark, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ComboboxOption } from "@/components/ui/combobox";
import { normalizeSearchQuery } from "@/lib/search/location-cache";
import type { LocationSuggestionItem } from "@/types";
import { cn } from "@/lib/utils/cn";

/**
 * Safe, JSX-only substring match highlighter (never injects raw HTML).
 * Preserves original location casing and highlights matched segment in Burgundy Prime tint.
 */
export function SearchSuggestionHighlight({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  const normalized = normalizeSearchQuery(query);
  if (!normalized) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerQuery = normalized.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx < 0) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[2px] bg-primary-subtle font-bold text-primary">
        {text.slice(idx, idx + normalized.length)}
      </mark>
      {text.slice(idx + normalized.length)}
    </>
  );
}

/**
 * Produces accurate geographic disambiguation using authoritative parent
 * hierarchy returned by `/api/locations/suggest` (District, City, State).
 */
export function formatGeographicContext(item: LocationSuggestionItem): string {
  if (item.kind === "CITY") {
    const parts: string[] = [];
    if (item.district) {
      parts.push(`${item.district} District`);
    } else if (item.subLocality) {
      parts.push(item.subLocality);
    }
    if (item.state && item.state !== item.city) {
      parts.push(item.state);
    }
    return parts.join(", ");
  }

  if (item.kind === "SEARCH_REGION") {
    return item.subLocality || "Metropolitan Search Region, India";
  }

  if (item.kind === "DISTRICT") {
    return [item.subLocality || "District", item.state].filter(Boolean).join(", ");
  }

  if (item.kind === "STATE") {
    return item.subLocality || "State / Union Territory";
  }

  if (item.kind === "BUILDER") return "Builder profile and projects";

  if (item.kind === "PROPERTY") {
    return [item.subLocality, item.city].filter(Boolean).join(", ");
  }

  if (item.kind === "PROJECT") {
    return [item.subLocality, item.city, item.state].filter(Boolean).join(", ");
  }

  return [
    item.subLocality,
    item.city !== item.locality ? item.city : null,
    item.state,
  ]
    .filter(Boolean)
    .join(", ");
}

export function getSuggestionEntityLabel(
  kind: LocationSuggestionItem["kind"]
): string | null {
  switch (kind) {
    case "SEARCH_REGION":
      return "Region";
    case "CITY":
      return "City";
    case "LOCALITY":
      return "Locality";
    case "SUB_LOCALITY":
      return "Sector";
    case "DISTRICT":
      return "District";
    case "STATE":
      return "State / UT";
    case "PROJECT":
      return "Project";
    case "SOCIETY":
      return "Society";
    case "BUILDER":
      return "Builder";
    case "PROPERTY":
      return "Listing";
    default:
      return null;
  }
}

export function getSuggestionEntityIcon(kind: LocationSuggestionItem["kind"]) {
  if (kind === "SEARCH_REGION" || kind === "CITY") {
    return (
      <Compass
        className="h-4 w-4 shrink-0 text-slate-blue-700"
        aria-hidden="true"
      />
    );
  }
  if (kind === "BUILDER") {
    return <BriefcaseBusiness className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  }
  if (kind === "PROPERTY") {
    return <House className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  }
  if (kind === "PROJECT" || kind === "SOCIETY") {
    return (
      <Building2
        className="h-4 w-4 shrink-0 text-primary"
        aria-hidden="true"
      />
    );
  }
  if (kind === "DISTRICT" || kind === "STATE") {
    return (
      <Landmark
        className="h-4 w-4 shrink-0 text-slate-blue-700"
        aria-hidden="true"
      />
    );
  }
  return <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
}

export interface SearchSuggestionRowProps {
  item: LocationSuggestionItem;
  optionId: string;
  query: string;
  isHighlighted: boolean;
  isCurrentSelection?: boolean;
  onHighlight: () => void;
  onSelect: (item: LocationSuggestionItem) => void;
}

/**
 * Reusable marketplace SearchSuggestionRow (Phase 13 — Concept C):
 * - Entity-specific icon, primary name with safe highlight, parent geographic
 *   context for disambiguation, refined title-case type badge, and accessible
 *   selection state (never exposes internal database IDs).
 */
export function SearchSuggestionRow({
  item,
  optionId,
  query,
  isHighlighted,
  isCurrentSelection = false,
  onHighlight,
  onSelect,
}: SearchSuggestionRowProps) {
  const subtitle = formatGeographicContext(item);
  const entityLabel = getSuggestionEntityLabel(item.kind);

  return (
    <ComboboxOption
      id={optionId}
      selected={isHighlighted}
      onMouseEnter={onHighlight}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(item)}
      className={cn(
        "min-h-[52px] justify-between gap-3 px-3.5 py-2.5 text-left transition-colors duration-fast",
        isHighlighted
          ? "bg-primary-subtle/85 text-foreground"
          : "bg-surface hover:bg-surface-muted/65"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
            isHighlighted
              ? "border-primary/25 bg-surface"
              : "border-border/70 bg-warm/60"
          )}
        >
          {getSuggestionEntityIcon(item.kind)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-[13.5px] font-semibold leading-snug text-foreground">
              <SearchSuggestionHighlight text={item.locality} query={query} />
            </p>
            {item.matchedAlias ? (
              <Badge
                variant="outline"
                className="border-primary/25 bg-surface px-1.5 py-0 text-xs font-medium text-primary"
              >
                Alias: {item.matchedAlias}
              </Badge>
            ) : null}
          </div>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              <SearchSuggestionHighlight text={subtitle} query={query} />
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {isCurrentSelection ? (
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
            aria-label="Currently selected"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
          </span>
        ) : null}
        {entityLabel ? (
          <span
            className={cn(
              "rounded-md border px-2 py-0.5 text-xs font-medium",
              item.kind === "PROJECT"
                ? "border-primary/20 bg-primary-subtle text-primary"
                : "border-border/80 bg-surface-muted/80 text-slate-blue-700"
            )}
          >
            {entityLabel}
          </span>
        ) : null}
      </div>
    </ComboboxOption>
  );
}
