"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { SavedSearchDto } from "@/modules/search/saved-search-service";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";

export type CityOption = { slug: string; name: string };
type Filters = Partial<AdvancedPropertySearchFilters>;

const CATEGORIES = [
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
  { value: "land-plots", label: "Plots & land" },
  { value: "pg-coliving", label: "PG / Co-living" },
];
const FURNISHING = [
  { value: "UNFURNISHED", label: "Unfurnished" },
  { value: "SEMI_FURNISHED", label: "Semi-furnished" },
  { value: "FULLY_FURNISHED", label: "Fully furnished" },
] as const;
const EDITED: ReadonlyArray<keyof Filters> = [
  "purpose", "category", "type", "types", "city", "localities", "minPrice", "maxPrice", "bhk", "furnishing",
];
const HOUSEKEEPING = ["page", "pageSize", "sort", "view", "areaMetric", "areaUnit", "dynamic"];
const FIELD = "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25";

const isSet = (value: unknown) =>
  value !== undefined && value !== null && value !== false && !(Array.isArray(value) && value.length === 0);

/** Edits the main filters of a saved search. Filters not shown here are sent back exactly as they were. */
export function SavedSearchFiltersDialog({
  search,
  cities,
  busy,
  error,
  onClose,
  onSave,
}: {
  search: SavedSearchDto;
  cities: CityOption[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (filters: Filters) => void;
}) {
  const start = search.filters;
  const id = React.useId();
  const [purpose, setPurpose] = React.useState<NonNullable<Filters["purpose"]> | "">(start.purpose ?? "");
  const [category, setCategory] = React.useState(start.category ?? "");
  const [city, setCity] = React.useState(start.city ?? "");
  const [localities, setLocalities] = React.useState((start.localities ?? []).join(", "));
  const [minPrice, setMinPrice] = React.useState(start.minPrice === undefined ? "" : String(start.minPrice));
  const [maxPrice, setMaxPrice] = React.useState(start.maxPrice === undefined ? "" : String(start.maxPrice));
  const [bhk, setBhk] = React.useState<number[]>(start.bhk ?? []);
  const [furnishing, setFurnishing] = React.useState<string[]>(start.furnishing ?? []);
  const [problem, setProblem] = React.useState("");

  const cityOptions = city && !cities.some((option) => option.slug === city) ? [{ slug: city, name: city.replaceAll("-", " ") }, ...cities] : cities;
  const kept = (Object.keys(start) as Array<keyof Filters>).filter(
    (key) => !EDITED.includes(key) && !HOUSEKEEPING.includes(key) && isSet(start[key])
  ).length;
  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const min = minPrice ? Number(minPrice) : undefined;
    const max = maxPrice ? Number(maxPrice) : undefined;
    if ((min !== undefined && !(min >= 0)) || (max !== undefined && !(max >= 0))) return setProblem("Enter the budget as a number in rupees.");
    if (min !== undefined && max !== undefined && max < min) return setProblem("The highest budget must not be below the lowest.");
    setProblem("");
    const next: Filters = { ...start };
    for (const key of EDITED) delete next[key];
    if (purpose) next.purpose = purpose;
    if (category) next.category = category;
    // A property type only fits the category it was chosen in.
    if (category === (start.category ?? "")) {
      if (start.type) next.type = start.type;
      if (start.types?.length) next.types = start.types;
    }
    if (city) next.city = city;
    const places = localities.split(",").map((place) => place.trim()).filter(Boolean).slice(0, 10);
    if (places.length) next.localities = places;
    if (min !== undefined) next.minPrice = min;
    if (max !== undefined) next.maxPrice = max;
    if (bhk.length && category !== "commercial" && category !== "land-plots") next.bhk = bhk;
    if (furnishing.length && category !== "land-plots") next.furnishing = furnishing as Filters["furnishing"];
    onSave(next);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="property25-theme max-h-[var(--dialog-max-height)] max-w-xl overflow-y-auto">
        <DialogHeader className="text-left">
          <DialogTitle>Edit filters</DialogTitle>
          <DialogDescription>{search.name}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium" htmlFor={`${id}-purpose`}>
              <span>Looking to</span>
              <select id={`${id}-purpose`} value={purpose} onChange={(event) => setPurpose(event.target.value as typeof purpose)} className={FIELD}>
                <option value="">Any</option>
                <option value="buy">Buy</option>
                <option value="rent">Rent</option>
                <option value="lease">Lease</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium" htmlFor={`${id}-category`}>
              <span>Category</span>
              <select id={`${id}-category`} value={category} onChange={(event) => setCategory(event.target.value)} className={FIELD}>
                <option value="">Any</option>
                {CATEGORIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium" htmlFor={`${id}-city`}>
              <span>City</span>
              <select
                id={`${id}-city`}
                value={city}
                onChange={(event) => {
                  setCity(event.target.value);
                  setLocalities("");
                }}
                className={FIELD}
              >
                <option value="">Any city</option>
                {cityOptions.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium" htmlFor={`${id}-localities`}>
              <span>Localities, separated by commas</span>
              <Input id={`${id}-localities`} value={localities} onChange={(event) => setLocalities(event.target.value)} className="h-11" />
            </label>
            <label className="space-y-1.5 text-sm font-medium" htmlFor={`${id}-min`}>
              <span>Lowest budget (₹)</span>
              <Input id={`${id}-min`} inputMode="numeric" value={minPrice} onChange={(event) => setMinPrice(event.target.value.replace(/[^\d]/g, ""))} className="h-11" />
            </label>
            <label className="space-y-1.5 text-sm font-medium" htmlFor={`${id}-max`}>
              <span>Highest budget (₹)</span>
              <Input id={`${id}-max`} inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value.replace(/[^\d]/g, ""))} className="h-11" />
            </label>
          </div>
          {category === "commercial" || category === "land-plots" ? null : (
            <fieldset>
              <legend className="text-sm font-medium">Bedrooms</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((count) => (
                  <Button key={count} type="button" size="sm" variant={bhk.includes(count) ? "primary" : "outline"} aria-pressed={bhk.includes(count)} onClick={() => setBhk(toggle(bhk, count))}>
                    {count} BHK
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
          {category === "land-plots" ? null : (
            <fieldset>
              <legend className="text-sm font-medium">Furnishing</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {FURNISHING.map((option) => (
                  <Button key={option.value} type="button" size="sm" variant={furnishing.includes(option.value) ? "primary" : "outline"} aria-pressed={furnishing.includes(option.value)} onClick={() => setFurnishing(toggle(furnishing, option.value as string))}>
                    {option.label}
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
          {kept > 0 ? (
            <p className="text-sm text-muted-foreground">
              {kept === 1 ? "1 more filter stays" : `${kept} more filters stay`} as saved. To change {kept === 1 ? "it" : "them"}, run the search and save it again.
            </p>
          ) : null}
          {problem || error ? <Alert tone="error">{problem || error}</Alert> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={busy}>Save filters</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
