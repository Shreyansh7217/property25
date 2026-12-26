import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import { resolveSummaryAssetProfile } from "@/lib/marketplace/category-capabilities";
import type { PropertySummary } from "@/types";

export const LISTER_TYPE_LABELS: Record<PropertySummary["listerType"], string> = {
  OWNER: "Owner",
  BROKER: "Broker",
  BUILDER: "Developer",
};

export function formatFloor(floor: number, totalFloors?: number | null, separator = " of "): string {
  const name = floor < 0 ? "Basement" : floor === 0 ? "Ground Floor" : `Floor ${floor}`;
  return totalFloors && floor > 0 ? `${name}${separator}${totalFloors}` : name;
}

export interface CardSpecificationChip {
  key: string;
  label: string;
  value: string;
}

const FURNISHING_MAP: Record<string, string> = {
  UNFURNISHED: "Unfurnished",
  SEMI_FURNISHED: "Semi-Furnished",
  FULLY_FURNISHED: "Fully Furnished",
};

const COMMERCIAL_FITOUT_MAP: Record<string, string> = {
  UNFURNISHED: "Bare Shell / Unfurnished",
  SEMI_FURNISHED: "Warm Shell / Semi-Fitted",
  FULLY_FURNISHED: "Ready Fit-Out",
};

const FACING_MAP: Record<string, string> = {
  NORTH: "North Facing",
  SOUTH: "South Facing",
  EAST: "East Facing",
  WEST: "West Facing",
  NORTH_EAST: "North-East",
  NORTH_WEST: "North-West",
  SOUTH_EAST: "South-East",
  SOUTH_WEST: "South-West",
};

const TYPE_LABEL_MAP: Record<string, string> = {
  APARTMENT: "Apartment",
  INDEPENDENT_HOUSE: "Independent House",
  VILLA: "Villa",
  FARMHOUSE: "Farmhouse",
  BUILDER_FLOOR: "Builder Floor",
  PENTHOUSE: "Penthouse",
  STUDIO: "Studio / 1 RK",
  RESIDENTIAL_PLOT: "Residential Plot",
  COMMERCIAL_OFFICE: "Office Space",
  RETAIL_SHOP: "Retail Shop",
  WAREHOUSE: "Warehouse",
  CO_WORKING: "Co-working",
  PG_ACCOMMODATION: "PG / Co-living",
};

export function resolveListingKind(
  property: Pick<PropertySummary, "transactionType" | "category" | "propertyType">
) {
  const isPlot =
    property.transactionType === "PLOT" ||
    property.category === "PLOT_LAND" ||
    property.propertyType === "RESIDENTIAL_PLOT";
  const isPg =
    property.transactionType === "PG" ||
    property.category === "PG_COLIVING" ||
    property.propertyType === "PG_ACCOMMODATION";
  const isCommercial =
    property.transactionType === "COMMERCIAL" ||
    property.category === "COMMERCIAL" ||
    property.propertyType === "COMMERCIAL_OFFICE" ||
    property.propertyType === "RETAIL_SHOP" ||
    property.propertyType === "WAREHOUSE" ||
    property.propertyType === "CO_WORKING";
  return {
    isPlot,
    isPg,
    isCommercial,
    isResidential: !isPlot && !isPg && !isCommercial,
  };
}

/** Readable property type, whichever of the current definition or the older code a listing carries. */
export function propertyTypeLabelOf(
  property: Pick<PropertySummary, "propertyTypeName" | "categoryName"> & { propertyType: string | null }
): string {
  return (
    property.propertyTypeName ||
    (property.propertyType ? TYPE_LABEL_MAP[property.propertyType as PropertySummary["propertyType"]] : null) ||
    property.categoryName ||
    "Property"
  );
}

