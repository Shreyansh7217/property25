"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building,
  CheckCircle2,
  Compass,
  Database,
  Layers,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { resolveCategoryImage, resolveCityImage } from "@/lib/constants/media-assets";
import { buildPropertyDiscoveryUrl } from "@/validations/search";
import type {
  PublicCategoryDto,
  PublicListingPurposeDto,
  PublicPropertyTypeDto,
} from "@/modules/taxonomy/service";
import type {
  PublicCityOrRegionDto,
  PublicLocalityDto,
} from "@/modules/locations/service";
import type { ResolvedPropertyField } from "@/modules/taxonomy/field-engine";
import type { DatabaseConnectionStatus, LocationSuggestionItem } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface CategoryBrowseCmsContent {
  headingTemplate: string;
  introText: string;
  helpTitle?: string | null;
  helpBody?: string | null;
  editorialBannerTitle?: string | null;
  editorialBannerBody?: string | null;
  editorialBannerHref?: string | null;
  editorialBannerCtaLabel?: string | null;
  showFieldReadinessPanel: boolean;
  showEditorialBanner: boolean;
  showHelpSection: boolean;
  categoryDescriptions?: Record<string, string>;
  faqs?: Array<{ question: string; answer: string }>;
}

export interface CategoryDiscoveryBrowserProps {
  dbStatus: DatabaseConnectionStatus;
  purposes: readonly PublicListingPurposeDto[];
  categories: readonly PublicCategoryDto[];
  citiesAndRegions: readonly PublicCityOrRegionDto[];
  localities: readonly PublicLocalityDto[];
  selectedPurpose: string | null;
  selectedCategorySlug: string | null;
  selectedTypeSlug: string | null;
  selectedRegionSlug: string | null;
  selectedCitySlug: string | null;
  selectedLocalityName: string | null;
  resolvedAliasNotice: string | null;
  urlWarnings: readonly string[];
  fieldSchema: {
    fields: readonly ResolvedPropertyField[];
    schemaVersion: number;
  };
  cmsConfig: CategoryBrowseCmsContent | null;
}

const GROUP_LABELS: Record<string, string> = {
  CONFIGURATION: "Configuration & Rooms",
  AREA_DIMENSIONS: "Area & Dimensions",
  BUILDING_FLOOR: "Building & Floors",
  PRICING_TERMS: "Pricing & Lease Terms",
  SPECIFICATIONS: "Specifications",
  APPROVALS_LEGAL: "Approvals & Ownership",
  FACILITIES_AMENITIES: "Amenities & Utilities",
  RULES_AVAILABILITY: "Rules & Availability",
  GENERAL: "General Details",
};

function interpolateHeading(
  template: string,
  params: { purpose: string; category: string; type: string; location: string }
): string {
  return template
    .replaceAll("{purpose}", params.purpose)
    .replaceAll("{category}", params.category)
    .replaceAll("{type}", params.type)
    .replaceAll("{location}", params.location)
    .replace(/\s+/g, " ")
    .trim();
}

