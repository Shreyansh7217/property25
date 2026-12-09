import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type { PropertySummary } from "@/types";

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

export function resolveListingKind(property: Pick<PropertySummary, "transactionType" | "category" | "propertyType">) {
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
      : purpose === "RENT" || property.transactionType === "RENT" || property.transactionType === "PG"
        ? "For Rent"
        : "For Sale";

  const typeLabel =
    property.propertyTypeName ||
    TYPE_LABEL_MAP[property.propertyType] ||
    property.categoryName ||
    "Property";

  return { purposeLabel, typeLabel };
}

/**
 * Type-aware PropertyCard specification resolver:
 * Ensures Apartments show BHK/carpet area/floor/furnishing, Plots show plot area/road width/facing,
 * Offices show commercial area/workstations/cabins, and PGs show sharing/food/facilities.
 */
export function resolveCardSpecifications(property: PropertySummary): CardSpecificationChip[] {
  const { isPlot, isPg, isCommercial, isResidential } = resolveListingKind(property);
  const specs: CardSpecificationChip[] = [];
  const pub = property.publicSpecs;

  if (isResidential && property.bedrooms !== null && property.bedrooms !== undefined) {
    specs.push({
      key: "bhk",
      label: "Configuration",
      value: property.bedrooms === 0 ? "1 RK" : `${property.bedrooms} BHK`,
    });
  }

  if (isPlot) {
    const areaVal = property.plotAreaSqft ?? property.carpetAreaSqft;
    if (areaVal) {
      specs.push({ key: "area", label: "Plot Area", value: `${formatAreaSqft(areaVal)} Plot` });
    }
    if (pub?.roadWidthFt) {
      specs.push({ key: "roadWidth", label: "Road Width", value: `${pub.roadWidthFt} ft Road` });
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

  if (isPg) {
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
        value: `From ${property.availableFrom}`,
      });
    }
    return specs.slice(0, 6);
  }

  if (isCommercial) {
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
        value: property.totalFloors
          ? `Floor ${property.floorNumber}/${property.totalFloors}`
          : `Floor ${property.floorNumber}`,
      });
    }
    if (property.furnishingStatus) {
      specs.push({
        key: "furnishing",
        label: "Fit-out",
        value: FURNISHING_MAP[property.furnishingStatus] ?? property.furnishingStatus,
      });
    }
    const parking = (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
    if (parking > 0) {
      specs.push({ key: "parking", label: "Parking", value: `${parking} Parking` });
    }
    return specs.slice(0, 6);
  }

  // Residential Apartments / Villas / Houses / Builder Floors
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
      value: property.totalFloors
        ? `Floor ${property.floorNumber}/${property.totalFloors}`
        : `Floor ${property.floorNumber}`,
    });
  }

  if (property.furnishingStatus) {
    specs.push({
      key: "furnishing",
      label: "Furnishing",
      value: FURNISHING_MAP[property.furnishingStatus] ?? property.furnishingStatus,
    });
  }

  const parking = (property.coveredParkingCount ?? 0) + (property.openParkingCount ?? 0);
  if (parking > 0) {
    specs.push({ key: "parking", label: "Parking", value: `${parking} Parking` });
  } else if (property.propertyAgeYears !== null && property.propertyAgeYears !== undefined) {
    specs.push({
      key: "age",
      label: "Age",
      value: property.propertyAgeYears === 0 ? "New Property" : `${property.propertyAgeYears} yrs old`,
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
