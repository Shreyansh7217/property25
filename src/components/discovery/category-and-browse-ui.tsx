"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  Compass,
  IndianRupee,
  Layers,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { resolveCategoryImage } from "@/lib/constants/media-assets";
import {
  BHK_OPTIONS,
  POSSESSION_OPTIONS,
  SEARCH_INTENT_TABS,
} from "@/lib/constants/marketplace";
import { buildSearchQueryString, type PropertyTypeValue } from "@/validations/search";
import type { PublicCategoryDto } from "@/modules/taxonomy/service";
import { cn } from "@/lib/utils/cn";

export interface DiscoveryCategoryItem {
  id: string;
  code: string;
  slug: string;
  name: string;
  description: string;
  icon: string | null;
  imageUrl: string | null;
  activePropertyCount: number;
  propertyTypeCount: number;
  allowedPurposes: readonly { code: string; name: string }[];
  propertyTypes: readonly {
    id: string;
    slug: string;
    name: string;
    legacyPropertyType: PropertyTypeValue | null;
  }[];
  href: string;
}

export function PropertyCategoryCard({
  category,
}: {
  category: DiscoveryCategoryItem;
}) {
  const imageSrc = resolveCategoryImage(category.slug || category.code, category.imageUrl);

  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-elevated">
      <Link href={category.href} className="block focus-visible:outline-none">
        <div className="relative overflow-hidden border-b border-border/70 bg-section">
          <MarketplaceImage
            src={imageSrc}
            alt={category.name}
            fallbackVariant="category"
            fallbackLabel={category.name}
            aspectClassName="aspect-[16/10]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg border border-white/40 bg-surface/95 text-accent shadow-subtle backdrop-blur-sm">
            <TaxonomyIcon name={category.icon} className="h-4 w-4" />
          </div>
          {category.activePropertyCount > 0 ? (
            <span className="absolute right-3 top-3 rounded-full bg-surface/95 px-2.5 py-0.5 text-[11px] font-semibold text-primary shadow-subtle backdrop-blur-sm">
              {category.activePropertyCount}{" "}
              {category.activePropertyCount === 1 ? "Listing" : "Listings"}
            </span>
          ) : null}
        </div>

        <div className="space-y-2 p-5 pb-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-foreground transition-colors group-hover:text-accent">
              {category.name}
            </h3>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
              aria-hidden="true"
            />
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {category.description}
          </p>
        </div>
      </Link>

      <div className="space-y-3 px-5 pb-5 pt-1">
        {category.propertyTypes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {category.propertyTypes.slice(0, 4).map((pt) => (
              <Link
                key={pt.id}
                href={`/properties?category=${encodeURIComponent(category.slug)}&type=${encodeURIComponent(pt.slug)}`}
                className="rounded-md border border-border bg-section px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:border-accent/40 hover:text-accent"
              >
                {pt.name}
              </Link>
            ))}
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs">
          <span className="text-muted-foreground">
            {category.allowedPurposes.map((p) => p.name).join(" · ")}
          </span>
          <Link
            href={category.href}
            className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
          >
            <span>Explore</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PropertyCategoryGrid({
  categories,
}: {
  categories: readonly DiscoveryCategoryItem[];
}) {
  if (categories.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat) => (
        <PropertyCategoryCard key={cat.id} category={cat} />
      ))}
    </div>
  );
}

/**
 * Category-Specific Quick Filter Bar:
 * - Residential: Purpose (Buy/Rent), City, Subtype, BHK, Possession
 * - Commercial: Purpose (Buy/Lease/Rent), City, Subtype, Budget (OMITS BHK)
 * - Plots / Land: City, Subtype, Budget (OMITS BHK & Furnishing)
 * - PG / Co-living: City, Subtype, Monthly Budget (OMITS Buy & BHK)
 */
