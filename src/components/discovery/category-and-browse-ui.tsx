"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  ChevronDown,
  Compass,
  IndianRupee,
  Layers,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { resolveCategoryImage } from "@/lib/constants/media-assets";
import {
  BHK_OPTIONS,
  POSSESSION_OPTIONS,
  SEARCH_INTENT_TABS,
} from "@/lib/constants/marketplace";
import {
  resolveCategoryLandingPresentation,
  type CategoryBudgetShortcut,
} from "@/lib/marketplace/category-capabilities";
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
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated">
      <Link
        href={category.href}
        onClick={() => startNavigationProgress()}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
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
          <div className="absolute left-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg border border-white/40 bg-surface/95 text-slate-blue-700 shadow-subtle backdrop-blur-sm">
            <TaxonomyIcon name={category.icon} className="h-4 w-4" />
          </div>
          {category.activePropertyCount > 0 ? (
            <span className="absolute right-3 top-3 rounded-md bg-inverse/85 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-subtle backdrop-blur-sm tabular-nums">
              {category.activePropertyCount}{" "}
              {category.activePropertyCount === 1 ? "Listing" : "Listings"}
            </span>
          ) : null}
        </div>

        <div className="space-y-2 p-5 pb-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-foreground transition-colors group-hover:text-primary">
              {category.name}
            </h3>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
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
                onClick={() => startNavigationProgress()}
                className="rounded-md border border-border bg-warm/50 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-slate-blue-400 hover:bg-warm hover:text-primary"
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
            onClick={() => startNavigationProgress()}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <span>Explore</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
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

const SELECT_CLASS =
  "h-11 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-9 text-sm font-medium text-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

