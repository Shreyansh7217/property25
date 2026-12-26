"use client";

import * as React from "react";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Expand,
  ExternalLink,
  FileText,
  Info,
  Layers,
  Ruler,
  ShieldCheck,
  ShieldQuestion,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PropertyAmenityIcon,
  groupAmenitiesByCategory,
} from "@/components/property/detail/property-amenity-icon";
import { PropertyFloorPlanViewer } from "@/components/property/media/property-floor-plan-viewer";
import {
  isSafeExternalMediaUrl,
  shouldUseUnoptimizedImage,
} from "@/lib/media/media-utils";
import { formatAreaSqft } from "@/lib/utils/format";
import { resolveCardClassificationLabel } from "@/lib/property/card-specs";
import {
  findDynamicFieldDisplayValue,
  resolveAssetPresentationProfile,
} from "@/lib/marketplace/category-capabilities";
import { cn } from "@/lib/utils/cn";
import type { PropertyAmenityItem, PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";
import { useReturnFocus } from "@/components/ui/use-return-focus";

const FURNISHING_TEXT: Record<string, string> = {
  UNFURNISHED: "Unfurnished",
  SEMI_FURNISHED: "Semi-Furnished",
  FULLY_FURNISHED: "Fully Furnished",
};

const FACING_TEXT: Record<string, string> = {
  NORTH: "North",
  SOUTH: "South",
  EAST: "East",
  WEST: "West",
  NORTH_EAST: "North-East",
  NORTH_WEST: "North-West",
  SOUTH_EAST: "South-East",
  SOUTH_WEST: "South-West",
};

const POSSESSION_TEXT: Record<string, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

function formatHumanDate(raw?: string | null): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export interface SpecificationRowItem {
  label: string;
  value: string;
}

export interface SpecificationGroupItem {
  title: string;
  rows: SpecificationRowItem[];
}

export function PropertySpecificationRow({ label, value }: SpecificationRowItem) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border/70 py-2.5 text-sm tabular-nums sm:min-h-[42px] sm:flex-nowrap sm:py-3">
      <dt className="text-[13px] font-medium text-slate-blue-700">{label}</dt>
      <dd className="text-left font-semibold text-foreground sm:text-right sm:text-[14.5px]">
        {value}
      </dd>
    </div>
  );
}

export function PropertySpecificationGroup({ title, rows }: SpecificationGroupItem) {
  if (rows.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
        {title}
      </h3>
      <dl className="grid grid-cols-1 gap-x-10 border-t border-border/80 sm:grid-cols-2">
        {rows.map((row) => (
          <PropertySpecificationRow
            key={`${title}-${row.label}`}
            label={row.label}
            value={row.value}
          />
        ))}
      </dl>
    </div>
  );
}

/**
 * Regulatory & RERA Disclosure block.
 * Explicitly distinguishes an advertiser-supplied registration identifier from
 * platform review status — never displays fake government seals or claims
 * automatic statutory certification.
 */