export function resolveCardClassificationLabel(
  property: Pick<
    PropertySummary,
    | "transactionType"
    | "category"
    | "propertyType"
    | "propertyTypeName"
    | "categoryName"
    | "listingPurposeCode"
  >
): {
  purposeLabel: string;
  typeLabel: string;
} {
  const purpose = property.listingPurposeCode?.toUpperCase();
  const purposeLabel =
    purpose === "LEASE"
      ? "For Lease"
      : purpose === "RENT" ||
          property.transactionType === "RENT" ||
          property.transactionType === "PG"
        ? "For Rent"
        : "For Sale";

  const typeLabel = propertyTypeLabelOf(property);

  return { purposeLabel, typeLabel };
}

function formatPlotAreaCardValue(sqft: number): string {
  if (sqft >= 43560) {
    const acres = Number((sqft / 43560).toFixed(2));
    return `${formatAreaSqft(sqft)} (${acres} Acres)`;
  }
  return `${formatAreaSqft(sqft)} Plot`;
}

/**
 * Asset-Aware PropertyCard Specification Resolver (Property25 Phase 22):
 * - Residential: BHK, bathrooms, carpet/built-up/SBA area, floor, furnishing, parking/age.
 * - Plots / Land: Plot area (with acres for large parcels), road width, facing, ownership (ZERO BHK/bathrooms/furnishing).
 * - Office / Coworking: Carpet/SBA area, workstations (seats), cabins, floor, fit-out, parking (ZERO BHK).
 * - Retail / Showroom: Carpet/SBA area, floor, facing, road width, fit-out, parking (ZERO BHK/fake footfall).
 * - Warehouse / Industrial: Built-up/plot area, road width, floor, ownership, parking (ZERO BHK).
 * - PG / Co-living: Gender, sharing, meals, furnishing, deposit, availability.
 */
