import {
  formatAreaSqft,
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import { resolveCardClassificationLabel } from "@/lib/property/card-specs";
import type { PropertySummary, PublicPropertySpecs } from "@/types";
import type { FacingDirectionValue, ListingStatusValue } from "@/validations/property";
import type {
  FurnishingStatusValue,
  PossessionStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

export const MAX_COMPARE_PROPERTIES = 4;
export const MIN_COMPARE_PROPERTIES = 2;

export type AreaUnit = "SQFT" | "SQM" | "SQYD";

export type ComparisonFilterMode = "ALL" | "DIFFERENCES" | "SIMILARITIES";

export interface ComparablePropertyDto {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  status: ListingStatusValue;
  transactionType: TransactionTypeValue;
  listingPurposeCode: string;
  category: PropertyCategoryValue;
  categoryName: string | null;
  propertyType: PropertyTypeValue;
  propertyTypeName: string | null;
  price: number;
  pricePerSqft: number | null;
  securityDeposit: number | null;
  maintenanceMonthly: number | null;
  isPriceNegotiable: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  carpetAreaSqft: number | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  plotAreaSqft: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  coveredParkingCount: number;
  openParkingCount: number;
  furnishingStatus: FurnishingStatusValue | null;
  facing: FacingDirectionValue | null;
  possessionStatus: PossessionStatusValue;
  availableFrom: string | null;
  propertyAgeYears: number | null;
  reraRegistrationNo: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  publishedAt: string | null;
  updatedAt: string | null;
  projectName: string | null;
  projectSlug: string | null;
  listerName: string;
  listerType: "OWNER" | "BROKER" | "BUILDER";
  coverImageUrl: string | null;
  coverImageAlt: string;
  location: {
    city: string;
    state: string;
    locality: string;
    subLocality: string | null;
    pincode: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  amenities: Array<{
    code: string;
    name: string;
    category: string;
  }>;
  publicSpecs?: PublicPropertySpecs;
}

export interface ComparisonCompatibilityReport {
  hasMixedTransactionPurpose: boolean;
  hasMixedCategories: boolean;
  hasMixedAreaBases: boolean;
  warnings: Array<{
    id: string;
    severity: "info" | "warning";
    title: string;
    description: string;
  }>;
  distinctPurposes: string[];
  distinctCategories: string[];
}

export type ComparisonCellKind =
  | "text"
  | "price"
  | "area"
  | "amenity_present"
  | "amenity_absent"
  | "amenity_unknown"
  | "not_comparable"
  | "unknown";

export interface ComparisonCell {
  propertyId: string;
  display: string;
  subLabel?: string | null;
  kind: ComparisonCellKind;
  comparableKey: string | null;
}

export type ComparisonRowDiffState =
  | "DIFFERENT"
  | "SAME"
  | "PARTIAL_UNKNOWN"
  | "ALL_UNKNOWN"
  | "NOT_COMPARABLE";

export interface ComparisonRow {
  id: string;
  label: string;
  helpText?: string;
  sectionId: ComparisonSectionId;
  cells: ComparisonCell[];
  diffState: ComparisonRowDiffState;
  alwaysKeepInDifferences?: boolean;
}

export type ComparisonSectionId =
  | "overview"
  | "pricing"
  | "area"
  | "specifications"
  | "amenities"
  | "availability"
  | "location";

export interface ComparisonSection {
  id: ComparisonSectionId;
  title: string;
  subtitle: string;
  rows: ComparisonRow[];
}

export function isRentalPurpose(
  transactionType: TransactionTypeValue,
  listingPurposeCode?: string | null
): boolean {
  const code = listingPurposeCode?.toUpperCase();
  if (code === "RENT" || code === "LEASE") return true;
  return (
    transactionType === "RENT" ||
    transactionType === "PG" ||
    (transactionType === "COMMERCIAL" && code !== "BUY")
  );
}

export function formatEnumLabel(val: string | null | undefined): string | null {
  if (!val) return null;
  return val
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

/**
 * Converts a recorded square-foot measurement to the chosen display unit.
 * Strictly converts display units ONLY — never converts between Carpet, Built-up, and Super Built-up.
 */
export function formatAreaInUnit(
  sqft: number | null | undefined,
  unit: AreaUnit
): string | null {
  if (sqft === null || sqft === undefined || !Number.isFinite(sqft) || sqft <= 0) {
    return null;
  }
  if (unit === "SQFT") {
    return formatAreaSqft(sqft);
  }
  if (unit === "SQM") {
    const sqm = sqft / 10.7639104;
    return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(sqm)} sq.m.`;
  }
  const sqyd = sqft / 9;
  return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(sqyd)} sq.yd.`;
}

export function formatAskingPriceDisplay(item: {
  price: number;
  transactionType: TransactionTypeValue;
  listingPurposeCode?: string | null;
}): string {
  if (!Number.isFinite(item.price) || item.price <= 0) {
    return "Price on Request";
  }
  const formatted = formatIndianPrice(item.price).compactFormatted;
  return isRentalPurpose(item.transactionType, item.listingPurposeCode)
    ? `${formatted}/month`
    : formatted;
}

function isPlotOrLandProperty(item: ComparablePropertyDto): boolean {
  return (
    item.propertyType === "RESIDENTIAL_PLOT" ||
    item.category === "PLOT_LAND" ||
    /\b(plot|land|agricultural)\b/i.test(item.propertyTypeName ?? "")
  );
}

export function resolvePrimaryAreaBasis(item: ComparablePropertyDto): {
  basis: "CARPET" | "PLOT" | "BUILT_UP" | "SUPER_BUILT_UP" | null;
  basisLabel: string | null;
  sqft: number | null;
} {
  if (isPlotOrLandProperty(item) && item.plotAreaSqft && item.plotAreaSqft > 0) {
    return { basis: "PLOT", basisLabel: "Plot Area", sqft: item.plotAreaSqft };
  }
  if (item.carpetAreaSqft && item.carpetAreaSqft > 0) {
    return { basis: "CARPET", basisLabel: "Carpet Area", sqft: item.carpetAreaSqft };
  }
  if (item.builtUpAreaSqft && item.builtUpAreaSqft > 0) {
    return { basis: "BUILT_UP", basisLabel: "Built-up Area", sqft: item.builtUpAreaSqft };
  }
  if (item.superBuiltUpAreaSqft && item.superBuiltUpAreaSqft > 0) {
    return {
      basis: "SUPER_BUILT_UP",
      basisLabel: "Super Built-up Area",
      sqft: item.superBuiltUpAreaSqft,
    };
  }
  if (item.plotAreaSqft && item.plotAreaSqft > 0) {
    return { basis: "PLOT", basisLabel: "Plot Area", sqft: item.plotAreaSqft };
  }
  return { basis: null, basisLabel: null, sqft: null };
}

function resolveSemanticCategoryGroup(
  item: ComparablePropertyDto
): "RESIDENTIAL_HOME" | "PLOT_LAND" | "COMMERCIAL" | "PG_COLIVING" {
  if (isPlotOrLandProperty(item)) {
    return "PLOT_LAND";
  }
  if (item.propertyType === "PG_ACCOMMODATION" || item.category === "PG_COLIVING") {
    return "PG_COLIVING";
  }
  if (
    item.category === "COMMERCIAL" ||
    item.propertyType.startsWith("COMMERCIAL_") ||
    item.propertyType === "RETAIL_SHOP" ||
    item.propertyType === "WAREHOUSE" ||
    item.propertyType === "CO_WORKING"
  ) {
    return "COMMERCIAL";
  }
  return "RESIDENTIAL_HOME";
}

export function analyzeComparisonCompatibility(
  items: readonly ComparablePropertyDto[]
): ComparisonCompatibilityReport {
  const purposeBuckets = new Set<string>();
  const categoryBuckets = new Set<string>();
  const areaBases = new Set<string>();

  for (const item of items) {
    purposeBuckets.add(
      isRentalPurpose(item.transactionType, item.listingPurposeCode)
        ? "Rent / Lease"
        : "Buy / Sale"
    );
    const group = resolveSemanticCategoryGroup(item);
    const groupLabel =
      group === "RESIDENTIAL_HOME"
        ? "Residential Homes"
        : group === "PLOT_LAND"
          ? "Plots & Land"
          : group === "COMMERCIAL"
            ? "Commercial"
            : "PG / Co-living";
    categoryBuckets.add(groupLabel);
    const area = resolvePrimaryAreaBasis(item);
    if (area.basisLabel) {
      areaBases.add(area.basisLabel);
    }
  }

  const hasMixedTransactionPurpose = purposeBuckets.size > 1;
  const hasMixedCategories = categoryBuckets.size > 1;
  const hasMixedAreaBases = areaBases.size > 1;

  const warnings: ComparisonCompatibilityReport["warnings"] = [];

  if (hasMixedTransactionPurpose) {
    warnings.push({
      id: "mixed-purpose",
      severity: "warning",
      title: "Mixed Buy and Rent/Lease Listings Selected",
      description:
        "You are comparing purchase prices alongside monthly rent or lease figures. Sale and rental totals are not directly equivalent — review each column's pricing period carefully or compare listings with the same purpose.",
    });
  }

  if (hasMixedCategories) {
    warnings.push({
      id: "mixed-categories",
      severity: "info",
      title: `Comparing Multiple Property Categories (${Array.from(categoryBuckets).join(" vs ")})`,
      description:
        "Common details like price, location, and availability are aligned across all properties, while category-specific fields (such as BHK, plot dimensions, or office workstations) appear only where applicable.",
    });
  }

  if (hasMixedAreaBases && !hasMixedTransactionPurpose) {
    warnings.push({
      id: "mixed-area-basis",
      severity: "info",
      title: "Different Area Measurement Bases Recorded",
      description: `Selected listings report different primary area types (${Array.from(areaBases).join(", ")}). Carpet area, built-up area, super built-up area, and plot area are displayed separately and never converted silently.`,
    });
  }

  return {
    hasMixedTransactionPurpose,
    hasMixedCategories,
    hasMixedAreaBases,
    warnings,
    distinctPurposes: Array.from(purposeBuckets),
    distinctCategories: Array.from(categoryBuckets),
  };
}

function classifyRowDiff(
  cells: readonly ComparisonCell[],
  forceNotComparable = false
): ComparisonRowDiffState {
  if (forceNotComparable) return "NOT_COMPARABLE";

  const knownKeys = cells
    .map((c) => c.comparableKey)
    .filter((k): k is string => k !== null && k !== "");

  if (knownKeys.length === 0) return "ALL_UNKNOWN";

  const uniqueKnown = new Set(knownKeys);
  if (uniqueKnown.size > 1) return "DIFFERENT";

  // All known values match, check if any cells were unknown
  if (knownKeys.length < cells.length) {
    return "PARTIAL_UNKNOWN";
  }

  return knownKeys.length >= 2 ? "SAME" : "ALL_UNKNOWN";
}

function makeRow(
  id: string,
  sectionId: ComparisonSectionId,
  label: string,
  cells: ComparisonCell[],
  options?: {
    helpText?: string;
    alwaysKeepInDifferences?: boolean;
    forceNotComparable?: boolean;
  }
): ComparisonRow {
  return {
    id,
    sectionId,
    label,
    helpText: options?.helpText,
    cells,
    diffState: classifyRowDiff(cells, options?.forceNotComparable),
    alwaysKeepInDifferences: options?.alwaysKeepInDifferences,
  };
}

function isRowAllUnknown(row: ComparisonRow): boolean {
  return row.diffState === "ALL_UNKNOWN";
}

/**
 * Builds the complete category-aware, transparent comparison matrix from 2-4 verified published listings.
 * Never fabricates scores, winners, area conversions, or absent amenities.
 */
export function buildComparisonSections(
  items: readonly ComparablePropertyDto[],
  options?: {
    areaUnit?: AreaUnit;
  }
): ComparisonSection[] {
  if (items.length === 0) return [];

  const unit: AreaUnit = options?.areaUnit ?? "SQFT";
  const compatibility = analyzeComparisonCompatibility(items);
  const groups = new Set(items.map(resolveSemanticCategoryGroup));

  const hasResidentialHome = groups.has("RESIDENTIAL_HOME");
  const hasPlotOrLand = groups.has("PLOT_LAND");
  const hasCommercial = groups.has("COMMERCIAL");
  const hasPg = groups.has("PG_COLIVING");
  const hasRental = items.some((i) =>
    isRentalPurpose(i.transactionType, i.listingPurposeCode)
  );
  const hasSale = items.some(
    (i) => !isRentalPurpose(i.transactionType, i.listingPurposeCode)
  );

  // 1. OVERVIEW
  const overviewRows: ComparisonRow[] = [
    makeRow(
      "property-type",
      "overview",
      "Property Type",
      items.map((item) => {
        const { typeLabel } = resolveCardClassificationLabel(item);
        return {
          propertyId: item.id,
          display: item.propertyTypeName || typeLabel,
          kind: "text",
          comparableKey: (item.propertyTypeName || typeLabel).toLowerCase(),
        };
      }),
      { alwaysKeepInDifferences: true }
    ),
    makeRow(
      "listing-purpose",
      "overview",
      "Listing Purpose",
      items.map((item) => {
        const { purposeLabel } = resolveCardClassificationLabel(item);
        return {
          propertyId: item.id,
          display: purposeLabel,
          kind: "text",
          comparableKey: purposeLabel.toLowerCase(),
        };
      }),
      { alwaysKeepInDifferences: true }
    ),
    makeRow(
      "project-society",
      "overview",
      "Project / Development",
      items.map((item) =>
        item.projectName
          ? {
              propertyId: item.id,
              display: item.projectName,
              kind: "text",
              comparableKey: item.projectName.toLowerCase(),
            }
          : {
              propertyId: item.id,
              display: "Not specified",
              kind: "unknown",
              comparableKey: null,
            }
      )
    ),
    makeRow(
      "advertiser",
      "overview",
      "Listed By",
      items.map((item) => ({
        propertyId: item.id,
        display: item.listerName,
        subLabel:
          item.listerType === "OWNER"
            ? "Direct Owner"
            : item.listerType === "BUILDER"
              ? "Builder Direct"
              : "Channel Partner",
        kind: "text",
        comparableKey: `${item.listerType}:${item.listerName.toLowerCase()}`,
      }))
    ),
    makeRow(
      "rera-number",
      "overview",
      "RERA Registration",
      items.map((item) =>
        item.reraRegistrationNo
          ? {
              propertyId: item.id,
              display: item.reraRegistrationNo,
              subLabel: "Provided by advertiser",
              kind: "text",
              comparableKey: item.reraRegistrationNo.toLowerCase(),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            }
      )
    ),
  ].filter(
    (row) => row.alwaysKeepInDifferences || !isRowAllUnknown(row)
  );

  // 2. PRICING
  const pricingRows: ComparisonRow[] = [
    makeRow(
      "asking-price",
      "pricing",
      hasRental && !hasSale
        ? "Monthly Rent"
        : hasSale && !hasRental
          ? "Asking Sale Price"
          : "Asking Price / Rent",
      items.map((item) => {
        const display = formatAskingPriceDisplay(item);
        const isRent = isRentalPurpose(
          item.transactionType,
          item.listingPurposeCode
        );
        return {
          propertyId: item.id,
          display,
          subLabel:
            item.price > 0
              ? [
                  isRent ? "Recurring monthly" : "One-time asking price",
                  item.isPriceNegotiable ? "Negotiable" : null,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "Contact advertiser for quote",
          kind: item.price > 0 ? "price" : "unknown",
          comparableKey:
            item.price > 0 && !compatibility.hasMixedTransactionPurpose
              ? `${isRent ? "RENT" : "BUY"}:${item.price}`
              : null,
        };
      }),
      {
        alwaysKeepInDifferences: true,
        forceNotComparable: compatibility.hasMixedTransactionPurpose,
        helpText:
          "Asking price excludes stamp duty, registration, and statutory taxes unless explicitly stated by the advertiser.",
      }
    ),
  ];

  // Price per sq.ft. — STRICTLY comparable only when area basis and sale/rent purpose match!
  if (!hasPg) {
    const ppsfCells: ComparisonCell[] = items.map((item) => {
      const areaInfo = resolvePrimaryAreaBasis(item);
      const isRent = isRentalPurpose(
        item.transactionType,
        item.listingPurposeCode
      );
      if (compatibility.hasMixedTransactionPurpose) {
        return {
          propertyId: item.id,
          display: "Not comparable",
          subLabel: "Mixed Buy & Rent selection",
          kind: "not_comparable",
          comparableKey: null,
        };
      }
      if (item.price <= 0 || !areaInfo.sqft || !areaInfo.basisLabel) {
        return {
          propertyId: item.id,
          display: "Not available",
          subLabel: item.price <= 0 ? "Price on Request" : "Area basis missing",
          kind: "unknown",
          comparableKey: null,
        };
      }
      const computedRate =
        item.pricePerSqft && item.pricePerSqft > 0
          ? item.pricePerSqft
          : Math.round(item.price / areaInfo.sqft);
      const rateFormatted = formatPricePerSqft(computedRate);
      return {
        propertyId: item.id,
        display: rateFormatted
          ? `${rateFormatted}${isRent ? " / mo" : ""}`
          : "Not available",
        subLabel: `Based on ${areaInfo.basisLabel}${compatibility.hasMixedAreaBases ? " (basis differs)" : ""}`,
        kind: compatibility.hasMixedAreaBases ? "not_comparable" : "price",
        comparableKey: compatibility.hasMixedAreaBases
          ? null
          : `${areaInfo.basis}:${computedRate}`,
      };
    });

    pricingRows.push(
      makeRow("price-per-sqft", "pricing", "Price per sq.ft.", ppsfCells, {
        forceNotComparable:
          compatibility.hasMixedTransactionPurpose ||
          compatibility.hasMixedAreaBases,
        helpText:
          "Carpet sq.ft. and super built-up sq.ft. rates are not interchangeable. Basis is always disclosed below each rate.",
      })
    );
  }

  if (hasRental) {
    pricingRows.push(
      makeRow(
        "security-deposit",
        "pricing",
        "Security Deposit",
        items.map((item) =>
          item.securityDeposit && item.securityDeposit > 0
            ? {
                propertyId: item.id,
                display: formatIndianPrice(item.securityDeposit).compactFormatted,
                subLabel: "Refundable one-time deposit",
                kind: "price",
                comparableKey: String(item.securityDeposit),
              }
            : {
                propertyId: item.id,
                display: isRentalPurpose(
                  item.transactionType,
                  item.listingPurposeCode
                )
                  ? "Not specified"
                  : "Not applicable",
                kind: "unknown",
                comparableKey: null,
              }
        )
      )
    );
  }

  pricingRows.push(
    makeRow(
      "maintenance-monthly",
      "pricing",
      "Monthly Maintenance",
      items.map((item) =>
        item.maintenanceMonthly && item.maintenanceMonthly > 0
          ? {
              propertyId: item.id,
              display: `${formatIndianPrice(item.maintenanceMonthly).fullFormatted}/month`,
              subLabel: "Recurring monthly",
              kind: "price",
              comparableKey: String(item.maintenanceMonthly),
            }
          : {
              propertyId: item.id,
              display: "Not specified",
              kind: "unknown",
              comparableKey: null,
            }
      )
    )
  );

  // 3. AREA (Strict separation of Carpet, Built-up, Super Built-up, and Plot Area)
  const areaRows: ComparisonRow[] = [
    makeRow(
      "carpet-area",
      "area",
      "Carpet Area",
      items.map((item) => {
        const label = formatAreaInUnit(item.carpetAreaSqft, unit);
        return label
          ? {
              propertyId: item.id,
              display: label,
              subLabel: "Usable interior area",
              kind: "area",
              comparableKey: String(item.carpetAreaSqft),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            };
      })
    ),
    makeRow(
      "built-up-area",
      "area",
      "Built-up Area",
      items.map((item) => {
        const label = formatAreaInUnit(item.builtUpAreaSqft, unit);
        return label
          ? {
              propertyId: item.id,
              display: label,
              kind: "area",
              comparableKey: String(item.builtUpAreaSqft),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            };
      })
    ),
    makeRow(
      "super-built-up-area",
      "area",
      "Super Built-up Area",
      items.map((item) => {
        const label = formatAreaInUnit(item.superBuiltUpAreaSqft, unit);
        return label
          ? {
              propertyId: item.id,
              display: label,
              kind: "area",
              comparableKey: String(item.superBuiltUpAreaSqft),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            };
      })
    ),
    makeRow(
      "plot-area",
      "area",
      "Plot / Land Area",
      items.map((item) => {
        const label = formatAreaInUnit(item.plotAreaSqft, unit);
        return label
          ? {
              propertyId: item.id,
              display: label,
              kind: "area",
              comparableKey: String(item.plotAreaSqft),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            };
      })
    ),
  ].filter((row) => !isRowAllUnknown(row));

  // 4. SPECIFICATIONS (Strictly Category-Aware!)
  const specRows: ComparisonRow[] = [];

  if (hasResidentialHome) {
    specRows.push(
      makeRow(
        "bedrooms",
        "specifications",
        "Configuration (BHK)",
        items.map((item) => {
          const isRes = resolveSemanticCategoryGroup(item) === "RESIDENTIAL_HOME";
          if (!isRes) {
            return {
              propertyId: item.id,
              display: "Not applicable",
              kind: "not_comparable",
              comparableKey: null,
            };
          }
          return item.bedrooms != null && item.bedrooms > 0
            ? {
                propertyId: item.id,
                display: `${item.bedrooms} BHK`,
                kind: "text",
                comparableKey: String(item.bedrooms),
              }
            : {
                propertyId: item.id,
                display: "Not provided",
                kind: "unknown",
                comparableKey: null,
              };
        })
      ),
      makeRow(
        "bathrooms",
        "specifications",
        "Bathrooms",
        items.map((item) =>
          item.bathrooms != null && item.bathrooms > 0
            ? {
                propertyId: item.id,
                display: `${item.bathrooms} ${item.bathrooms === 1 ? "Bathroom" : "Bathrooms"}`,
                kind: "text",
                comparableKey: String(item.bathrooms),
              }
            : {
                propertyId: item.id,
                display: "Not provided",
                kind: "unknown",
                comparableKey: null,
              }
        )
      ),
      makeRow(
        "balconies",
        "specifications",
        "Balconies",
        items.map((item) =>
          item.balconies != null && item.balconies > 0
            ? {
                propertyId: item.id,
                display: `${item.balconies} ${item.balconies === 1 ? "Balcony" : "Balconies"}`,
                kind: "text",
                comparableKey: String(item.balconies),
              }
            : {
                propertyId: item.id,
                display: "Not provided",
                kind: "unknown",
                comparableKey: null,
              }
        )
      )
    );
  }

  if (hasResidentialHome || hasCommercial || hasPg) {
    specRows.push(
      makeRow(
        "furnishing",
        "specifications",
        "Furnishing",
        items.map((item) => {
          const formatted = formatEnumLabel(item.furnishingStatus);
          return formatted
            ? {
                propertyId: item.id,
                display: formatted,
                kind: "text",
                comparableKey: formatted.toLowerCase(),
              }
            : {
                propertyId: item.id,
                display: "Not provided",
                kind: "unknown",
                comparableKey: null,
              };
        })
      ),
      makeRow(
        "floor",
        "specifications",
        "Floor / Total Floors",
        items.map((item) => {
          if (item.floorNumber != null && item.totalFloors != null) {
            return {
              propertyId: item.id,
              display: `Floor ${item.floorNumber} of ${item.totalFloors}`,
              kind: "text",
              comparableKey: `${item.floorNumber}/${item.totalFloors}`,
            };
          }
          if (item.floorNumber != null) {
            return {
              propertyId: item.id,
              display: `Floor ${item.floorNumber}`,
              kind: "text",
              comparableKey: String(item.floorNumber),
            };
          }
          if (item.totalFloors != null) {
            return {
              propertyId: item.id,
              display: `${item.totalFloors} Total Floors`,
              kind: "text",
              comparableKey: `total:${item.totalFloors}`,
            };
          }
          return {
            propertyId: item.id,
            display: "Not provided",
            kind: "unknown",
            comparableKey: null,
          };
        })
      ),
      makeRow(
        "parking",
        "specifications",
        "Parking",
        items.map((item) => {
          const total =
            (item.coveredParkingCount ?? 0) + (item.openParkingCount ?? 0);
          if (total <= 0) {
            return {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            };
          }
          const parts: string[] = [];
          if (item.coveredParkingCount > 0) {
            parts.push(`${item.coveredParkingCount} Covered`);
          }
          if (item.openParkingCount > 0) {
            parts.push(`${item.openParkingCount} Open`);
          }
          return {
            propertyId: item.id,
            display: parts.join(" · "),
            kind: "text",
            comparableKey: `${item.coveredParkingCount}:${item.openParkingCount}`,
          };
        })
      )
    );
  }

  specRows.push(
    makeRow(
      "facing",
      "specifications",
      "Facing Direction",
      items.map((item) => {
        const formatted = formatEnumLabel(item.facing);
        return formatted
          ? {
              propertyId: item.id,
              display: formatted,
              kind: "text",
              comparableKey: formatted.toLowerCase(),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            };
      })
    ),
    makeRow(
      "property-age",
      "specifications",
      "Property Age",
      items.map((item) =>
        item.propertyAgeYears != null && item.propertyAgeYears >= 0
          ? {
              propertyId: item.id,
              display:
                item.propertyAgeYears === 0
                  ? "New Construction"
                  : `${item.propertyAgeYears} ${item.propertyAgeYears === 1 ? "Year" : "Years"}`,
              kind: "text",
              comparableKey: String(item.propertyAgeYears),
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            }
      )
    )
  );

  // Category-specific commercial / plot / PG specs
  if (hasCommercial) {
    specRows.push(
      makeRow(
        "workstations",
        "specifications",
        "Workstations",
        items.map((item) =>
          item.publicSpecs?.workstations != null
            ? {
                propertyId: item.id,
                display: `${item.publicSpecs.workstations} Seats`,
                kind: "text",
                comparableKey: String(item.publicSpecs.workstations),
              }
            : {
                propertyId: item.id,
                display:
                  resolveSemanticCategoryGroup(item) === "COMMERCIAL"
                    ? "Not provided"
                    : "Not applicable",
                kind: "unknown",
                comparableKey: null,
              }
        )
      ),
      makeRow(
        "cabins",
        "specifications",
        "Cabins",
        items.map((item) =>
          item.publicSpecs?.cabins != null
            ? {
                propertyId: item.id,
                display: `${item.publicSpecs.cabins} Cabins`,
                kind: "text",
                comparableKey: String(item.publicSpecs.cabins),
              }
            : {
                propertyId: item.id,
                display:
                  resolveSemanticCategoryGroup(item) === "COMMERCIAL"
                    ? "Not provided"
                    : "Not applicable",
                kind: "unknown",
                comparableKey: null,
              }
        )
      )
    );
  }

  if (hasPlotOrLand) {
    specRows.push(
      makeRow(
        "road-width",
        "specifications",
        "Approach Road Width",
        items.map((item) =>
          item.publicSpecs?.roadWidthFt != null
            ? {
                propertyId: item.id,
                display: `${item.publicSpecs.roadWidthFt} ft`,
                kind: "text",
                comparableKey: String(item.publicSpecs.roadWidthFt),
              }
            : {
                propertyId: item.id,
                display:
                  resolveSemanticCategoryGroup(item) === "PLOT_LAND"
                    ? "Not provided"
                    : "Not applicable",
                kind: "unknown",
                comparableKey: null,
              }
        )
      ),
      makeRow(
        "ownership-type",
        "specifications",
        "Ownership Type",
        items.map((item) =>
          item.publicSpecs?.ownershipType
            ? {
                propertyId: item.id,
                display: item.publicSpecs.ownershipType,
                kind: "text",
                comparableKey: item.publicSpecs.ownershipType.toLowerCase(),
              }
            : {
                propertyId: item.id,
                display: "Not provided",
                kind: "unknown",
                comparableKey: null,
              }
        )
      )
    );
  }

  if (hasPg) {
    specRows.push(
      makeRow(
        "pg-gender",
        "specifications",
        "PG Occupancy Preference",
        items.map((item) =>
          item.publicSpecs?.pgGender
            ? {
                propertyId: item.id,
                display: item.publicSpecs.pgGender,
                kind: "text",
                comparableKey: item.publicSpecs.pgGender.toLowerCase(),
              }
            : {
                propertyId: item.id,
                display:
                  resolveSemanticCategoryGroup(item) === "PG_COLIVING"
                    ? "Not provided"
                    : "Not applicable",
                kind: "unknown",
                comparableKey: null,
              }
        )
      ),
      makeRow(
        "pg-sharing",
        "specifications",
        "Room Sharing Type",
        items.map((item) =>
          item.publicSpecs?.pgSharing
            ? {
                propertyId: item.id,
                display: item.publicSpecs.pgSharing,
                kind: "text",
                comparableKey: item.publicSpecs.pgSharing.toLowerCase(),
              }
            : {
                propertyId: item.id,
                display:
                  resolveSemanticCategoryGroup(item) === "PG_COLIVING"
                    ? "Not provided"
                    : "Not applicable",
                kind: "unknown",
                comparableKey: null,
              }
        )
      )
    );
  }

  const filteredSpecRows = specRows.filter((row) => !isRowAllUnknown(row));

  // 5. AMENITIES MATRIX (Strict distinction: Confirmed Present vs Not Provided — NEVER mark unknown as Confirmed Absent!)
  const amenityCatalog = new Map<string, { code: string; name: string }>();
  for (const item of items) {
    for (const am of item.amenities) {
      if (!amenityCatalog.has(am.code)) {
        amenityCatalog.set(am.code, { code: am.code, name: am.name });
      }
    }
  }

  const amenityRows: ComparisonRow[] = Array.from(amenityCatalog.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((amenity) => {
      const cells: ComparisonCell[] = items.map((item) => {
        const hasAmenity = item.amenities.some((a) => a.code === amenity.code);
        if (hasAmenity) {
          return {
            propertyId: item.id,
            display: "Confirmed Present",
            kind: "amenity_present",
            comparableKey: "PRESENT",
          };
        }
        return {
          propertyId: item.id,
          display: "Not provided",
          kind: "amenity_unknown",
          comparableKey: null,
        };
      });

      const presentCount = cells.filter((c) => c.kind === "amenity_present").length;
      const diffState: ComparisonRowDiffState =
        presentCount === items.length && items.length >= 2
          ? "SAME"
          : presentCount > 0
            ? "PARTIAL_UNKNOWN"
            : "ALL_UNKNOWN";

      return {
        id: `amenity-${amenity.code}`,
        sectionId: "amenities",
        label: amenity.name,
        cells,
        diffState,
      };
    });

  // 6. AVAILABILITY & STATUS
  const availabilityRows: ComparisonRow[] = [
    makeRow(
      "listing-status",
      "availability",
      "Listing Availability",
      items.map((item) => ({
        propertyId: item.id,
        display: item.status === "ACTIVE" ? "Available (Published)" : formatEnumLabel(item.status) ?? item.status,
        kind: "text",
        comparableKey: item.status,
      }))
    ),
    makeRow(
      "possession-status",
      "availability",
      "Possession / Construction Status",
      items.map((item) => ({
        propertyId: item.id,
        display: formatEnumLabel(item.possessionStatus) ?? item.possessionStatus,
        kind: "text",
        comparableKey: item.possessionStatus,
      }))
    ),
    makeRow(
      "available-from",
      "availability",
      "Available From",
      items.map((item) =>
        item.availableFrom
          ? {
              propertyId: item.id,
              display: item.availableFrom,
              kind: "text",
              comparableKey: item.availableFrom,
            }
          : {
              propertyId: item.id,
              display: "Not specified",
              kind: "unknown",
              comparableKey: null,
            }
      )
    ),
    makeRow(
      "last-updated",
      "availability",
      "Record Updated",
      items.map((item) => {
        if (!item.updatedAt) {
          return {
            propertyId: item.id,
            display: "Not recorded",
            kind: "unknown",
            comparableKey: null,
          };
        }
        try {
          const formatted = new Intl.DateTimeFormat("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }).format(new Date(item.updatedAt));
          return {
            propertyId: item.id,
            display: formatted,
            kind: "text",
            comparableKey: formatted,
          };
        } catch {
          return {
            propertyId: item.id,
            display: "Not recorded",
            kind: "unknown",
            comparableKey: null,
          };
        }
      })
    ),
  ].filter((row) => !isRowAllUnknown(row));

  // 7. LOCATION
  const locationRows: ComparisonRow[] = [
    makeRow(
      "city",
      "location",
      "City",
      items.map((item) => ({
        propertyId: item.id,
        display: item.location.city,
        kind: "text",
        comparableKey: item.location.city.toLowerCase(),
      })),
      { alwaysKeepInDifferences: true }
    ),
    makeRow(
      "locality",
      "location",
      "Locality",
      items.map((item) => ({
        propertyId: item.id,
        display: item.location.locality,
        subLabel: item.location.subLocality ?? null,
        kind: "text",
        comparableKey: item.location.locality.toLowerCase(),
      })),
      { alwaysKeepInDifferences: true }
    ),
    makeRow(
      "state",
      "location",
      "State / UT",
      items.map((item) => ({
        propertyId: item.id,
        display: item.location.state,
        kind: "text",
        comparableKey: item.location.state.toLowerCase(),
      }))
    ),
    makeRow(
      "pincode",
      "location",
      "PIN Code",
      items.map((item) =>
        item.location.pincode
          ? {
              propertyId: item.id,
              display: item.location.pincode,
              kind: "text",
              comparableKey: item.location.pincode,
            }
          : {
              propertyId: item.id,
              display: "Not provided",
              kind: "unknown",
              comparableKey: null,
            }
      )
    ),
    makeRow(
      "nearby-landmarks",
      "location",
      "Verified Nearby Landmarks",
      items.map((item) => ({
        propertyId: item.id,
        display: "Not available",
        subLabel: "Geocoded landmark feed not connected",
        kind: "unknown",
        comparableKey: null,
      })),
      {
        helpText:
          "Distance to metro stations, schools, or hospitals is only displayed when verified from a geocoded landmark data source.",
      }
    ),
  ];

  const sections: ComparisonSection[] = [
    {
      id: "overview",
      title: "Basic Overview",
      subtitle: "Core property classification, development context, and regulatory disclosures.",
      rows: overviewRows,
    },
    {
      id: "pricing",
      title: "Pricing Transparency",
      subtitle:
        "Clear distinction between asking price, recurring costs, deposits, and area-basis rates.",
      rows: pricingRows,
    },
  ];

  if (areaRows.length > 0) {
    sections.push({
      id: "area",
      title: "Area & Dimensions",
      subtitle:
        "Carpet, built-up, super built-up, and plot areas are displayed distinctly without unverified conversions.",
      rows: areaRows,
    });
  }

  if (filteredSpecRows.length > 0) {
    sections.push({
      id: "specifications",
      title: "Configuration & Specifications",
      subtitle: "Category-relevant layout, floor, furnishing, and parking specifications.",
      rows: filteredSpecRows,
    });
  }

  if (amenityRows.length > 0) {
    sections.push({
      id: "amenities",
      title: "Amenities Matrix",
      subtitle:
        "Confirmed amenities are listed per property. Unrecorded amenities are marked \"Not provided\" rather than assumed absent.",
      rows: amenityRows,
    });
  }

  sections.push(
    {
      id: "availability",
      title: "Availability & Possession",
      subtitle: "Current public listing status, possession readiness, and record freshness.",
      rows: availabilityRows,
    },
    {
      id: "location",
      title: "Location Context",
      subtitle: "Canonical city, locality, and state hierarchy with privacy-protected map context.",
      rows: locationRows,
    }
  );

  return sections;
}

/**
 * Filters comparison sections cleanly for ALL, DIFFERENCES, or SIMILARITIES view modes.
 */
export function filterComparisonSections(
  sections: readonly ComparisonSection[],
  mode: ComparisonFilterMode
): ComparisonSection[] {
  if (mode === "ALL") return [...sections];

  return sections
    .map((section) => {
      const rows = section.rows.filter((row) => {
        if (mode === "DIFFERENCES") {
          if (row.alwaysKeepInDifferences) return true;
          return (
            row.diffState === "DIFFERENT" ||
            row.diffState === "PARTIAL_UNKNOWN" ||
            row.diffState === "NOT_COMPARABLE"
          );
        }
        // SIMILARITIES: strictly rows where known values genuinely match across all columns (NEVER unknown == unknown)
        return row.diffState === "SAME";
      });
      return { ...section, rows };
    })
    .filter((section) => section.rows.length > 0);
}

/**
 * Converts a PropertySummary (used in Search cards / Tray) to a ComparablePropertyDto
 * for instant local display or testing.
 */
export function propertySummaryToComparable(
  prop: PropertySummary
): ComparablePropertyDto {
  const cover = prop.media.find((m) => m.isPrimary) ?? prop.media[0] ?? null;
  return {
    id: prop.id,
    slug: prop.slug,
    referenceCode: prop.referenceCode,
    title: prop.title,
    status: prop.status,
    transactionType: prop.transactionType,
    listingPurposeCode:
      prop.listingPurposeCode ??
      (prop.transactionType === "RENT" || prop.transactionType === "PG"
        ? "RENT"
        : prop.transactionType === "COMMERCIAL"
          ? "LEASE"
          : "BUY"),
    category: prop.category ?? "RESIDENTIAL",
    categoryName: prop.categoryName ?? null,
    propertyType: prop.propertyType,
    propertyTypeName: prop.propertyTypeName ?? null,
    price: prop.price,
    pricePerSqft: prop.pricePerSqft ?? null,
    securityDeposit: prop.securityDeposit ?? null,
    maintenanceMonthly: prop.maintenanceMonthly ?? null,
    isPriceNegotiable: prop.isPriceNegotiable,
    bedrooms: prop.bedrooms ?? null,
    bathrooms: prop.bathrooms ?? null,
    balconies: prop.balconies ?? null,
    carpetAreaSqft: prop.carpetAreaSqft ?? null,
    builtUpAreaSqft: prop.builtUpAreaSqft ?? null,
    superBuiltUpAreaSqft: prop.superBuiltUpAreaSqft ?? null,
    plotAreaSqft: prop.plotAreaSqft ?? null,
    floorNumber: prop.floorNumber ?? null,
    totalFloors: prop.totalFloors ?? null,
    coveredParkingCount: prop.coveredParkingCount ?? 0,
    openParkingCount: prop.openParkingCount ?? 0,
    furnishingStatus: prop.furnishingStatus ?? null,
    facing: prop.facing ?? null,
    possessionStatus: prop.possessionStatus,
    availableFrom: prop.availableFrom ?? null,
    propertyAgeYears: prop.propertyAgeYears ?? null,
    reraRegistrationNo: prop.reraRegistrationNo ?? null,
    isVerified: prop.isVerified,
    isFeatured: prop.isFeatured,
    publishedAt: prop.publishedAt ?? null,
    updatedAt: prop.publishedAt ?? prop.createdAt ?? null,
    projectName: prop.projectName ?? null,
    projectSlug: null,
    listerName: prop.listerName,
    listerType: prop.listerType,
    coverImageUrl: cover?.url ?? null,
    coverImageAlt: cover?.altText ?? prop.title,
    location: {
      city: prop.location.city,
      state: prop.location.state,
      locality: prop.location.locality,
      subLocality: prop.location.subLocality ?? null,
      pincode: prop.location.pincode ?? null,
      latitude: prop.location.latitude ?? null,
      longitude: prop.location.longitude ?? null,
    },
    amenities: (prop.amenities ?? []).map((a) => ({
      code: a.code,
      name: a.name,
      category: "GENERAL",
    })),
    publicSpecs: prop.publicSpecs,
  };
}