export function CategoryQuickFilters({
  category,
  cities,
}: {
  category: PublicCategoryDto;
  cities: readonly { name: string; slug: string }[];
}) {
  const router = useRouter();
  const isResidential = category.code === "RESIDENTIAL";
  const isPg = category.code === "PG_COLIVING";
  const isPlot = category.code === "LAND_PLOTS";
  const isCommercial =
    category.code === "COMMERCIAL" ||
    category.code === "COWORKING" ||
    category.code === "INDUSTRIAL";

  const [purpose, setPurpose] = React.useState(
    category.allowedPurposes[0]?.code ?? (isPg ? "RENT" : "BUY")
  );
  const [city, setCity] = React.useState("");
  const [typeSlug, setTypeSlug] = React.useState("");
  const [bhk, setBhk] = React.useState<number | null>(null);
  const [possession, setPossession] = React.useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    params.set("purpose", purpose.toLowerCase());
    params.set("category", category.slug);
    if (typeSlug) params.set("type", typeSlug);
    if (city) params.set("city", city);
    if (isResidential && bhk) params.set("bhk", String(bhk));
    if ((isResidential || isCommercial) && possession) params.set("possession", possession);
    router.push(`/properties?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Filter ${category.name} properties`}
      className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* Purpose when multiple are allowed */}
        {category.allowedPurposes.length > 1 ? (
          <div className="lg:col-span-2">
            <label
              htmlFor="cat-filter-purpose"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Intent
            </label>
            <select
              id="cat-filter-purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as typeof purpose)}
              className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
            >
              {category.allowedPurposes.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {/* City */}
        <div className={category.allowedPurposes.length > 1 ? "lg:col-span-3" : "lg:col-span-4"}>
          <label
            htmlFor="cat-filter-city"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            City
          </label>
          <select
            id="cat-filter-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All Supported Cities</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Subtype */}
        <div className="lg:col-span-3">
          <label
            htmlFor="cat-filter-type"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            {category.name} Subtype
          </label>
          <select
            id="cat-filter-type"
            value={typeSlug}
            onChange={(e) => setTypeSlug(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All {category.name} Types</option>
            {(category.propertyTypes ?? []).map((pt) => (
              <option key={pt.id} value={pt.slug}>
                {pt.name}
              </option>
            ))}
          </select>
        </div>

        {/* Possession (Residential & Commercial only — never Plots or PG) */}
        {(isResidential || isCommercial) && !isPlot && !isPg ? (
          <div className="lg:col-span-2">
            <label
              htmlFor="cat-filter-possession"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Possession
            </label>
            <select
              id="cat-filter-possession"
              value={possession}
              onChange={(e) => setPossession(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
            >
              <option value="">Any Status</option>
              {POSSESSION_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="flex items-end lg:col-span-2">
          <Button
            type="submit"
            variant="accent"
            className="h-11 w-full gap-1.5 rounded-xl font-semibold shadow-subtle"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Explore</span>
          </Button>
        </div>
      </div>

      {/* Residential BHK chips — strictly omitted on Plots, Commercial, and PG */}
      {isResidential ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Bedrooms:
          </span>
          {BHK_OPTIONS.map((opt) => {
            const active = bhk === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setBhk(active ? null : opt.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-section text-primary hover:border-slate-300"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </form>
  );
}

/**
 * Browse By Intent — Segmented discovery cards connecting cleanly to supported routes
 */
export function BrowseByIntent({
  cityName,
}: {
  cityName?: string;
}) {
  return (
    <section aria-labelledby="browse-by-intent-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2
            id="browse-by-intent-heading"
            className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
          >
            Browse by Intent{cityName ? ` in ${cityName}` : ""}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Select how you want to transact without mixing incompatible residential and commercial filters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {SEARCH_INTENT_TABS.map((tab) => {
          const href =
            tab.intent === "projects"
              ? cityName
                ? `/projects?city=${encodeURIComponent(cityName)}`
                : "/projects"
              : `/search?${buildSearchQueryString({
                  intent: tab.intent,
                  city: cityName,
                  page: 1,
                })}`;

          return (
            <Link
              key={tab.intent}
              href={href}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                  {tab.intent === "projects" ? (
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  ) : tab.intent === "plots" ? (
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3">
                <p className="font-display text-sm font-bold text-primary group-hover:text-accent">
                  {tab.label}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                  {tab.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Browse By Configuration (1 BHK – 5+ BHK) — Reuses search route & preserves city/intent
 */
export function BrowseByConfiguration({
  cityName,
  intent = "buy",
}: {
  cityName?: string;
  intent?: "buy" | "rent";
}) {
  return (
    <section
      aria-labelledby="browse-by-config-heading"
      className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="browse-by-config-heading"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
          >
            <BedDouble className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>
              Browse by Configuration{cityName ? ` in ${cityName}` : ""}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Jump straight into residential apartments, homes, and villas matching your room requirement.
          </p>
        </div>
        <Badge variant="outline" className="text-[11px] font-medium">
          {intent === "rent" ? "For Rent" : "For Sale"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {BHK_OPTIONS.map((option) => {
          const href = `/search?${buildSearchQueryString({
            intent,
            city: cityName,
            bhk: [option.value],
            page: 1,
          })}`;
          return (
            <Link
              key={option.value}
              href={href}
              className="group flex items-center justify-between rounded-xl border border-border bg-section/60 px-4 py-3 text-sm font-semibold text-primary transition-all hover:border-accent/40 hover:bg-surface hover:text-accent hover:shadow-subtle"
            >
              <span>{option.label}</span>
              <ArrowRight
                className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

interface BudgetShortcutRange {
  id: string;
  label: string;
  caption: string;
  minPrice?: number;
  maxPrice?: number;
}

const BUY_BUDGET_SHORTCUTS: readonly BudgetShortcutRange[] = [
  { id: "under-50l", label: "Under ₹50 L", caption: "Entry & value homes", maxPrice: 5_000_000 },
  {
    id: "50l-1cr",
    label: "₹50 L – ₹1 Cr",
    caption: "Mid-segment residences",
    minPrice: 5_000_000,
    maxPrice: 10_000_000,
  },
  {
    id: "1cr-2cr",
    label: "₹1 Cr – ₹2 Cr",
    caption: "Spacious family homes",
    minPrice: 10_000_000,
    maxPrice: 20_000_000,
  },
  {
    id: "above-2cr",
    label: "Above ₹2 Cr",
    caption: "Luxury residences & villas",
    minPrice: 20_000_000,
  },
];

const RENT_BUDGET_SHORTCUTS: readonly BudgetShortcutRange[] = [
  { id: "rent-under-25k", label: "Under ₹25,000", caption: "Monthly rentals", maxPrice: 25_000 },
  {
    id: "rent-25k-50k",
    label: "₹25,000 – ₹50,000",
    caption: "1–2 BHK & studio homes",
    minPrice: 25_000,
    maxPrice: 50_000,
  },
  {
    id: "rent-50k-1l",
    label: "₹50,000 – ₹1 Lakh",
    caption: "Premium apartments",
    minPrice: 50_000,
    maxPrice: 100_000,
  },
  {
    id: "rent-above-1l",
    label: "Above ₹1 Lakh",
    caption: "Luxury & executive homes",
    minPrice: 100_000,
  },
];

/**
 * Browse By Budget — Buy/Rent-aware ranges preserving selected city & exact min/max query params
 */
export function BrowseByBudget({
  cityName,
  defaultIntent = "buy",
}: {
  cityName?: string;
  defaultIntent?: "buy" | "rent";
}) {
  const [mode, setMode] = React.useState<"buy" | "rent">(defaultIntent);
  const ranges = mode === "rent" ? RENT_BUDGET_SHORTCUTS : BUY_BUDGET_SHORTCUTS;

  return (
    <section
      aria-labelledby="browse-by-budget-heading"
      className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="browse-by-budget-heading"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
          >
            <IndianRupee className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>
              Browse by Budget{cityName ? ` in ${cityName}` : ""}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Filter active inventory strictly within your preferred INR range.
          </p>
        </div>

        <div
          role="group"
          aria-label="Budget transaction mode"
          className="inline-flex rounded-lg border border-border bg-section p-0.5"
        >
          <button
            type="button"
            aria-pressed={mode === "buy"}
            onClick={() => setMode("buy")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition",
              mode === "buy"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            Buy
          </button>
          <button
            type="button"
            aria-pressed={mode === "rent"}
            onClick={() => setMode("rent")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition",
              mode === "rent"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            Rent
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ranges.map((range) => {
          const href = `/search?${buildSearchQueryString({
            intent: mode,
            city: cityName,
            minPrice: range.minPrice,
            maxPrice: range.maxPrice,
            page: 1,
          })}`;
          return (
            <Link
              key={range.id}
              href={href}
              className="group flex items-center justify-between rounded-xl border border-border bg-section/60 p-4 transition-all hover:border-accent/40 hover:bg-surface hover:shadow-subtle"
            >
              <div>
                <p className="font-display text-base font-bold text-primary group-hover:text-accent">
                  {range.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{range.caption}</p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