export function resolveCardSpecifications(
  property: PropertySummary
): CardSpecificationChip[] {
  const profile = resolveSummaryAssetProfile(property);
  const specs: CardSpecificationChip[] = [];
  const pub = property.publicSpecs;

  if (
    profile.isResidential &&
    property.bedrooms !== null &&
    property.bedrooms !== undefined
  ) {
    specs.push({
      key: "bhk",
      label: "Configuration",
      value: property.bedrooms === 0 ? "Studio / 1 RK" : `${property.bedrooms} BHK`,
    });
  }

  // PLOTS & LAND
  if (profile.isPlot) {
    const areaVal = property.plotAreaSqft ?? property.carpetAreaSqft;
    if (areaVal) {
      specs.push({
        key: "area",
        label: "Plot Area",
        value: formatPlotAreaCardValue(areaVal),
      });
    }
    if (pub?.roadWidthFt) {
      specs.push({
        key: "roadWidth",
        label: "Road Width",
        value: `${pub.roadWidthFt} ft Road`,
      });
    }
    if (property.facing) {
      specs.push({
        key: "facing",
        label: "Facing",
        value: FACING_MAP[property.facing] ?? property.facing,
      });
    }
    if (pub?.ownershipType) {
      specs.push({
        key: "ownership",
        label: "Ownership",
        value: pub.ownershipType.replaceAll("_", " "),
      });
    }
    return specs.slice(0, 6);
  }

  // PG / CO-LIVING
  if (profile.isPg) {
    if (pub?.pgGender) {
      specs.push({ key: "pgGender", label: "Residents", value: `${pub.pgGender} PG` });
    }
    if (pub?.pgSharing) {
      specs.push({
        key: "pgSharing",
        label: "Occupancy",
        value: pub.pgSharing.replaceAll("_", " "),
      });
    }
    if (pub?.foodIncluded !== undefined) {
      specs.push({
        key: "food",
        label: "Meals",
        value: pub.foodIncluded ? "Meals Included" : "Self Dining",
      });
    }
    if (property.furnishingStatus) {
      specs.push({
        key: "furnishing",
        label: "Furnishing",
        value: FURNISHING_MAP[property.furnishingStatus] ?? property.furnishingStatus,
      });
    }
    if (property.securityDeposit) {
      specs.push({
        key: "deposit",
        label: "Deposit",
        value: `${formatIndianPrice(property.securityDeposit).compactFormatted} Deposit`,
      });
    }
    if (property.availableFrom) {
      specs.push({
        key: "available",
        label: "Available",
        value: `From ${formatCardListingDate(property.availableFrom) ?? property.availableFrom}`,
      });
    }
    return specs.slice(0, 6);
  }

  // WAREHOUSE & INDUSTRIAL
  if (profile.isWarehouseOrIndustrial) {
    if (property.builtUpAreaSqft) {
      specs.push({
        key: "builtup",
        label: "Covered Area",
        value: `${formatAreaSqft(property.builtUpAreaSqft)} Built-up`,
      });
    } else if (property.carpetAreaSqft) {
      specs.push({
        key: "area",
        label: "Floor Area",
        value: `${formatAreaSqft(property.carpetAreaSqft)} Carpet`,
      });
    } else if (property.superBuiltUpAreaSqft) {
      specs.push({
        key: "area",
        label: "Total Area",
        value: `${formatAreaSqft(property.superBuiltUpAreaSqft)} SBA`,
      });
    }
    if (property.plotAreaSqft) {
      specs.push({
        key: "plotArea",
        label: "Plot Area",
        value: formatPlotAreaCardValue(property.plotAreaSqft),
      });
    }
    if (pub?.roadWidthFt) {
      specs.push({
        key: "roadWidth",
        label: "Access Road",
        value: `${pub.roadWidthFt} ft Road`,
      });
    }
    if (property.floorNumber !== null && property.floorNumber !== undefined) {
      specs.push({
        key: "floor",
        label: "Level",
        value:
          formatFloor(property.floorNumber, property.totalFloors, "/"),
      });
    }
    if (pub?.ownershipType) {
      specs.push({
        key: "ownership",
        label: "Ownership",
        value: pub.ownershipType.replaceAll("_", " "),
      });
    }
    const parking =
      (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
    if (parking > 0) {
      specs.push({ key: "parking", label: "Bays / Parking", value: `${parking} Parking` });
    }
    return specs.slice(0, 6);
  }

  // RETAIL SHOP & SHOWROOM
  if (profile.isRetailOrShowroom) {
    if (property.carpetAreaSqft) {
      specs.push({
        key: "area",
        label: "Carpet Area",
        value: `${formatAreaSqft(property.carpetAreaSqft)} Carpet`,
      });
    } else if (property.superBuiltUpAreaSqft) {
      specs.push({
        key: "area",
        label: "Area",
        value: `${formatAreaSqft(property.superBuiltUpAreaSqft)} SBA`,
      });
    } else if (property.builtUpAreaSqft) {
      specs.push({
        key: "area",
        label: "Built-up Area",
        value: `${formatAreaSqft(property.builtUpAreaSqft)} Built-up`,
      });
    }
    if (property.floorNumber !== null && property.floorNumber !== undefined) {
      specs.push({
        key: "floor",
        label: "Floor",
        value:
          formatFloor(property.floorNumber, property.totalFloors, "/"),
      });
    }
    if (pub?.roadWidthFt) {
      specs.push({
        key: "roadWidth",
        label: "Road Width",
        value: `${pub.roadWidthFt} ft Road`,
      });
    }
    if (property.facing) {
      specs.push({
        key: "facing",
        label: "Orientation",
        value: FACING_MAP[property.facing] ?? property.facing,
      });
    }
    if (property.furnishingStatus) {
      specs.push({
        key: "furnishing",
        label: "Fit-out",
        value:
          COMMERCIAL_FITOUT_MAP[property.furnishingStatus] ??
          FURNISHING_MAP[property.furnishingStatus] ??
          property.furnishingStatus,
      });
    }
    const parking =
      (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
    if (parking > 0) {
      specs.push({ key: "parking", label: "Parking", value: `${parking} Parking` });
    }
    return specs.slice(0, 6);
  }

  // COMMERCIAL OFFICE & COWORKING
  if (profile.isCommercial) {
    if (property.carpetAreaSqft) {
      specs.push({
        key: "area",
        label: "Carpet Area",
        value: `${formatAreaSqft(property.carpetAreaSqft)} Carpet`,
      });
    } else if (property.superBuiltUpAreaSqft) {
      specs.push({
        key: "area",
        label: "Area",
        value: `${formatAreaSqft(property.superBuiltUpAreaSqft)} SBA`,
      });
    } else if (property.builtUpAreaSqft) {
      specs.push({
        key: "area",
        label: "Built-up Area",
        value: `${formatAreaSqft(property.builtUpAreaSqft)} Built-up`,
      });
    }
    if (pub?.workstations) {
      specs.push({ key: "workstations", label: "Seats", value: `${pub.workstations} Seats` });
    }
    if (pub?.cabins) {
      specs.push({ key: "cabins", label: "Cabins", value: `${pub.cabins} Cabins` });
    }
    if (property.floorNumber !== null && property.floorNumber !== undefined) {
      specs.push({
        key: "floor",
        label: "Floor",
        value: formatFloor(property.floorNumber, property.totalFloors, "/"),
      });
    }
    if (property.furnishingStatus) {
      specs.push({
        key: "furnishing",
        label: "Fit-out",
        value:
          COMMERCIAL_FITOUT_MAP[property.furnishingStatus] ??
          FURNISHING_MAP[property.furnishingStatus] ??
          property.furnishingStatus,
      });
    }
    const parking =
      (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
    if (parking > 0) {
      specs.push({ key: "parking", label: "Parking", value: `${parking} Parking` });
    }
    return specs.slice(0, 6);
  }

  // RESIDENTIAL APARTMENTS / VILLAS / HOUSES / BUILDER FLOORS
  if (property.bathrooms && property.bathrooms > 0) {
    specs.push({ key: "baths", label: "Bathrooms", value: `${property.bathrooms} Baths` });
  }
  if (property.carpetAreaSqft) {
    specs.push({
      key: "carpet",
      label: "Carpet Area",
      value: `${formatAreaSqft(property.carpetAreaSqft)} Carpet`,
    });
  } else if (property.builtUpAreaSqft) {
    specs.push({
      key: "builtup",
      label: "Built-up Area",
      value: `${formatAreaSqft(property.builtUpAreaSqft)} Built-up`,
    });
  } else if (property.superBuiltUpAreaSqft) {
    specs.push({
      key: "sba",
      label: "Super Built-up",
      value: `${formatAreaSqft(property.superBuiltUpAreaSqft)} SBA`,
    });
  }

  if (property.floorNumber !== null && property.floorNumber !== undefined) {
    specs.push({
      key: "floor",
      label: "Floor",
      value: formatFloor(property.floorNumber, property.totalFloors, "/"),
    });
  }

  if (property.furnishingStatus) {
    specs.push({
      key: "furnishing",
      label: "Furnishing",
      value: FURNISHING_MAP[property.furnishingStatus] ?? property.furnishingStatus,
    });
  }

  const parking =
    (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
  if (parking > 0) {
    specs.push({ key: "parking", label: "Parking", value: `${parking} Parking` });
  } else if (
    property.propertyAgeYears !== null &&
    property.propertyAgeYears !== undefined
  ) {
    specs.push({
      key: "age",
      label: "Age",
      value:
        property.propertyAgeYears === 0
          ? "New Property"
          : `${property.propertyAgeYears} yrs old`,
    });
  }

  return specs.slice(0, 6);
}

export function formatCardListingDate(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dt);
}

/** "Posted today", "Posted 3 days ago", then the date once "days ago" stops helping. */
export function formatPostedDate(isoDate?: string | null, now: Date = new Date()): string | null {
  const date = formatCardListingDate(isoDate);
  if (!date) return null;
  const days = Math.floor((now.getTime() - new Date(isoDate!).getTime()) / 86_400_000);
  if (days < 0 || days > 14) return `Posted ${date}`;
  if (days === 0) return "Posted today";
  return days === 1 ? "Posted yesterday" : `Posted ${days} days ago`;
}
