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

/**
 * Renders category-aware Indian property specifications:
 * - Residential: BHK, Carpet/Super Built-up Area, Bathrooms, Furnishing, Floor
 * - Commercial: Commercial Type, Area, Floor, Furnishing (omits BHK)
 * - Plot / Land: Plot Area, Land-use Type, Facing (omits BHK & Furnishing)
 * - PG: PG/Co-living Type, Furnishing, Bathrooms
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

  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/80 pt-3 text-xs text-ink-slate tabular-nums sm:grid-cols-3",
        className
      )}
      {...props}
    >
      {/* Residential BHK */}
      {isResidential && bedrooms && bedrooms > 0 ? (
        <div className="flex items-center gap-1.5">
          <BedDouble
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <dt className="sr-only">Configuration</dt>
          <dd className="font-semibold text-primary">{bedrooms} BHK</dd>
        </div>
      ) : null}

      {/* Commercial or Plot or PG Type Badge */}
      {(isCommercial || isPlot || isPg) && typeLabel ? (
        <div className="flex items-center gap-1.5">
          {isPlot ? (
            <LandPlot
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <Building2
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <dt className="sr-only">Property Type</dt>
          <dd className="truncate font-semibold text-primary">{typeLabel}</dd>
        </div>
      ) : null}

      {/* Area Specification */}
      {areaLabel ? (
        <div className="flex items-center gap-1.5">
          <Maximize2
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <dt className="sr-only">Area</dt>
          <dd className="truncate font-semibold text-primary">{areaLabel}</dd>
        </div>
      ) : null}

      {/* Bathrooms (Residential / PG) */}
      {(isResidential || isPg) && bathrooms && bathrooms > 0 ? (
        <div className="flex items-center gap-1.5">
          <Bath
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <dt className="sr-only">Bathrooms</dt>
          <dd>{bathrooms} Baths</dd>
        </div>
      ) : null}

      {/* Furnishing Status (Residential / Commercial / PG — never for Plot) */}
      {!isPlot && furnishingStatus ? (
        <div className="flex items-center gap-1.5">
          <Sofa
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <dt className="sr-only">Furnishing</dt>
          <dd className="truncate">{FURNISHING_LABELS[furnishingStatus]}</dd>
        </div>
      ) : null}

      {/* Floor Number (Residential / Commercial) */}
      {floorLabel ? (
        <div className="flex items-center gap-1.5">
          <Layers
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <dt className="sr-only">Floor</dt>
          <dd>{floorLabel}</dd>
        </div>
      ) : null}

      {/* Facing Direction */}
      {facing ? (
        <div className="flex items-center gap-1.5">
          <Compass
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <dt className="sr-only">Facing</dt>
          <dd>{FACING_LABELS[facing]}</dd>
        </div>
      ) : null}

      {/* Plot Road Width */}
      {isPlot && publicSpecs?.roadWidthFt ? (
        <div className="flex items-center gap-1.5">
          <LandPlot className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Road Width</dt>
          <dd>{publicSpecs.roadWidthFt} ft Road</dd>
        </div>
      ) : null}

      {/* Commercial Workstations */}
      {isCommercial && publicSpecs?.workstations ? (
        <div className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Workstations</dt>
          <dd>{publicSpecs.workstations} Seats</dd>
        </div>
      ) : null}

      {/* PG Meals Included */}
      {isPg && publicSpecs?.foodIncluded !== undefined ? (
        <div className="flex items-center gap-1.5">
          <Utensils className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Meals</dt>
          <dd>{publicSpecs.foodIncluded ? "Meals Included" : "Self Dining"}</dd>
        </div>
      ) : null}

      {/* Parking */}
      {!isPlot && totalParking > 0 ? (
        <div className="flex items-center gap-1.5">
          <Car className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Parking</dt>
          <dd>{totalParking} Parking</dd>
        </div>
      ) : null}

      {/* Age of Construction */}
      {!isPlot && propertyAgeYears !== null && propertyAgeYears !== undefined ? (
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Property Age</dt>
          <dd>{propertyAgeYears === 0 ? "Newly Built" : `${propertyAgeYears} yrs old`}</dd>
        </div>
      ) : null}
    </dl>
  );
}
