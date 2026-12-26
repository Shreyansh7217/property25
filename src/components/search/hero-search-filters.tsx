"use client";

import * as React from "react";
import { X } from "lucide-react";
import { RangeSelector } from "@/components/search/range-selector";
import { BHK_OPTIONS, PG_SHARING_OPTIONS, POSSESSION_OPTIONS } from "@/lib/constants/marketplace";
import {
  COMMERCIAL_PURPOSES,
  FURNISHING_OPTIONS,
  PG_GENDER_OPTIONS,
  POSTED_BY_OPTIONS,
  formatArea,
  formatBudget,
  heroAppliedFilters,
  heroAreaSteps,
  heroBudgetSteps,
  heroFields,
  heroTypeOptions,
  isMonthlyBudget,
  switchHeroCategory,
  type HeroSearchState,
} from "@/lib/search/hero-search-model";
import { cn } from "@/lib/utils/cn";

export interface HeroFilterProps {
  state: HeroSearchState;
  update: (change: (state: HeroSearchState) => HeroSearchState) => void;
}

const toggle = <T,>(list: readonly T[], value: T) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

/** A labelled row of toggle chips. */
function ChipGroup<T extends string | number>({
  label,
  title,
  options,
  isActive,
  onToggle,
  stacked,
}: {
  label: string;
  /** Accessible name when it should say more than the visible title. */
  title?: string;
  options: readonly { value: T; label: string }[];
  isActive: (value: T) => boolean;
  onToggle: (value: T) => void;
  /** Title above the chips, with touch-sized chips on phones. */
  stacked?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={title ?? label}
      className={cn("min-w-0", stacked ? "space-y-2.5" : "flex flex-wrap items-center gap-x-3 gap-y-2")}
    >
      <span className="block text-sm font-medium text-slate-blue-700">{label}</span>
      <div className={cn("flex flex-wrap", stacked ? "gap-2" : "gap-1.5")}>
        {options.map((option) => {
          const active = isActive(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(option.value)}
              className={cn(
                "rounded-md border px-3 text-sm font-medium transition-colors duration-fast ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                stacked ? "min-h-11 md:min-h-9" : "min-h-9",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The one filter that matters most in each category, always visible on wider screens. */
export function HeroLeadFilter({ state, update, stacked }: HeroFilterProps & { stacked?: boolean }) {
  const fields = heroFields(state);
  return (
    <>
      {fields.purpose ? (
        <ChipGroup
          label="I want to"
          title="Commercial purpose"
          stacked={stacked}
          options={COMMERCIAL_PURPOSES}
          isActive={(value) => state.commercialPurpose === value}
          onToggle={(value) => update((s) => switchHeroCategory(s, { commercialPurpose: value }))}
        />
      ) : null}
      {fields.bhk ? (
        <ChipGroup
          label="Bedrooms"
          title="BHK Configuration"
          stacked={stacked}
          options={BHK_OPTIONS}
          isActive={(value) => state.bhk.includes(value)}
          onToggle={(value) => update((s) => ({ ...s, bhk: toggle(s.bhk, value) }))}
        />
      ) : null}
      {fields.sharing ? (
        <ChipGroup
          label="Room"
          title="Sharing Preference"
          stacked={stacked}
          options={PG_SHARING_OPTIONS}
          isActive={(value) => state.pgSharing === value}
          onToggle={(value) =>
            update((s) => ({ ...s, pgSharing: s.pgSharing === value ? undefined : value }))
          }
        />
      ) : null}
      {fields.area === "plot" ? (
        <div className={cn(stacked ? "space-y-2.5" : "flex items-center gap-3")}>
          <span className="block shrink-0 text-sm font-medium text-slate-blue-700">Plot size</span>
          <AreaRange state={state} update={update} className={stacked ? undefined : "w-80"} />
        </div>
      ) : null}
    </>
  );
}

function AreaRange({ state, update, className }: HeroFilterProps & { className?: string }) {
  return (
    <RangeSelector
      name={state.intent === "plots" ? "Plot Size" : "Area"}
      min={state.minArea}
      max={state.maxArea}
      steps={heroAreaSteps(state.intent)}
      format={formatArea}
      onChange={({ min, max }) => update((s) => ({ ...s, minArea: min, maxArea: max }))}
      className={className}
    />
  );
}

export function HeroBudgetRange({ state, update, plain }: HeroFilterProps & { plain?: boolean }) {
  return (
    <RangeSelector
      name="Budget"
      min={state.minBudget}
      max={state.maxBudget}
      steps={heroBudgetSteps(state)}
      format={formatBudget}
      onChange={({ min, max }) => update((s) => ({ ...s, minBudget: min, maxBudget: max }))}
      plain={plain}
    />
  );
}

/** Secondary filters. Each group appears only where the results page can apply it. */
export function HeroMoreFilters({ state, update }: HeroFilterProps) {
  const fields = heroFields(state);
  return (
    <>
      {fields.possession ? (
        <ChipGroup
          stacked
          label={state.intent === "projects" ? "Possession stage" : "Possession"}
          title="Possession Status"
          options={POSSESSION_OPTIONS}
          isActive={(value) => state.possession === value}
          onToggle={(value) => update((s) => ({ ...s, possession: s.possession === value ? undefined : value }))}
        />
      ) : null}
      {fields.furnishing ? (
        <ChipGroup
          stacked
          label="Furnishing"
          options={FURNISHING_OPTIONS}
          isActive={(value) => state.furnishing.includes(value)}
          onToggle={(value) => update((s) => ({ ...s, furnishing: toggle(s.furnishing, value) }))}
        />
      ) : null}
      {fields.gender ? (
        <ChipGroup
          stacked
          label="Residents"
          options={PG_GENDER_OPTIONS}
          isActive={(value) => state.pgGender === value}
          onToggle={(value) => update((s) => ({ ...s, pgGender: s.pgGender === value ? undefined : value }))}
        />
      ) : null}
      {fields.area === "carpet" ? (
        <div className="min-w-0 space-y-2.5">
          <span className="block text-sm font-medium text-slate-blue-700">Carpet area</span>
          <AreaRange state={state} update={update} className="md:w-80" />
        </div>
      ) : null}
      {fields.postedBy ? (
        <ChipGroup
          stacked
          label="Posted by"
          options={POSTED_BY_OPTIONS}
          isActive={(value) => state.postedBy.includes(value)}
          onToggle={(value) => update((s) => ({ ...s, postedBy: toggle(s.postedBy, value) }))}
        />
      ) : null}
      {fields.listingChecks ? (
        <ChipGroup
          stacked
          label="Listing"
          options={[
            { value: "verifiedOnly", label: "Verified only" },
            { value: "withPhotos", label: "With photos" },
          ]}
          isActive={(value) => state[value as "verifiedOnly" | "withPhotos"]}
          onToggle={(value) => {
            const key = value as "verifiedOnly" | "withPhotos";
            update((s) => ({ ...s, [key]: !s[key] }));
          }}
        />
      ) : null}
    </>
  );
}

/** Everything in one column, for the phone drawer. */
export function HeroAllFilters({ state, update }: HeroFilterProps) {
  return (
    <div className="space-y-7">
      <HeroLeadFilter state={state} update={update} stacked />
      <div className="space-y-2.5">
        <span className="block text-sm font-medium text-slate-blue-700">
          {isMonthlyBudget(state) ? "Monthly budget" : "Budget"}
        </span>
        <HeroBudgetRange state={state} update={update} />
      </div>
      <ChipGroup
        stacked
        label="Property type"
        options={heroTypeOptions(state).map((option) => ({ value: option.id, label: option.label }))}
        isActive={(value) => state.types.includes(value)}
        onToggle={(value) => update((s) => ({ ...s, types: toggle(s.types, value) }))}
      />
      <HeroMoreFilters state={state} update={update} />
    </div>
  );
}

/** Applied selections, each removable on its own. */
export function HeroAppliedChips({
  state,
  update,
  place,
  className,
}: HeroFilterProps & { place?: "panel"; className?: string }) {
  const applied = heroAppliedFilters(state).filter((item) => !place || item.place === place);
  if (applied.length === 0) return null;
  return (
    <ul aria-label="Applied filters" className={cn("flex flex-wrap gap-1.5", className)}>
      {applied.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-label={`Remove ${item.label}`}
            onClick={() => update(item.remove)}
            className="p25-hit-area inline-flex min-h-8 items-center gap-1.5 rounded-md bg-primary-subtle pl-2.5 pr-2 text-xs font-medium text-primary transition-colors duration-fast hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.label}
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