export function PropertyRegulatoryInformation({
  propertyReraNo,
  projectReraNo,
  projectName,
  isPropertyVerified,
}: {
  propertyReraNo?: string | null;
  projectReraNo?: string | null;
  projectName?: string | null;
  isPropertyVerified: boolean;
}) {
  const effectiveRera = propertyReraNo?.trim() || projectReraNo?.trim() || null;
  if (!effectiveRera) return null;

  return (
    <div
      data-testid="property-regulatory-info"
      className="flex flex-col justify-between gap-3 rounded-xl border border-border/85 bg-warm/40 p-4 sm:flex-row sm:items-start"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700">
          {isPropertyVerified ? (
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <ShieldQuestion className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-blue-700">
              RERA Registration Disclosure
            </p>
            <Badge
              variant="outline"
              className="border-border bg-surface text-xs font-semibold text-foreground"
            >
              {isPropertyVerified ? "Identifier Reviewed on Platform" : "Advertiser Supplied"}
            </Badge>
          </div>
          <p className="break-all font-mono text-sm font-bold text-foreground">
            {effectiveRera}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {projectName && projectReraNo && !propertyReraNo
              ? `Associated with project ${projectName}. `
              : ""}
            Registration identifiers are supplied by the advertiser. Always independently verify
            statutory status on the relevant State RERA portal before transacting.
          </p>
        </div>
      </div>
    </div>
  );
}

export interface PropertySpecificationsSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

/**
 * Categorized, architecture-grade property specifications organized into semantic
 * groups with hairline dividers, category-specific field adaptation (never rendering
 * residential bedroom/bathroom rows for plots or commercial offices), and explicit
 * regulatory disclosure.
 */
export function PropertySpecificationsSection({
  property,
  config,
}: PropertySpecificationsSectionProps) {
  const { typeLabel } = resolveCardClassificationLabel(property);
  const assetProfile = resolveAssetPresentationProfile({
    transactionType: property.transactionType,
    category: property.category,
    propertyType: property.propertyType,
    propertyTypeSlug: property.propertyTypeSlug,
    categorySlug: property.categorySlug,
  });
  const isPlot = assetProfile.isPlot;
  const isCommercial = assetProfile.isCommercial;
  const isPg = assetProfile.isPg;

  const plotDimensionsValue = isPlot
    ? findDynamicFieldDisplayValue(property.dynamicAttributeSections, [
        "plot_dimensions",
      ])
    : null;
  const landUseValue = isPlot
    ? findDynamicFieldDisplayValue(property.dynamicAttributeSections, ["land_use"])
    : null;
  const boundaryStatusValue = isPlot
    ? findDynamicFieldDisplayValue(property.dynamicAttributeSections, [
        "boundary_status",
      ])
    : null;

  const propertyDetailsRows: SpecificationRowItem[] = [
    { label: "Property Type", value: typeLabel },
  ];

  if (
    !isPlot &&
    !isCommercial &&
    property.bedrooms !== null &&
    property.bedrooms !== undefined
  ) {
    propertyDetailsRows.push({
      label: "Bedrooms",
      value: property.bedrooms === 0 ? "1 RK / Studio" : `${property.bedrooms} BHK`,
    });
  }
  if (!isPlot && property.bathrooms && property.bathrooms > 0) {
    propertyDetailsRows.push({
      label: isCommercial ? "Washrooms" : "Bathrooms",
      value: `${property.bathrooms}`,
    });
  }
  if (!isPlot && !isCommercial && property.balconies && property.balconies > 0) {
    propertyDetailsRows.push({
      label: "Balconies",
      value: `${property.balconies}`,
    });
  }
  const carpetText = formatAreaSqft(property.carpetAreaSqft);
  if (carpetText) {
    propertyDetailsRows.push({ label: "Carpet Area", value: carpetText });
  }
  const builtUpText = formatAreaSqft(property.builtUpAreaSqft);
  if (builtUpText) {
    propertyDetailsRows.push({ label: "Built-up Area", value: builtUpText });
  }
  const superBuiltUpText = formatAreaSqft(property.superBuiltUpAreaSqft);
  if (superBuiltUpText) {
    propertyDetailsRows.push({ label: "Super Built-up Area", value: superBuiltUpText });
  }
  const plotAreaText = formatAreaSqft(property.plotAreaSqft);
  if (plotAreaText) {
    propertyDetailsRows.push({ label: "Plot Area", value: plotAreaText });
  }
  if (property.facing) {
    propertyDetailsRows.push({
      label: isPlot ? "Plot Facing" : "Facing",
      value: FACING_TEXT[property.facing] ?? property.facing,
    });
  }
  if (property.publicSpecs?.roadWidthFt) {
    propertyDetailsRows.push({
      label: "Front Road Width",
      value: `${property.publicSpecs.roadWidthFt} Feet`,
    });
  }

  const interiorAndFacilitiesRows: SpecificationRowItem[] = [];
  if (!isPlot && property.floorNumber !== null && property.floorNumber !== undefined) {
    interiorAndFacilitiesRows.push({
      label: "Floor",
      value: property.totalFloors
        ? `Floor ${property.floorNumber} of ${property.totalFloors}`
        : `Floor ${property.floorNumber}`,
    });
  }
  if (!isPlot && property.furnishingStatus) {
    interiorAndFacilitiesRows.push({
      label: isCommercial ? "Fit-out Status" : "Furnishing",
      value: FURNISHING_TEXT[property.furnishingStatus] ?? property.furnishingStatus,
    });
  }
  const totalParking =
    (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
  if (!isPlot && totalParking > 0) {
    const parts: string[] = [];
    if ((property.coveredParkingCount ?? 0) > 0) {
      parts.push(`${property.coveredParkingCount} Covered`);
    }
    if ((property.openParkingCount ?? 0) > 0) {
      parts.push(`${property.openParkingCount} Open`);
    }
    interiorAndFacilitiesRows.push({ label: "Parking", value: parts.join(" · ") });
  }
  if (property.publicSpecs?.workstations) {
    interiorAndFacilitiesRows.push({
      label: "Workstations",
      value: `${property.publicSpecs.workstations} Seats`,
    });
  }
  if (property.publicSpecs?.cabins) {
    interiorAndFacilitiesRows.push({
      label: "Private Cabins",
      value: `${property.publicSpecs.cabins}`,
    });
  }
  if (isPg && property.publicSpecs?.pgGender) {
    interiorAndFacilitiesRows.push({
      label: "Resident Preference",
      value: property.publicSpecs.pgGender.replaceAll("_", " "),
    });
  }
  if (isPg && property.publicSpecs?.pgSharing) {
    interiorAndFacilitiesRows.push({
      label: "Sharing Occupancy",
      value: property.publicSpecs.pgSharing.replaceAll("_", " "),
    });
  }
  if (isPg && property.publicSpecs?.foodIncluded !== undefined) {
    interiorAndFacilitiesRows.push({
      label: "Meals / Dining",
      value: property.publicSpecs.foodIncluded ? "Included" : "Optional / Self Dining",
    });
  }

  const constructionAndOwnershipRows: SpecificationRowItem[] = [];
  if (property.possessionStatus) {
    constructionAndOwnershipRows.push({
      label: "Availability / Status",
      value: POSSESSION_TEXT[property.possessionStatus] ?? property.possessionStatus,
    });
  }
  const availableFromFormatted = formatHumanDate(property.availableFrom);
  if (availableFromFormatted) {
    constructionAndOwnershipRows.push({
      label: "Available From",
      value: availableFromFormatted,
    });
  }
  if (
    !isPlot &&
    property.propertyAgeYears !== null &&
    property.propertyAgeYears !== undefined
  ) {
    constructionAndOwnershipRows.push({
      label: "Property Age",
      value:
        property.propertyAgeYears === 0
          ? "Newly Constructed"
          : `${property.propertyAgeYears} ${property.propertyAgeYears === 1 ? "Year" : "Years"}`,
    });
  }
  if (property.publicSpecs?.ownershipType) {
    constructionAndOwnershipRows.push({
      label: "Ownership Type",
      value: property.publicSpecs.ownershipType.replaceAll("_", " "),
    });
  }

  const coreGroups: SpecificationGroupItem[] = [
    { title: assetProfile.primaryGroupTitle, rows: propertyDetailsRows },
    { title: assetProfile.secondaryGroupTitle, rows: interiorAndFacilitiesRows },
    { title: assetProfile.tertiaryGroupTitle, rows: constructionAndOwnershipRows },
  ].filter((group) => group.rows.length > 0);

  // Deduplicate dynamic taxonomy rows that duplicate an already-rendered label+value pair
  const seenPairs = new Set(
    coreGroups.flatMap((g) =>
      g.rows.map((r) => `${r.label.toLowerCase()}::${r.value.toLowerCase()}`)
    )
  );
  const dynamicGroups: SpecificationGroupItem[] = property.dynamicAttributeSections
    .map((section) => ({
      title: section.sectionName,
      rows: section.fields
        .filter((f) => {
          const val = f.displayValue?.trim();
          if (!val || val === "undefined" || val === "null" || val === "NaN") {
            return false;
          }
          const sig = `${f.label.toLowerCase()}::${val.toLowerCase()}`;
          if (seenPairs.has(sig)) return false;
          seenPairs.add(sig);
          return true;
        })
        .map((f) => ({ label: f.label, value: f.displayValue })),
    }))
    .filter((group) => group.rows.length > 0);

  return (
    <section
      id="specifications"
      aria-labelledby="specifications-heading"
      data-testid="property-specifications-section"
      className="scroll-mt-32 space-y-6 border-t border-border pt-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="specifications-heading"
          className="font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
        >
          {config.headings.specificationsHeading}
        </h2>
        <span className="text-xs font-medium text-muted-foreground">
          {typeLabel} Facts
        </span>
      </div>

      {/* Truthful Plot Dimensions & Orientation Summary (strictly when real plot_dimensions is provided) */}
      {isPlot && plotDimensionsValue ? (
        <div
          data-testid="plot-dimensions-summary"
          className="rounded-xl border border-border/85 bg-warm/45 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
              <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Recorded Plot Dimensions &amp; Access</span>
            </div>
            <Badge
              variant="outline"
              className="border-border bg-surface text-xs font-semibold text-foreground"
            >
              Advertiser-Recorded Dimensions
            </Badge>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border/75 bg-surface p-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Dimensions (L × B)
              </dt>
              <dd className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                {plotDimensionsValue}
              </dd>
            </div>
            {property.plotAreaSqft ? (
              <div className="rounded-lg border border-border/75 bg-surface p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Total Plot Area
                </dt>
                <dd className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {formatAreaSqft(property.plotAreaSqft)}
                </dd>
              </div>
            ) : null}
            {property.publicSpecs?.roadWidthFt ? (
              <div className="rounded-lg border border-border/75 bg-surface p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Front Road Width
                </dt>
                <dd className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {property.publicSpecs.roadWidthFt} Feet
                </dd>
              </div>
            ) : null}
            {property.facing ? (
              <div className="rounded-lg border border-border/75 bg-surface p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Orientation
                </dt>
                <dd className="mt-1 font-display text-sm font-bold text-foreground">
                  {FACING_TEXT[property.facing] ?? property.facing}
                </dd>
              </div>
            ) : null}
            {landUseValue ? (
              <div className="rounded-lg border border-border/75 bg-surface p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Recorded Land Use
                </dt>
                <dd className="mt-1 font-display text-sm font-bold text-foreground">
                  {landUseValue}
                </dd>
              </div>
            ) : null}
            {boundaryStatusValue ? (
              <div className="rounded-lg border border-border/75 bg-surface p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Boundary Status
                </dt>
                <dd className="mt-1 font-display text-sm font-bold text-foreground">
                  {boundaryStatusValue}
                </dd>
              </div>
            ) : null}
          </dl>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Dimensions reflect advertiser-supplied measurements and do not constitute an official cadastral survey or boundary map. Verify exact plot geometry on site and in registered revenue deeds.
          </p>
        </div>
      ) : null}

      <div className="space-y-6">
        {coreGroups.map((group) => (
          <PropertySpecificationGroup
            key={group.title}
            title={group.title}
            rows={group.rows}
          />
        ))}

        {dynamicGroups.map((group) => (
          <PropertySpecificationGroup
            key={`dynamic-${group.title}`}
            title={group.title}
            rows={group.rows}
          />
        ))}
      </div>

      <PropertyRegulatoryInformation
        propertyReraNo={property.reraRegistrationNo}
        projectReraNo={property.project?.reraRegistrationNo}
        projectName={property.project?.name}
        isPropertyVerified={property.isVerified}
      />

      {assetProfile.regulatoryNotice ? (
        <div
          data-testid="category-regulatory-disclosure"
          className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-section/65 px-4 py-3 text-xs leading-relaxed text-muted-foreground"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
            aria-hidden="true"
          />
          <p>{assetProfile.regulatoryNotice}</p>
        </div>
      ) : null}
    </section>
  );
}

export function PropertyAmenityRow({
  amenity,
  showCategorySubtitle = false,
}: {
  amenity: PropertyAmenityItem;
  showCategorySubtitle?: boolean;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-border/55 py-2.5">
      <PropertyAmenityIcon amenity={amenity} className="h-5 w-5" />
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-semibold leading-snug text-foreground sm:text-[14px]">
          {amenity.name}
        </p>
        {showCategorySubtitle && amenity.category ? (
          <p className="mt-0.5 text-xs font-medium text-muted-foreground">
            {amenity.category}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export interface AllAmenitiesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  amenities: readonly PropertyAmenityItem[];
}

/**
 * Accessible full amenities modal (centered dialog on desktop, responsive bottom sheet on mobile).
 * Organizes all recorded amenities strictly by actual database category.
 */
export function AllAmenitiesDialog({
  open,
  onOpenChange,
  title,
  amenities,
}: AllAmenitiesDialogProps) {
  const groups = React.useMemo(() => groupAmenitiesByCategory(amenities), [amenities]);
  const returnFocus = useReturnFocus();

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-drawer-modal,50)] bg-ink-slate/55 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          {...returnFocus}
          data-testid="all-amenities-dialog"
          className="fixed inset-x-0 bottom-0 z-[var(--z-drawer-modal,50)] flex max-h-[85dvh] flex-col rounded-t-2xl border border-border bg-surface shadow-modal focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[92vw] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <DialogPrimitive.Title className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                All Amenities &amp; Facilities ({amenities.length})
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-muted-foreground">
                Included facilities listed for {title}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close amenities dialog"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors duration-fast hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            {groups.map((group) => (
              <div key={group.category} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
                    {group.category}
                  </h3>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    {group.items.length}
                  </span>
                </div>
                <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                  {group.items.map((amenity) => (
                    <PropertyAmenityRow key={amenity.id} amenity={amenity} />
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border bg-warm/35 px-5 py-3.5 sm:px-6">
            <p className="text-xs text-muted-foreground">
              Amenities reflect advertiser-recorded listing data.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-border bg-surface text-foreground hover:bg-warm/60"
            >
              Done
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export interface PropertyAmenitiesSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

const AMENITY_PREVIEW_LIMIT = 9;

export function PropertyAmenitiesSection({
  property,
  config,
}: PropertyAmenitiesSectionProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);

  if (property.amenities.length === 0) {
    return null;
  }

  const totalCount = property.amenities.length;
  const groups = groupAmenitiesByCategory(property.amenities);
  const hasMeaningfulCategoryClusters =
    groups.length >= 2 &&
    totalCount <= AMENITY_PREVIEW_LIMIT &&
    groups.some((g) => g.items.length >= 2);
  const previewAmenities = property.amenities.slice(0, AMENITY_PREVIEW_LIMIT);

  return (
    <>
      <section
        id="amenities"
        aria-labelledby="amenities-heading"
        data-testid="property-amenities-section"
        className="scroll-mt-32 space-y-5 border-t border-border pt-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="amenities-heading"
            className="font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
          >
            {config.headings.amenitiesHeading}
          </h2>
          <span className="rounded-md border border-border bg-warm/55 px-2.5 py-0.5 text-xs font-semibold text-slate-blue-700 tabular-nums">
            {totalCount} {totalCount === 1 ? "Facility" : "Facilities"}
          </span>
        </div>

        {hasMeaningfulCategoryClusters ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <div key={group.category} className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
                  {group.category}
                </h3>
                <ul className="border-t border-border/75">
                  {group.items.map((amenity) => (
                    <PropertyAmenityRow key={amenity.id} amenity={amenity} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-x-8 border-t border-border/75 sm:grid-cols-2 lg:grid-cols-3">
            {previewAmenities.map((amenity) => (
              <PropertyAmenityRow
                key={amenity.id}
                amenity={amenity}
                showCategorySubtitle={Boolean(amenity.category)}
              />
            ))}
          </ul>
        )}

        {totalCount > AMENITY_PREVIEW_LIMIT ? (
          <div className="pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDialogOpen(true)}
              data-testid="view-all-amenities-button"
              className="border-border bg-surface font-semibold text-foreground hover:border-border-strong hover:bg-warm/60"
            >
              View all {totalCount} amenities
            </Button>
          </div>
        ) : null}
      </section>

      <AllAmenitiesDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={property.title}
        amenities={property.amenities}
      />
    </>
  );
}

export interface PropertyFloorPlansSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertyFloorPlansSection({
  property,
  config,
}: PropertyFloorPlansSectionProps) {
  const floorPlans = property.categorizedMedia.floorPlans;
  const [selectedPlanIndex, setSelectedPlanIndex] = React.useState(0);
  const [viewerOpen, setViewerOpen] = React.useState(false);

  if (floorPlans.length === 0) {
    return null;
  }

  const activePlan =
    floorPlans[Math.min(selectedPlanIndex, floorPlans.length - 1)];
  const activeIsPdf = activePlan ? /\.pdf(\?|$)/i.test(activePlan.url) : false;

  return (
    <>
      <section
        id="floor-plans"
        aria-labelledby="floor-plans-heading"
        className="scroll-mt-32 space-y-5 border-t border-border pt-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="floor-plans-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
          >
            <Layers className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
            <span>{config.headings.floorPlansHeading}</span>
          </h2>
          <Badge
            variant="outline"
            className="border-border bg-warm/60 text-xs font-semibold text-slate-blue-700"
          >
            {floorPlans.length} {floorPlans.length === 1 ? "Layout" : "Layouts"}
          </Badge>
        </div>

        {/* Interactive Configuration Selector Tabs when multiple floor plans exist */}
        {floorPlans.length > 1 ? (
          <div
            role="tablist"
            aria-label="Floor plan selector"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          >
            {floorPlans.map((plan, index) => {
              const isSelected = index === selectedPlanIndex;
              return (
                <button
                  key={plan.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedPlanIndex(index)}
                  className={cn(
                    "shrink-0 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-fast",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-warm/60"
                  )}
                >
                  {plan.floorPlanTitle || `Plan ${index + 1}`}
                  {plan.floorPlanAreaSqft
                    ? ` · ${plan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.`
                    : ""}
                </button>
              );
            })}
          </div>
        ) : null}

        {activePlan ? (
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            {!activeIsPdf ? (
              <button
                type="button"
                onClick={() => setViewerOpen(true)}
                aria-label={`Zoom floor plan ${activePlan.floorPlanTitle || selectedPlanIndex + 1}`}
                className="group relative block aspect-[16/10] w-full bg-warm/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Image
                  src={activePlan.url}
                  alt={
                    activePlan.altText ||
                    activePlan.floorPlanTitle ||
                    `Floor plan ${selectedPlanIndex + 1}`
                  }
                  fill
                  sizes="(max-width: 768px) 100vw, 60vw"
                  unoptimized={shouldUseUnoptimizedImage(activePlan.url)}
                  className="object-contain p-4 transition-transform duration-300 group-hover:scale-[1.01] motion-reduce:transition-none"
                />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-subtle">
                  <Expand className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Enlarge Plan</span>
                </span>
              </button>
            ) : (
              <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2.5 bg-warm/30 p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-slate-blue-700">
                  <FileText className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  Architectural PDF Layout Available
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Open the uploaded floor plan PDF in a new tab for high-resolution measurement
                  inspection.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {activePlan.floorPlanTitle ||
                    activePlan.caption ||
                    `Layout Plan ${selectedPlanIndex + 1}`}
                </p>
                {activePlan.floorPlanAreaSqft ? (
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    Measured Area: {activePlan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {!activeIsPdf ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setViewerOpen(true)}
                    className="gap-1.5 border-border bg-surface text-foreground hover:bg-warm/60"
                  >
                    <Expand className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>Fullscreen Zoom</span>
                  </Button>
                ) : null}
                {isSafeExternalMediaUrl(activePlan.url) ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="gap-1.5 border-border bg-surface text-foreground hover:bg-warm/60"
                  >
                    <a href={activePlan.url} target="_blank" rel="noopener noreferrer">
                      <span>Open File</span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <PropertyFloorPlanViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        title={property.title}
        floorPlans={floorPlans}
        initialIndex={selectedPlanIndex}
      />
    </>
  );
}