export function CategoryDiscoveryBrowser({
  dbStatus,
  purposes,
  categories,
  citiesAndRegions,
  localities,
  selectedPurpose,
  selectedCategorySlug,
  selectedTypeSlug,
  selectedRegionSlug,
  selectedCitySlug,
  selectedLocalityName,
  resolvedAliasNotice,
  urlWarnings,
  fieldSchema,
  cmsConfig,
}: CategoryDiscoveryBrowserProps) {
  const router = useRouter();
  const [localityInput, setLocalityInput] = React.useState(
    selectedLocalityName ?? ""
  );

  React.useEffect(() => {
    setLocalityInput(selectedLocalityName ?? "");
  }, [selectedLocalityName]);

  const activeCategory = React.useMemo(
    () => categories.find((c) => c.slug === selectedCategorySlug) ?? categories[0] ?? null,
    [categories, selectedCategorySlug]
  );

  const availableTypes: PublicPropertyTypeDto[] = React.useMemo(
    () => activeCategory?.propertyTypes ?? [],
    [activeCategory]
  );

  const activeType = React.useMemo(
    () =>
      availableTypes.find((t) => t.slug === selectedTypeSlug) ??
      availableTypes[0] ??
      null,
    [availableTypes, selectedTypeSlug]
  );

  const eligiblePurposeCodes = React.useMemo(() => {
    if (activeType && activeType.allowedPurposes.length > 0) {
      return new Set(activeType.allowedPurposes.map((p) => p.code));
    }
    if (activeCategory && activeCategory.allowedPurposes.length > 0) {
      return new Set(activeCategory.allowedPurposes.map((p) => p.code));
    }
    return new Set(purposes.map((p) => p.code));
  }, [activeType, activeCategory, purposes]);

  const effectivePurposeCode =
    selectedPurpose && eligiblePurposeCodes.has(selectedPurpose.toUpperCase() as "BUY" | "RENT" | "LEASE")
      ? selectedPurpose.toUpperCase()
      : activeType?.allowedPurposes[0]?.code ??
        activeCategory?.allowedPurposes[0]?.code ??
        purposes[0]?.code ??
        "BUY";

  const activeLocationObj = React.useMemo(() => {
    if (selectedRegionSlug) {
      return citiesAndRegions.find(
        (loc) => loc.kind === "SEARCH_REGION" && loc.slug === selectedRegionSlug
      );
    }
    if (selectedCitySlug) {
      return citiesAndRegions.find(
        (loc) => loc.kind === "CITY" && loc.slug === selectedCitySlug
      );
    }
    return null;
  }, [citiesAndRegions, selectedRegionSlug, selectedCitySlug]);

  const navigateWith = (next: {
    purpose?: string | null;
    category?: string | null;
    type?: string | null;
    region?: string | null;
    city?: string | null;
    locality?: string | null;
  }) => {
    const url = buildPropertyDiscoveryUrl({
      purpose: next.purpose !== undefined ? next.purpose : effectivePurposeCode.toLowerCase(),
      category: next.category !== undefined ? next.category : activeCategory?.slug,
      type: next.type !== undefined ? next.type : activeType?.slug,
      region: next.region !== undefined ? next.region : selectedRegionSlug,
      city: next.city !== undefined ? next.city : selectedCitySlug,
      locality: next.locality !== undefined ? next.locality : selectedLocalityName,
    });
    router.push(url);
  };

  const handleSelectLocationChoice = (slugOrAll: string) => {
    if (slugOrAll === "ALL_INDIA") {
      navigateWith({ region: null, city: null, locality: null });
      return;
    }
    const found = citiesAndRegions.find((c) => c.slug === slugOrAll);
    if (!found) return;
    if (found.kind === "SEARCH_REGION") {
      navigateWith({ region: found.slug, city: null, locality: null });
    } else {
      navigateWith({ region: null, city: found.slug, locality: null });
    }
  };

  const handleSelectSuggestion = (item: LocationSuggestionItem) => {
    if (item.kind === "SEARCH_REGION" && item.slug) {
      navigateWith({ region: item.slug, city: null, locality: null });
      return;
    }
    if (item.kind === "CITY" && item.slug) {
      navigateWith({ region: null, city: item.slug, locality: null });
      return;
    }
    const matchedCity = citiesAndRegions.find(
      (c) => c.kind === "CITY" && c.name.toLowerCase() === item.city.toLowerCase()
    );
    navigateWith({
      region: null,
      city: matchedCity?.slug ?? item.city.toLowerCase(),
      locality: item.locality,
    });
  };

  const groupedFields = React.useMemo(() => {
    const map = new Map<string, ResolvedPropertyField[]>();
    for (const field of fieldSchema.fields) {
      if (!field.currentlyVisible) continue;
      const group = field.sectionName || field.groupKey || "GENERAL";
      const arr = map.get(group) ?? [];
      arr.push(field);
      map.set(group, arr);
    }
    return Array.from(map.entries());
  }, [fieldSchema.fields]);

  const purposeLabel =
    purposes.find((p) => p.code === effectivePurposeCode)?.name ??
    effectivePurposeCode;
  const locationLabel = selectedLocalityName
    ? `${selectedLocalityName}, ${activeLocationObj?.name ?? selectedCitySlug ?? "India"}`
    : activeLocationObj?.name ?? "All India";
  const computedHeading = cmsConfig?.headingTemplate
    ? interpolateHeading(cmsConfig.headingTemplate, {
        purpose: purposeLabel,
        category: activeCategory?.name ?? "Property",
        type: activeType?.name ?? activeCategory?.name ?? "Properties",
        location: locationLabel,
      })
    : `${purposeLabel} ${activeType?.name ?? activeCategory?.name ?? "Properties"} in ${locationLabel}`;

  const legacySearchIntent =
    effectivePurposeCode === "RENT"
      ? "rent"
      : activeCategory?.code === "COMMERCIAL" || activeCategory?.code === "COWORKING" || activeCategory?.code === "INDUSTRIAL"
        ? "commercial"
        : activeCategory?.code === "PG_COLIVING"
          ? "pg"
          : activeCategory?.code === "LAND_PLOTS"
            ? "plots"
            : "buy";

  const legacySearchHref = `/search?intent=${legacySearchIntent}${
    activeLocationObj?.kind === "CITY"
      ? `&city=${encodeURIComponent(activeLocationObj.name)}`
      : ""
  }${selectedLocalityName ? `&locality=${encodeURIComponent(selectedLocalityName)}` : ""}`;

  return (
    <div className="min-h-[82vh] bg-background py-8 sm:py-10">
      <div className="container space-y-8">
        {/* Top Hero & Purpose Strip */}
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="p-5 sm:p-7 lg:col-span-8">
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent" className="px-2.5 py-0.5">
                      <Compass className="mr-1 h-3 w-3" aria-hidden="true" />
                      <span>Property Taxonomy & Location Explorer</span>
                    </Badge>
                    <Badge variant="outline" className="text-[11px] font-normal">
                      <Database className="mr-1 h-3 w-3 text-accent" aria-hidden="true" />
                      {dbStatus === "connected"
                        ? "Live Marketplace Taxonomy"
                        : "Reference Taxonomy Preview"}
                    </Badge>
                  </div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {computedHeading}
                  </h1>
                  <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    {cmsConfig?.categoryDescriptions?.[activeCategory?.code ?? ""] ??
                      activeCategory?.description ??
                      cmsConfig?.introText ??
                      "Select a listing purpose, property category, subtype, and verified Indian location."}
                  </p>
                </div>

                {/* Listing Purpose Pills */}
                <div className="shrink-0 space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Listing Purpose
                  </span>
                  <div
                    role="group"
                    aria-label="Select listing purpose"
                    className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface-muted/60 p-1.5"
                  >
                    {purposes.map((purpose) => {
                      const isAllowed = eligiblePurposeCodes.has(purpose.code);
                      const isActive = effectivePurposeCode === purpose.code;
                      return (
                        <button
                          key={purpose.id}
                          type="button"
                          disabled={!isAllowed}
                          aria-pressed={isActive}
                          title={
                            isAllowed
                              ? purpose.description ?? purpose.name
                              : `${purpose.name} is not applicable for ${activeType?.name ?? activeCategory?.name}`
                          }
                          onClick={() =>
                            navigateWith({ purpose: purpose.code.toLowerCase() })
                          }
                          className={cn(
                            "h-9 rounded-lg px-4 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                            isActive
                              ? "bg-primary text-primary-foreground shadow-subtle"
                              : isAllowed
                                ? "text-foreground hover:bg-surface"
                                : "cursor-not-allowed text-muted-foreground/45 line-through"
                          )}
                        >
                          {purpose.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="relative border-t border-border bg-surface-muted lg:col-span-4 lg:border-l lg:border-t-0">
              <MarketplaceImage
                src={
                  resolveCategoryImage(
                    activeType?.slug ?? activeCategory?.slug,
                    activeType?.imageUrl ?? activeCategory?.imageUrl
                  ) ??
                  resolveCityImage(activeLocationObj?.slug ?? selectedCitySlug, null) ??
                  "/images/marketplace-hero.jpg"
                }
                alt={`${activeType?.name ?? activeCategory?.name ?? "Property"} architectural showcase`}
                fallbackVariant="category"
                aspectClassName="h-44 sm:h-52 lg:h-full"
                sizes="(max-width: 1024px) 100vw, 33vw"
                hoverZoom={false}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-4 pb-3 pt-10 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-inverse-foreground">
                  {activeCategory?.name ?? "Category Showcase"}
                </p>
                <p className="truncate text-sm font-semibold">
                  {activeType?.name ?? activeLocationObj?.name ?? "All India Directory"}
                </p>
              </div>
            </div>
          </div>
          <div className="px-5 pb-5 sm:px-7 sm:pb-7">

          {/* Notices & Alias Resolution */}
          {resolvedAliasNotice ? (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-lg border border-accent/25 bg-accent-subtle px-3.5 py-2.5 text-xs font-medium text-foreground"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>{resolvedAliasNotice}</span>
            </div>
          ) : null}

          {urlWarnings.length > 0 ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs text-foreground"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <div className="space-y-0.5">
                {urlWarnings.map((warning) => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            </div>
          ) : null}

          {/* Location Discovery Controls */}
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-5 lg:grid-cols-[240px_minmax(0,1fr)_auto]">
            <div>
              <label htmlFor="properties-city-select" className="sr-only">
                Select City or Search Region
              </label>
              <Select
                value={selectedRegionSlug ?? selectedCitySlug ?? "ALL_INDIA"}
                onValueChange={handleSelectLocationChoice}
              >
                <SelectTrigger
                  id="properties-city-select"
                  className="h-11 bg-surface text-sm font-medium"
                >
                  <Building className="mr-2 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <SelectValue placeholder="All India" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_INDIA">All India</SelectItem>
                  {citiesAndRegions.map((item) => (
                    <SelectItem key={`${item.kind}-${item.slug}`} value={item.slug}>
                      {item.name}
                      {item.kind === "SEARCH_REGION"
                        ? " (Region)"
                        : item.stateName
                          ? `, ${item.stateName}`
                          : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <LocationAutocomplete
              id="properties-location-combobox"
              city={activeLocationObj?.name}
              value={localityInput}
              onChange={setLocalityInput}
              onSelectSuggestion={handleSelectSuggestion}
              placeholder="Search city, Delhi NCR region, locality, or alias (e.g. Gurgaon, Whitefield)..."
            />

            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => {
                setLocalityInput("");
                router.push("/properties");
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Selection</span>
            </Button>
          </div>

          {localities.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Popular in {activeLocationObj?.name ?? "India"}:</span>
              </span>
              {localities.slice(0, 8).map((loc) => {
                const isSelected =
                  selectedLocalityName?.toLowerCase() === loc.localityName.toLowerCase();
                return (
                  <button
                    key={loc.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      navigateWith({
                        region: selectedRegionSlug,
                        city: loc.citySlug,
                        locality: isSelected ? null : loc.localityName,
                      })
                    }
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-surface-muted/60 text-foreground hover:border-accent/40 hover:bg-surface"
                    )}
                  >
                    {loc.localityName}
                    {activeLocationObj?.kind === "SEARCH_REGION"
                      ? ` · ${loc.cityName}`
                      : ""}
                  </button>
                );
              })}
            </div>
          ) : null}
          </div>
        </section>

        {/* Primary Categories Navigation */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground sm:text-xl">
                1. Property Category
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Choose a primary asset class to view eligible subtypes and purpose rules.
              </p>
            </div>
            <Link
              href="/search?intent=projects"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-accent/40 hover:text-accent"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Looking for New Projects?</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => {
              const isSelected = activeCategory?.slug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    const nextPurposes = cat.allowedPurposes.map((p) => p.code);
                    const keepPurpose = nextPurposes.includes(
                      effectivePurposeCode as "BUY" | "RENT" | "LEASE"
                    )
                      ? effectivePurposeCode
                      : nextPurposes[0] ?? "BUY";
                    const firstTypeSlug = cat.propertyTypes?.[0]?.slug ?? null;
                    navigateWith({
                      purpose: keepPurpose.toLowerCase(),
                      category: cat.slug,
                      type: firstTypeSlug,
                    });
                  }}
                  className={cn(
                    "group flex flex-col justify-between rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-accent bg-accent-subtle/60 shadow-card"
                      : "border-border bg-surface hover:border-accent/40 hover:shadow-subtle"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-lg border",
                        isSelected
                          ? "border-accent/30 bg-accent text-accent-foreground"
                          : "border-border bg-surface-muted text-accent"
                      )}
                    >
                      <TaxonomyIcon name={cat.icon} className="h-4 w-4" />
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {cat.propertyTypes?.length ?? cat.propertyTypeCount} types
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-semibold text-foreground">
                      {cat.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {cat.allowedPurposes.map((p) => p.name).join(" • ")}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Subtype Selector */}
        {activeCategory ? (
          <section className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
            <div className="flex flex-col justify-between gap-2 border-b border-border pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  2. {activeCategory.name} Subtypes
                </h2>
                <p className="text-xs text-muted-foreground">
                  Canonical subtypes assigned to {activeCategory.name} (including cross-context land/plot types where applicable).
                </p>
              </div>
              {activeCategory.supportsNewProjects ? (
                <Badge variant="secondary" className="w-fit text-[11px]">
                  Supports New Projects integration
                </Badge>
              ) : null}
            </div>

            {availableTypes.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {availableTypes.map((pt) => {
                  const isSelected = activeType?.slug === pt.slug;
                  const typePurposeCodes = pt.allowedPurposes.map((p) => p.code);
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        const nextPurpose = typePurposeCodes.includes(
                          effectivePurposeCode as "BUY" | "RENT" | "LEASE"
                        )
                          ? effectivePurposeCode
                          : typePurposeCodes[0] ?? effectivePurposeCode;
                        navigateWith({
                          purpose: nextPurpose.toLowerCase(),
                          category: activeCategory.slug,
                          type: pt.slug,
                        });
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                          : "border-border bg-background text-foreground hover:border-accent/40 hover:bg-surface-muted"
                      )}
                    >
                      <TaxonomyIcon name={pt.icon} className="h-3.5 w-3.5" />
                      <span>{pt.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                No active subtypes are currently visible in this category.
              </p>
            )}
          </section>
        ) : null}

        {/* Two-column Dynamic Field Readiness + Honest Upcoming Inventory State */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Dynamic Property Field Schema Preview */}
          {(cmsConfig?.showFieldReadinessPanel ?? true) ? (
            <Card className="lg:col-span-7">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
                      <CardTitle className="text-lg">
                        Configured Attributes for {activeType?.name ?? "Selected Type"}
                      </CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Purpose: <strong>{purposeLabel}</strong> · Structured property attributes for this asset class
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {fieldSchema.fields.filter((f) => f.currentlyVisible).length} active fields
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                {groupedFields.length > 0 ? (
                  <div className="space-y-5">
                    {groupedFields.map(([groupKey, groupFields]) => (
                      <div key={groupKey} className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {GROUP_LABELS[groupKey] ?? groupKey.replaceAll("_", " ")}
                        </h3>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {groupFields.map((field) => (
                            <div
                              key={field.id}
                              className="flex flex-col justify-between rounded-lg border border-border bg-surface-muted/35 p-3 text-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-foreground">
                                  {field.label}
                                </span>
                                <Badge
                                  variant={field.isRequired ? "accent" : "outline"}
                                  className="shrink-0 px-1.5 py-0 text-[10px]"
                                >
                                  {field.isRequired ? "Required" : "Optional"}
                                </Badge>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                <span className="rounded bg-surface px-1.5 py-0.5 font-mono">
                                  {field.controlType.toLowerCase()}
                                </span>
                                {field.unitType ? (
                                  <span>Unit: {field.unitType}</span>
                                ) : null}
                                {field.visibilityCondition ? (
                                  <span className="text-accent">Conditional</span>
                                ) : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    {dbStatus === "connected"
                      ? "No custom field configuration is currently mapped to this property type."
                      : "Connect PostgreSQL and run seed to view live configured property fields."}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}

          {/* Right: Honest Empty / Upcoming Inventory State + New Projects Editorial Banner */}
          <div
            className={cn(
              "space-y-6",
              (cmsConfig?.showFieldReadinessPanel ?? true)
                ? "lg:col-span-5"
                : "lg:col-span-12"
            )}
          >
            <Card className="border-border bg-surface">
              <CardHeader className="pb-3">
                <Badge variant="secondary" className="w-fit text-[11px]">
                  Canonical Discovery Context
                </Badge>
                <CardTitle className="pt-2 text-lg">
                  Validated Discovery State Ready
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>
                  Your selection uses canonical taxonomy and Indian location identifiers. Open matching live inventory directly in property search.
                </p>

                <dl className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-muted/40 p-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Purpose</dt>
                    <dd className="font-semibold text-foreground">{purposeLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Category</dt>
                    <dd className="font-semibold text-foreground">
                      {activeCategory?.name ?? "All"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Subtype</dt>
                    <dd className="font-semibold text-foreground">
                      {activeType?.name ?? "All"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Location</dt>
                    <dd className="font-semibold text-foreground">{locationLabel}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Button asChild variant="accent" size="sm">
                    <Link href={legacySearchHref}>
                      <span>Check Existing Listings Feed</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/">Return Home</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {(cmsConfig?.showEditorialBanner ?? true) ? (
              <Card className="border-primary/15 bg-primary text-primary-foreground">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground/75">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>Developer Projects Integration</span>
                  </div>
                  <CardTitle className="pt-1 text-lg text-white">
                    {cmsConfig?.editorialBannerTitle ??
                      "Looking for RERA-Registered Builder Townships?"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs leading-relaxed text-primary-foreground/80 sm:text-sm">
                    {cmsConfig?.editorialBannerBody ??
                      "New builder projects follow a dedicated Project, Tower & Unit architecture separate from individual resale or rental listings."}
                  </p>
                  <Button asChild variant="secondary" size="sm">
                    <Link href={cmsConfig?.editorialBannerHref ?? "/search?intent=projects"}>
                      <span>
                        {cmsConfig?.editorialBannerCtaLabel ?? "Explore New Projects"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>

        {/* CMS Help & FAQ Section */}
        {(cmsConfig?.showHelpSection ?? true) &&
        (cmsConfig?.helpBody || (cmsConfig?.faqs && cmsConfig.faqs.length > 0)) ? (
          <section className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <h2 className="font-display text-lg font-bold text-foreground">
              {cmsConfig?.helpTitle ?? "Property Classification Guide"}
            </h2>
            {cmsConfig?.helpBody ? (
              <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted-foreground">
                {cmsConfig.helpBody}
              </p>
            ) : null}
            {cmsConfig?.faqs && cmsConfig.faqs.length > 0 ? (
              <div className="mt-5 divide-y divide-border rounded-lg border border-border px-4">
                {cmsConfig.faqs.map((faq) => (
                  <details key={faq.question} className="py-3.5">
                    <summary className="cursor-pointer text-sm font-semibold text-foreground">
                      {faq.question}
                    </summary>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}