/**
 * Category-Specific Quick Filter Bar (Property25 Phase 22):
 * - Residential: Purpose (Buy/Rent), City, Subtype, Possession, BHK
 * - Commercial / Industrial: Purpose (Buy/Rent/Lease), City, Subtype, Possession (OMITS BHK)
 * - Coworking: Purpose (Lease/Rent), City, Subtype (OMITS BHK & Possession)
 * - Plots / Land: Purpose (Buy/Lease), City, Land Category (OMITS BHK & Possession)
 * - PG / Co-living: City, Format (OMITS Buy & BHK)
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
  const isCoworking = category.code === "COWORKING";
  const isCommercial =
    category.code === "COMMERCIAL" || category.code === "INDUSTRIAL";

  const [purpose, setPurpose] = React.useState(
    category.allowedPurposes[0]?.code ?? (isPg ? "RENT" : "BUY")
  );
  const [city, setCity] = React.useState("");
  const [typeSlug, setTypeSlug] = React.useState("");
  const [bhk, setBhk] = React.useState<number | null>(null);
  const [possession, setPossession] = React.useState("");

  const showPossession =
    (isResidential || isCommercial) &&
    !isPlot &&
    !isPg &&
    !isCoworking &&
    purpose === "BUY";

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    params.set("purpose", purpose.toLowerCase());
    params.set("category", category.slug);
    if (typeSlug) params.set("type", typeSlug);
    if (city) params.set("city", city);
    if (isResidential && bhk) params.set("bhk", String(bhk));
    if (showPossession && possession) params.set("possession", possession);
    startNavigationProgress();
    router.push(`/properties?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Filter ${category.name} properties`}
      className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      {/* Inline Segmented Transaction Switcher when multiple purposes exist */}
      {category.allowedPurposes.length > 1 ? (
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-border/75 pb-3">
          <div
            role="group"
            aria-label={`${category.name} transaction intent`}
            className="inline-flex rounded-[10px] border border-border bg-warm/50 p-1"
          >
            {category.allowedPurposes.map((p) => {
              const active = purpose === p.code;
              return (
                <button
                  key={p.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPurpose(p.code)}
                  className={cn(
                    "rounded-[8px] px-4 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-primary text-white shadow-sm"
                      : "text-foreground/80 hover:bg-surface hover:text-foreground"
                  )}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] font-medium text-muted-foreground">
            {isPlot
              ? "Plots & land filters — residential BHK hidden"
              : isCommercial || isCoworking
                ? "Commercial & lease filters — residential BHK hidden"
                : "Tailored filters for this category"}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* City */}
        <div className={showPossession ? "lg:col-span-4" : "lg:col-span-5"}>
          <label
            htmlFor="cat-filter-city"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            City
          </label>
          <div className="relative">
            <select
              id="cat-filter-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="">All Supported Cities</option>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Subtype */}
        <div className={showPossession ? "lg:col-span-4" : "lg:col-span-5"}>
          <label
            htmlFor="cat-filter-type"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {isPlot ? "Land Category" : `${category.name} Type`}
          </label>
          <div className="relative">
            <select
              id="cat-filter-type"
              value={typeSlug}
              onChange={(e) => setTypeSlug(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="">All {category.name} Types</option>
              {(category.propertyTypes ?? []).map((pt) => (
                <option key={pt.id} value={pt.slug}>
                  {pt.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Possession (Buy Residential & Buy Commercial/Industrial only — never Plots, PG, or Leases) */}
        {showPossession ? (
          <div className="lg:col-span-2">
            <label
              htmlFor="cat-filter-possession"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
            >
              Possession
            </label>
            <div className="relative">
              <select
                id="cat-filter-possession"
                value={possession}
                onChange={(e) => setPossession(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Any Status</option>
                {POSSESSION_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </div>
        ) : null}

        <div className="flex items-end lg:col-span-2">
          <Button
            type="submit"
            variant="primary"
            className="h-11 w-full gap-1.5 rounded-[10px] font-semibold shadow-subtle"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Explore</span>
          </Button>
        </div>
      </div>

      {/* Residential BHK chips — strictly omitted on Plots, Commercial, Coworking, Industrial, and PG */}
      {isResidential ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/75 pt-3">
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
                  "rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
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
              onClick={() => startNavigationProgress()}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-warm text-slate-blue-700">
                  {tab.intent === "projects" ? (
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  ) : tab.intent === "plots" ? (
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3">
                <p className="font-display text-sm font-bold text-foreground transition-colors group-hover:text-primary">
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
      className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="browse-by-config-heading"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
          >
            <BedDouble className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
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
              onClick={() => startNavigationProgress()}
              className="group flex items-center justify-between rounded-[10px] border border-border bg-warm/45 px-4 py-3 text-sm font-semibold text-foreground transition-all hover:border-slate-blue-400 hover:bg-surface hover:text-primary hover:shadow-subtle"
            >
              <span>{option.label}</span>
              <ArrowRight
                className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const DEFAULT_BUY_BUDGET_SHORTCUTS: readonly CategoryBudgetShortcut[] = [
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

const DEFAULT_RENT_BUDGET_SHORTCUTS: readonly CategoryBudgetShortcut[] = [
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
 * Category-Aware Browse By Budget (Property25 Phase 22):
 * - Adapts budget brackets, captions, and destination URLs strictly to the active category
 *   (Commercial Buy/Lease, Industrial Buy/Lease, Land/Plots Buy/Lease, Coworking Lease, or Residential Buy/Rent).
 * - Preserves 100% backward compatibility when `categoryCode` / `categorySlug` are omitted.
 */
export function BrowseByBudget({
  cityName,
  defaultIntent = "buy",
  categoryCode,
  categorySlug,
  columns = 4,
}: {
  cityName?: string;
  defaultIntent?: "buy" | "rent" | "lease";
  categoryCode?: string;
  categorySlug?: string;
  columns?: 2 | 4;
}) {
  const normalizedCat = (categoryCode ?? "").toUpperCase();
  const isCommercialOrLand =
    normalizedCat === "COMMERCIAL" ||
    normalizedCat === "INDUSTRIAL" ||
    normalizedCat === "LAND_PLOTS";
  const isCoworking = normalizedCat === "COWORKING";
  const isPg = normalizedCat === "PG_COLIVING";

  const initialMode: "buy" | "rent" | "lease" = isCoworking
    ? "lease"
    : isPg
      ? "rent"
      : defaultIntent;

  const [mode, setMode] = React.useState<"buy" | "rent" | "lease">(initialMode);

  const catPresentation = categoryCode
    ? resolveCategoryLandingPresentation(categoryCode, categoryCode, "")
    : null;

  const ranges: readonly CategoryBudgetShortcut[] = catPresentation
    ? mode === "buy"
      ? catPresentation.buyBudgetShortcuts
      : catPresentation.leaseRentBudgetShortcuts
    : mode === "rent"
      ? DEFAULT_RENT_BUDGET_SHORTCUTS
      : DEFAULT_BUY_BUDGET_SHORTCUTS;

  const buildBudgetHref = (range: CategoryBudgetShortcut): string => {
    if (categorySlug) {
      const params = new URLSearchParams();
      params.set("purpose", mode);
      params.set("category", categorySlug);
      if (cityName) params.set("city", cityName);
      if (range.minPrice !== undefined) params.set("minPrice", String(range.minPrice));
      if (range.maxPrice !== undefined) params.set("maxPrice", String(range.maxPrice));
      return `/properties?${params.toString()}`;
    }
    return `/search?${buildSearchQueryString({
      intent: mode === "lease" ? "rent" : mode,
      city: cityName,
      minPrice: range.minPrice,
      maxPrice: range.maxPrice,
      page: 1,
    })}`;
  };

  return (
    <section
      aria-labelledby="browse-by-budget-heading"
      className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="browse-by-budget-heading"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
          >
            <IndianRupee className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
            <span>
              Browse by Budget{cityName ? ` in ${cityName}` : ""}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isCommercialOrLand
              ? "Filter published spaces by outright purchase value or monthly lease tariff in INR."
              : isCoworking
                ? "Compare monthly coworking desk and private cabin tariffs in INR."
                : "Filter active inventory strictly within your preferred INR range."}
          </p>
        </div>

        {!isPg && !isCoworking ? (
          <div
            role="group"
            aria-label="Budget transaction mode"
            className="inline-flex rounded-[10px] border border-border bg-warm/50 p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "buy"}
              onClick={() => setMode("buy")}
              className={cn(
                "rounded-[8px] px-3 py-1.5 text-xs font-semibold transition",
                mode === "buy"
                  ? "bg-primary text-white shadow-sm"
                  : "text-foreground/80 hover:bg-surface hover:text-foreground"
              )}
            >
              Buy
            </button>
            <button
              type="button"
              aria-pressed={mode === (isCommercialOrLand ? "lease" : "rent")}
              onClick={() => setMode(isCommercialOrLand ? "lease" : "rent")}
              className={cn(
                "rounded-[8px] px-3 py-1.5 text-xs font-semibold transition",
                mode === (isCommercialOrLand ? "lease" : "rent")
                  ? "bg-primary text-white shadow-sm"
                  : "text-foreground/80 hover:bg-surface hover:text-foreground"
              )}
            >
              {isCommercialOrLand ? "Lease / Rent" : "Rent"}
            </button>
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-3 sm:grid-cols-2",
          columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-2"
        )}
      >
        {ranges.map((range) => (
          <Link
            key={range.id}
            href={buildBudgetHref(range)}
            onClick={() => startNavigationProgress()}
            className="group flex items-center justify-between gap-2 rounded-[10px] border border-border bg-warm/45 px-4 py-3.5 transition-all hover:border-slate-blue-400 hover:bg-surface hover:shadow-subtle"
          >
            <div className="min-w-0">
              <p className="whitespace-nowrap font-display text-[15px] font-bold text-foreground transition-colors group-hover:text-primary tabular-nums">
                {range.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{range.caption}</p>
            </div>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
