import * as React from "react";
import {
  Bath,
  BedDouble,
  Building2,
  Car,
  Clock,
  Compass,
  LandPlot,
  Layers,
  Maximize2,
  Sofa,
  Users,
  Utensils,
} from "lucide-react";
import { formatAreaSqft } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { PublicPropertySpecs } from "@/types";
import type { FacingDirectionValue } from "@/validations/property";
import type {
  FurnishingStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

export interface PropertySpecificationsProps
  extends React.HTMLAttributes<HTMLDListElement> {
  transactionType?: TransactionTypeValue;
  category?: PropertyCategoryValue;
  propertyType?: PropertyTypeValue;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  furnishingStatus?: FurnishingStatusValue | null;
  floorNumber?: number | null;
  totalFloors?: number | null;
  facing?: FacingDirectionValue | null;
  propertyAgeYears?: number | null;
  coveredParkingCount?: number;
  openParkingCount?: number;
  publicSpecs?: PublicPropertySpecs;
  /**
   * - "card": Signature Ivory Creme structured summary strip (max 3-4 primary specs + compact secondary micro-line, zero mid-word truncation)
   * - "compact": Tight single-row summary for compact cards
   * - "list": Spacious horizontal summary strip for list view cards
   * - "full": Complete multi-attribute grid for detail views
   */
  layout?: "card" | "compact" | "list" | "full";
}

const FURNISHING_LABELS: Record<FurnishingStatusValue, string> = {
  UNFURNISHED: "Unfurnished",
  SEMI_FURNISHED: "Semi-Furnished",
  FULLY_FURNISHED: "Fully Furnished",
};

const FACING_LABELS: Record<FacingDirectionValue, string> = {
  NORTH: "North Facing",
  SOUTH: "South Facing",
  EAST: "East Facing",
  WEST: "West Facing",
  NORTH_EAST: "North-East",
  NORTH_WEST: "North-West",
  SOUTH_EAST: "South-East",
  SOUTH_WEST: "South-West",
};

const PROPERTY_TYPE_LABELS: Record<PropertyTypeValue, string> = {
  APARTMENT: "Apartment",
  INDEPENDENT_HOUSE: "Independent House",
  VILLA: "Residential Villa",
  FARMHOUSE: "Farmhouse",
  BUILDER_FLOOR: "Builder Floor",
  PENTHOUSE: "Penthouse",
  STUDIO: "Studio / 1 RK",
  RESIDENTIAL_PLOT: "Residential Plot",
  COMMERCIAL_OFFICE: "Office Space",
  RETAIL_SHOP: "Retail Shop",
  WAREHOUSE: "Warehouse Unit",
  CO_WORKING: "Co-working Space",
  PG_ACCOMMODATION: "PG / Co-living",
};

interface SpecItem {
  key: string;
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  emphasize?: boolean;
}

/**
 * Renders category-aware Indian property specifications with Deep Slate values
 * and Slate Blue supporting iconography:
 * - Residential: BHK, Carpet/Built-up Area, Bathrooms + Furnishing/Floor/Parking
 * - Commercial: Commercial Type, Area, Seats/Floor, Furnishing (omits BHK)
 * - Plot / Land: Plot Area, Land-use Type, Facing, Road Width (omits BHK & Furnishing)
 * - PG: PG/Co-living Type, Furnishing, Meals/Bathrooms
 */
export function PropertySpecifications({
  transactionType,
  category,
  propertyType,
  bedrooms,
  bathrooms,
  carpetAreaSqft,
  builtUpAreaSqft,
  superBuiltUpAreaSqft,
  plotAreaSqft,
  furnishingStatus,
  floorNumber,
  totalFloors,
  facing,
  propertyAgeYears,
  coveredParkingCount,
  openParkingCount,
  publicSpecs,
  layout = "full",
  className,
  ...props
}: PropertySpecificationsProps) {
  const isPlot =
    transactionType === "PLOT" ||
    category === "PLOT_LAND" ||
    propertyType === "RESIDENTIAL_PLOT";

  const isCommercial =
    transactionType === "COMMERCIAL" ||
    category === "COMMERCIAL" ||
    propertyType === "COMMERCIAL_OFFICE" ||
    propertyType === "RETAIL_SHOP" ||
    propertyType === "WAREHOUSE" ||
    propertyType === "CO_WORKING";

  const isPg =
    transactionType === "PG" ||
    category === "PG_COLIVING" ||
    propertyType === "PG_ACCOMMODATION";

  const isResidential = !isPlot && !isCommercial && !isPg;

  const areaLabel = isPlot
    ? plotAreaSqft
      ? `${formatAreaSqft(plotAreaSqft)} Plot Area`
      : carpetAreaSqft
        ? `${formatAreaSqft(carpetAreaSqft)} Plot Area`
        : null
    : carpetAreaSqft
      ? `${formatAreaSqft(carpetAreaSqft)} Carpet`
      : builtUpAreaSqft
        ? `${formatAreaSqft(builtUpAreaSqft)} Built-up`
        : superBuiltUpAreaSqft
          ? `${formatAreaSqft(superBuiltUpAreaSqft)} Super Built-up`
          : null;

  const totalParking = (coveredParkingCount ?? 0) + (openParkingCount ?? 0);

  const floorLabel =
    !isPlot && floorNumber !== null && floorNumber !== undefined
      ? totalFloors
        ? `Floor ${floorNumber} of ${totalFloors}`
        : `Floor ${floorNumber}`
      : null;

  const typeLabel = propertyType ? PROPERTY_TYPE_LABELS[propertyType] : null;

  const primarySpecs: SpecItem[] = [];
  const secondarySpecs: SpecItem[] = [];

  if (isResidential && bedrooms && bedrooms > 0) {
    primarySpecs.push({
      key: "bhk",
      label: "Configuration",
      value: `${bedrooms} BHK`,
      icon: BedDouble,
      emphasize: true,
    });
  }

  if ((isCommercial || isPlot || isPg) && typeLabel) {
    primarySpecs.push({
      key: "type",
      label: "Property Type",
      value: typeLabel,
      icon: isPlot ? LandPlot : Building2,
      emphasize: true,
    });
  }

  if (areaLabel) {
    primarySpecs.push({
      key: "area",
      label: "Area",
      value: areaLabel,
      icon: Maximize2,
      emphasize: true,
    });
  }

  if ((isResidential || isPg) && bathrooms && bathrooms > 0) {
    primarySpecs.push({
      key: "baths",
      label: "Bathrooms",
      value: `${bathrooms} ${bathrooms === 1 ? "Bath" : "Baths"}`,
      icon: Bath,
    });
  }

  if (isCommercial && publicSpecs?.workstations) {
    primarySpecs.push({
      key: "workstations",
      label: "Workstations",
      value: `${publicSpecs.workstations} Seats`,
      icon: Users,
    });
  }

  if (isPlot && publicSpecs?.roadWidthFt) {
    primarySpecs.push({
      key: "roadWidth",
      label: "Road Width",
      value: `${publicSpecs.roadWidthFt} ft Road`,
      icon: LandPlot,
    });
  }

  if (isPg && publicSpecs?.foodIncluded !== undefined) {
    primarySpecs.push({
      key: "meals",
      label: "Meals",
      value: publicSpecs.foodIncluded ? "Meals Included" : "Self Dining",
      icon: Utensils,
    });
  }

  if (!isPlot && furnishingStatus) {
    const target = primarySpecs.length < 3 ? primarySpecs : secondarySpecs;
    target.push({
      key: "furnishing",
      label: "Furnishing",
      value: FURNISHING_LABELS[furnishingStatus],
      icon: Sofa,
    });
  }

  if (floorLabel) {
    const target = primarySpecs.length < 3 ? primarySpecs : secondarySpecs;
    target.push({
      key: "floor",
      label: "Floor",
      value: floorLabel,
      icon: Layers,
    });
  }

  if (facing) {
    const target = isPlot && primarySpecs.length < 3 ? primarySpecs : secondarySpecs;
    target.push({
      key: "facing",
      label: "Facing",
      value: FACING_LABELS[facing],
      icon: Compass,
    });
  }

  if (!isPlot && totalParking > 0) {
    secondarySpecs.push({
      key: "parking",
      label: "Parking",
      value: `${totalParking} Parking`,
      icon: Car,
    });
  }

  if (!isPlot && propertyAgeYears !== null && propertyAgeYears !== undefined) {
    secondarySpecs.push({
      key: "age",
      label: "Property Age",
      value: propertyAgeYears === 0 ? "Newly Built" : `${propertyAgeYears} yrs old`,
      icon: Clock,
    });
  }

  const allSpecs = [...primarySpecs, ...secondarySpecs];

  if (allSpecs.length === 0) {
    return null;
  }

  // Dedicated Executive Horizontal Listing Spec Grid (Concept C Search Results)
  if (layout === "list") {
    const listCells = [...primarySpecs, ...secondarySpecs].slice(0, 4);
    const trailingSpecs = [...primarySpecs, ...secondarySpecs].slice(4, 7);

    return (
      <dl
        className={cn(
          "rounded-lg border border-border/80 bg-warm/65 px-3 py-2.5 tabular-nums sm:px-3.5",
          className
        )}
        {...props}
      >
        <div
          className={cn(
            "grid gap-x-3 gap-y-2",
            listCells.length <= 2
              ? "grid-cols-2"
              : listCells.length === 3
                ? "grid-cols-2 xl:grid-cols-3"
                : "grid-cols-2 xl:grid-cols-4"
          )}
        >
          {listCells.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.key} className="min-w-0">
                <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.07em] text-slate-blue-700">
                  <Icon
                    className="h-3 w-3 shrink-0 opacity-85"
                    aria-hidden={true}
                  />
                  <span className="truncate">{item.label}</span>
                </dt>
                <dd className="mt-0.5 truncate text-xs font-semibold text-foreground">
                  {item.value}
                </dd>
              </div>
            );
          })}
        </div>

        {trailingSpecs.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-border/65 pt-1.5 text-[11px] font-medium text-slate-blue-700">
            {trailingSpecs.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className="inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Icon
                    className="h-3 w-3 shrink-0 opacity-80"
                    aria-hidden={true}
                  />
                  <dt className="sr-only">{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              );
            })}
          </div>
        ) : null}
      </dl>
    );
  }

  // Concept D Signature Ivory Creme structured card box
  if (layout === "card" || layout === "compact") {
    const primaryDisplay = primarySpecs.slice(0, 3);
    const secondaryDisplay =
      layout === "compact" ? [] : secondarySpecs.slice(0, 3);

    return (
      <dl
        className={cn(
          "rounded-xl border border-border/80 bg-warm/65 tabular-nums",
          layout === "compact" ? "px-2.5 py-2" : "px-3 py-2.5",
          className
        )}
        {...props}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          {primaryDisplay.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Icon
                  className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                  aria-hidden={true}
                />
                <dt className="sr-only">{item.label}</dt>
                <dd
                  className={cn(
                    item.emphasize
                      ? "font-semibold text-foreground"
                      : "font-medium text-foreground"
                  )}
                >
                  {item.value}
                </dd>
              </div>
            );
          })}
        </div>

        {secondaryDisplay.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/65 pt-1.5 text-[11px] font-medium text-slate-blue-700">
            {secondaryDisplay.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className="inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Icon
                    className="h-3 w-3 shrink-0 opacity-80"
                    aria-hidden={true}
                  />
                  <dt className="sr-only">{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              );
            })}
          </div>
        ) : null}
      </dl>
    );
  }

  // Full detail layout
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border/80 pt-3 text-xs text-ink-slate tabular-nums sm:grid-cols-3",
        className
      )}
      {...props}
    >
      {allSpecs.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.key} className="flex items-center gap-1.5">
            <Icon
              className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
              aria-hidden={true}
            />
            <dt className="sr-only">{item.label}</dt>
            <dd
              className={cn(
                item.emphasize ? "font-semibold text-foreground" : "text-ink-slate"
              )}
            >
              {item.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
