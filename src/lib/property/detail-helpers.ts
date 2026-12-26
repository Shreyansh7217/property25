import {
  formatAreaSqft,
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import { resolveCardClassificationLabel, resolveListingKind } from "@/lib/property/card-specs";
import { RATE_BASIS_LABELS, resolveRateForArea } from "@/lib/property/rate-basis";
import type { ResolvedPropertyField } from "@/modules/taxonomy/field-engine";
import type {
  CategorizedPropertyMedia,
  PropertyBreadcrumbItem,
  PropertyDetailMediaItem,
  PropertyDynamicSpecField,
  PropertyDynamicSpecSection,
  PropertyHighlightItem,
  PublicAdvertiserSummary,
} from "@/types/property-detail";
import type { PublicPropertySpecs } from "@/types";
import type {
  FurnishingStatusValue,
  PossessionStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";
import type { FacingDirectionValue } from "@/validations/property";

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
  NORTH_EAST: "North-East Facing",
  NORTH_WEST: "North-West Facing",
  SOUTH_EAST: "South-East Facing",
  SOUTH_WEST: "South-West Facing",
};

const POSSESSION_LABELS: Record<PossessionStatusValue, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

const AREA_UNIT_LABELS: Record<string, string> = {
  SQFT: "sq.ft.",
  SQYD: "sq.yd.",
  SQM: "sq.m.",
  ACRES: "acres",
};

const SECTION_TITLE_MAP: Record<string, string> = {
  area: "Area & Dimensions",
  configuration: "Rooms & Configuration",
  flooring: "Floor & Structure",
  furnishing: "Furnishing & Fit-out",
  legal: "Ownership & Statutory",
  parking: "Parking & Access",
  commercial: "Commercial Readiness",
  pg: "PG / Co-living Rules & Meals",
  plot: "Land & Plot Specifications",
  utilities: "Utilities & Backup",
  general: "Additional Specifications",
};

export function categorizePropertyMedia(
  media: readonly PropertyDetailMediaItem[]
): CategorizedPropertyMedia {
  const sorted = [...media].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  const photos = sorted.filter(
    (item) => item.mediaType === "IMAGE" || item.mediaType === "SITE_PLAN"
  );
  const floorPlans = sorted.filter((item) => item.mediaType === "FLOOR_PLAN");
  const videos = sorted.filter((item) => item.mediaType === "VIDEO");
  const virtualTours = sorted.filter((item) => item.mediaType === "VIRTUAL_TOUR");
  const brochures = sorted.filter((item) => item.mediaType === "BROCHURE");

  const categorySet = new Set<string>();
  for (const photo of photos) {
    const category = photo.mediaCategory?.trim();
    if (category) {
      categorySet.add(category);
    }
  }

  return {
    photos,
    floorPlans,
    videos,
    virtualTours,
    brochures,
    photoCategories: Array.from(categorySet),
    totalCount: sorted.length,
  };
}

export interface HighlightInput {
  transactionType: TransactionTypeValue;
  category: PropertyCategoryValue;
  propertyType: PropertyTypeValue;
  bedrooms?: number | null;
  bathrooms?: number | null;
  balconies?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  floorNumber?: number | null;
  totalFloors?: number | null;
  coveredParkingCount?: number;
  openParkingCount?: number;
  furnishingStatus?: FurnishingStatusValue | null;
  facing?: FacingDirectionValue | null;
  possessionStatus: PossessionStatusValue;
  propertyAgeYears?: number | null;
  availableFrom?: string | null;
  securityDeposit?: number | null;
  reraRegistrationNo?: string | null;
  publicSpecs?: PublicPropertySpecs;
}

export function buildPropertyHighlights(
  input: HighlightInput
): PropertyHighlightItem[] {
  const { isPlot, isPg, isCommercial, isResidential } = resolveListingKind({
    transactionType: input.transactionType,
    category: input.category,
    propertyType: input.propertyType,
  });

  const highlights: PropertyHighlightItem[] = [];

  if (isResidential && input.bedrooms !== null && input.bedrooms !== undefined) {
    const bathText = input.bathrooms ? ` · ${input.bathrooms} Baths` : "";
    const balconyText = input.balconies ? ` · ${input.balconies} Balconies` : "";
    highlights.push({
      key: "configuration",
      label: "Configuration",
      value: `${input.bedrooms === 0 ? "1 RK / Studio" : `${input.bedrooms} BHK`}${bathText}${balconyText}`,
      iconKey: "bed",
    });
  }

  if (isPlot) {
    const plotArea = input.plotAreaSqft ?? input.carpetAreaSqft;
    if (plotArea) {
      highlights.push({
        key: "plot-area",
        label: "Plot Area",
        value: `${formatAreaSqft(plotArea)} (${Math.round(plotArea / 9).toLocaleString("en-IN")} sq.yd.)`,
        iconKey: "plot",
      });
    }
    if (input.publicSpecs?.roadWidthFt) {
      highlights.push({
        key: "road-width",
        label: "Front Road Width",
        value: `${input.publicSpecs.roadWidthFt} Feet`,
        iconKey: "plot",
      });
    }
    if (input.publicSpecs?.ownershipType) {
      highlights.push({
        key: "ownership",
        label: "Ownership Type",
        value: formatReadableEnumToken(input.publicSpecs.ownershipType),
        iconKey: "shield",
      });
    }
    if (input.facing) {
      highlights.push({
        key: "facing",
        label: "Plot Facing",
        value: FACING_LABELS[input.facing] ?? input.facing,
        iconKey: "facing",
      });
    }
  } else if (isPg) {
    if (input.publicSpecs?.pgGender) {
      highlights.push({
        key: "pg-gender",
        label: "Resident Preference",
        value: `${formatReadableEnumToken(input.publicSpecs.pgGender)} Only`,
        iconKey: "pg",
      });
    }
    if (input.publicSpecs?.pgSharing) {
      highlights.push({
        key: "pg-sharing",
        label: "Sharing / Occupancy",
        value: formatReadableEnumToken(input.publicSpecs.pgSharing),
        iconKey: "bed",
      });
    }
    if (input.publicSpecs?.foodIncluded !== undefined) {
      highlights.push({
        key: "meals",
        label: "Food / Dining",
        value: input.publicSpecs.foodIncluded ? "Meals Included" : "Optional / Self Dining",
        iconKey: "pg",
      });
    }
    if (input.securityDeposit) {
      highlights.push({
        key: "deposit",
        label: "Security Deposit",
        value: formatIndianPrice(input.securityDeposit).compactFormatted,
        iconKey: "shield",
      });
    }
    if (input.availableFrom) {
      highlights.push({
        key: "available",
        label: "Move-In From",
        value: input.availableFrom,
        iconKey: "possession",
      });
    }
  } else if (isCommercial) {
    const primaryArea =
      input.carpetAreaSqft ?? input.superBuiltUpAreaSqft ?? input.builtUpAreaSqft;
    const primaryAreaText = primaryArea ? formatAreaSqft(primaryArea) : null;
    if (primaryAreaText) {
      highlights.push({
        key: "area",
        label: input.carpetAreaSqft ? "Carpet Area" : "Leasable / Built Area",
        value: primaryAreaText,
        iconKey: "area",
      });
    }
    if (input.publicSpecs?.workstations) {
      highlights.push({
        key: "workstations",
        label: "Workstations",
        value: `${input.publicSpecs.workstations} Seats`,
        iconKey: "office",
      });
    }
    if (input.publicSpecs?.cabins) {
      highlights.push({
        key: "cabins",
        label: "Private Cabins",
        value: `${input.publicSpecs.cabins} Cabins`,
        iconKey: "office",
      });
    }
  } else {
    const areaLabel = input.carpetAreaSqft
      ? "Carpet Area"
      : input.superBuiltUpAreaSqft
        ? "Super Built-up"
        : "Built-up Area";
    const areaVal =
      input.carpetAreaSqft ?? input.superBuiltUpAreaSqft ?? input.builtUpAreaSqft;
    const areaText = areaVal ? formatAreaSqft(areaVal) : null;
    if (areaText) {
      highlights.push({
        key: "area",
        label: areaLabel,
        value: areaText,
        iconKey: "area",
      });
    }
  }

  if (!isPlot && !isPg && input.floorNumber !== null && input.floorNumber !== undefined) {
    highlights.push({
      key: "floor",
      label: "Floor Level",
      value: input.totalFloors
        ? `${formatOrdinalFloor(input.floorNumber)} of ${input.totalFloors} Floors`
        : formatOrdinalFloor(input.floorNumber),
      iconKey: "floor",
    });
  }

  if (!isPlot && input.furnishingStatus) {
    highlights.push({
      key: "furnishing",
      label: isCommercial ? "Fit-out Condition" : "Furnishing",
      value: FURNISHING_LABELS[input.furnishingStatus] ?? input.furnishingStatus,
      iconKey: "furnishing",
    });
  }

  if (!isPlot && !isPg && input.facing) {
    highlights.push({
      key: "facing",
      label: "Orientation",
      value: FACING_LABELS[input.facing] ?? input.facing,
      iconKey: "facing",
    });
  }

  const totalParking = (input.coveredParkingCount ?? 0) + (input.openParkingCount ?? 0);
  if (!isPlot && !isPg && totalParking > 0) {
    const parts: string[] = [];
    if ((input.coveredParkingCount ?? 0) > 0) {
      parts.push(`${input.coveredParkingCount} Covered`);
    }
    if ((input.openParkingCount ?? 0) > 0) {
      parts.push(`${input.openParkingCount} Open`);
    }
    highlights.push({
      key: "parking",
      label: "Parking",
      value: parts.join(" · "),
      iconKey: "parking",
    });
  }

  highlights.push({
    key: "possession",
    label: "Possession",
    value: POSSESSION_LABELS[input.possessionStatus] ?? input.possessionStatus,
    iconKey: "possession",
  });

  if (input.propertyAgeYears !== null && input.propertyAgeYears !== undefined && !isPlot) {
    highlights.push({
      key: "age",
      label: "Property Age",
      value:
        input.propertyAgeYears === 0
          ? "Newly Constructed"
          : `${input.propertyAgeYears} ${input.propertyAgeYears === 1 ? "Year" : "Years"}`,
      iconKey: "age",
    });
  }

  if (input.reraRegistrationNo) {
    highlights.push({
      key: "rera",
      label: "RERA Identifier",
      value: input.reraRegistrationNo,
      iconKey: "shield",
    });
  }

  return highlights.slice(0, 8);
}

export interface AreaUnitRow {
  key: string;
  label: string;
  basisLabel: string;
  sqft: number;
  sqYd: number;
  sqMeter: string;
  acres?: string | null;
  rateLabel?: string | null;
}

export function buildAreaBreakdown(params: {
  price: number;
  pricePerSqft?: number | null;
  transactionType: TransactionTypeValue;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
}): AreaUnitRow[] {
  const isRental = params.transactionType === "RENT" || params.transactionType === "PG";
  const rows: Array<{
    key: string;
    label: string;
    basisLabel: string;
    sqft?: number | null;
  }> = [
    { key: "carpet", label: "Carpet Area", basisLabel: RATE_BASIS_LABELS.CARPET, sqft: params.carpetAreaSqft },
    { key: "builtUp", label: "Built-up Area", basisLabel: RATE_BASIS_LABELS.BUILT_UP, sqft: params.builtUpAreaSqft },
    {
      key: "superBuiltUp",
      label: "Super Built-up Area",
      basisLabel: RATE_BASIS_LABELS.SUPER_BUILT_UP,
      sqft: params.superBuiltUpAreaSqft,
    },
    { key: "plot", label: "Plot / Land Area", basisLabel: RATE_BASIS_LABELS.PLOT, sqft: params.plotAreaSqft },
  ];

  const resolved: AreaUnitRow[] = [];
  for (const row of rows) {
    if (!row.sqft || row.sqft <= 0) continue;
    const computedRate =
      !isRental && params.price > 0
        ? formatPricePerSqft(
            resolveRateForArea(params.price, row.sqft, params.pricePerSqft)
          )
        : null;
    // Exact imperial-to-acre conversion (1 acre = 43,560 sq.ft.) shown for sizable land plots
    const acres =
      row.key === "plot" && row.sqft >= 4356
        ? (row.sqft / 43560).toFixed(2)
        : null;
    resolved.push({
      key: row.key,
      label: row.label,
      basisLabel: row.basisLabel,
      sqft: row.sqft,
      sqYd: Math.round(row.sqft / 9),
      sqMeter: (row.sqft * 0.092903).toFixed(1),
      acres,
      rateLabel: computedRate,
    });
  }
  return resolved;
}

export function formatDynamicFieldValue(
  rawValue: unknown,
  field?: ResolvedPropertyField
): string | null {
  if (rawValue === undefined || rawValue === null || rawValue === "") {
    return null;
  }

  if (typeof rawValue === "boolean") {
    return rawValue ? "Yes" : "No";
  }

  if (Array.isArray(rawValue)) {
    if (rawValue.length === 0) return null;
    const labels = rawValue
      .map((token) => {
        const option = field?.options.find((opt) => opt.value === String(token));
        return option?.label ?? formatReadableEnumToken(String(token));
      })
      .filter(Boolean);
    return labels.length > 0 ? labels.join(", ") : null;
  }

  if (typeof rawValue === "object") {
    const obj = rawValue as Record<string, unknown>;
    if ("value" in obj && typeof obj.value === "number") {
      const unitCode = typeof obj.unit === "string" ? obj.unit : field?.unitType ?? "SQFT";
      const unitLabel = AREA_UNIT_LABELS[unitCode] ?? unitCode.toLowerCase();
      return `${obj.value.toLocaleString("en-IN")} ${unitLabel}`;
    }
    return null;
  }

  if (typeof rawValue === "number") {
    if (field?.dataType === "CURRENCY") {
      return formatIndianPrice(rawValue).fullFormatted;
    }
    const unit = field?.unitType ? ` ${field.unitType}` : "";
    return `${rawValue.toLocaleString("en-IN")}${unit}`;
  }

  const str = String(rawValue).trim();
  if (!str) return null;

  if (field?.options && field.options.length > 0) {
    const option = field.options.find((opt) => opt.value === str);
    if (option) return option.label;
  }

  if (field?.dataType === "DATE") {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(parsed);
    }
  }

  if (/^[A-Z0-9_]+$/.test(str)) {
    return formatReadableEnumToken(str);
  }

  const unitSuffix = field?.unitType ? ` ${field.unitType}` : "";
  return `${str}${unitSuffix}`;
}

export function buildDynamicAttributeSections(
  resolvedFields: readonly ResolvedPropertyField[],
  rawAttributes: Record<string, unknown> | null | undefined
): PropertyDynamicSpecSection[] {
  if (!rawAttributes || typeof rawAttributes !== "object") {
    return [];
  }

  const sectionMap = new Map<string, PropertyDynamicSpecField[]>();
  const consumedKeys = new Set<string>();

  for (const field of resolvedFields) {
    if (!field.isVisible || !field.currentlyVisible) continue;
    const raw = rawAttributes[field.key];
    const formatted = formatDynamicFieldValue(raw, field);
    if (!formatted) continue;

    consumedKeys.add(field.key);
    const sectionKey = field.sectionName || field.groupKey || "general";
    const sectionTitle =
      SECTION_TITLE_MAP[sectionKey] ?? formatReadableEnumToken(sectionKey);
    const existing = sectionMap.get(sectionTitle) ?? [];
    existing.push({
      key: field.key,
      label: field.label,
      displayValue: formatted,
      unitType: field.unitType,
      helpText: field.helpText,
    });
    sectionMap.set(sectionTitle, existing);
  }

  // Surface any safe, non-consumed legacy attributes stored cleanly in dynamicAttributes
  const extraFields: PropertyDynamicSpecField[] = [];
  for (const [key, raw] of Object.entries(rawAttributes)) {
    if (consumedKeys.has(key) || key.startsWith("_") || key === "internalNotes") {
      continue;
    }
    const formatted = formatDynamicFieldValue(raw);
    if (!formatted) continue;
    extraFields.push({
      key,
      label: formatCamelOrSnakeLabel(key),
      displayValue: formatted,
    });
  }

  if (extraFields.length > 0) {
    const existing = sectionMap.get("Additional Specifications") ?? [];
    sectionMap.set("Additional Specifications", [...existing, ...extraFields]);
  }

  return Array.from(sectionMap.entries()).map(([sectionName, fields]) => ({
    sectionName,
    fields,
  }));
}

export function buildPropertyBreadcrumbs(params: {
  title: string;
  transactionType: TransactionTypeValue;
  category: PropertyCategoryValue;
  propertyType: PropertyTypeValue;
  categoryName?: string | null;
  propertyTypeName?: string | null;
  listingPurposeCode?: string | null;
  city: string;
  citySlug?: string | null;
  locality: string;
  localitySlug?: string | null;
}): PropertyBreadcrumbItem[] {
  const { purposeLabel, typeLabel } = resolveCardClassificationLabel({
    transactionType: params.transactionType,
    category: params.category,
    propertyType: params.propertyType,
    propertyTypeName: params.propertyTypeName,
    categoryName: params.categoryName,
    listingPurposeCode: params.listingPurposeCode,
  } as Parameters<typeof resolveCardClassificationLabel>[0]);

  const intentParam =
    params.transactionType === "RENT"
      ? "rent"
      : params.transactionType === "PG"
        ? "pg"
        : params.transactionType === "COMMERCIAL"
          ? "commercial"
          : params.transactionType === "PLOT"
            ? "plot"
            : "buy";

  const breadcrumbs: PropertyBreadcrumbItem[] = [
    { label: "Home", href: "/" },
    {
      label: `${typeLabel} ${purposeLabel}`,
      href: `/properties?intent=${encodeURIComponent(intentParam)}&type=${encodeURIComponent(params.propertyType)}`,
    },
  ];

  if (params.city) {
    breadcrumbs.push({
      label: params.city,
      href: `/properties?intent=${encodeURIComponent(intentParam)}&city=${encodeURIComponent(
        params.citySlug ?? params.city.toLowerCase().replace(/\s+/g, "-")
      )}`,
    });
  }

  if (params.locality) {
    breadcrumbs.push({
      label: params.locality,
      href: `/properties?intent=${encodeURIComponent(intentParam)}&city=${encodeURIComponent(
        params.citySlug ?? params.city.toLowerCase().replace(/\s+/g, "-")
      )}&locality=${encodeURIComponent(
        params.localitySlug ?? params.locality.toLowerCase().replace(/\s+/g, "-")
      )}`,
    });
  }

  breadcrumbs.push({ label: params.title });
  return breadcrumbs;
}

export function sanitizePublicAdvertiser(input: {
  listerFullName?: string | null;
  ownerFullName?: string | null;
  listerRoles?: readonly string[];
  ownerRoles?: readonly string[];
  isVerifiedBusiness?: boolean;
  organization?: {
    name: string;
    slug?: string | null;
    description?: string | null;
    type: string;
    status: string;
    reraRegistrationNo?: string | null;
    headquartersCity?: string | null;
    establishedYear?: number | null;
    logoUrl?: string | null;
  } | null;
  activeListingsCount: number;
}): PublicAdvertiserSummary {
  const roles = new Set([
    ...(input.listerRoles ?? []),
    ...(input.ownerRoles ?? []),
  ]);

  let roleType: PublicAdvertiserSummary["roleType"] = "OWNER";
  let roleLabel = "Property Owner";

  if (
    input.organization?.type === "BUILDER_DEVELOPER" ||
    roles.has("BUILDER") ||
    roles.has("BUILDER_STAFF")
  ) {
    roleType = "BUILDER";
    roleLabel = "Builder / Developer";
  } else if (
    input.organization?.type === "BROKER_AGENCY" ||
    roles.has("BROKER") ||
    roles.has("AGENCY_ADMIN")
  ) {
    roleType = "BROKER";
    roleLabel = "Real Estate Broker";
  }

  const isOrganizationVerified = input.organization?.status === "VERIFIED";
  const isBusinessVerified = Boolean(input.isVerifiedBusiness || isOrganizationVerified);

  const displayName =
    input.organization?.name ??
    input.listerFullName?.trim() ??
    input.ownerFullName?.trim() ??
    "Property Advertiser";

  let verificationBadgeText: string | null = null;
  if (isOrganizationVerified || input.isVerifiedBusiness) {
    verificationBadgeText =
      roleType === "BUILDER"
        ? "Verified Developer"
        : roleType === "BROKER"
          ? "Verified Channel Partner"
          : "Identity Verified";
  }

  return {
    roleType,
    roleLabel,
    displayName,
    organizationName: input.organization?.name ?? null,
    organizationSlug: input.organization?.slug ?? null,
    organizationDescription: input.organization?.description ?? null,
    isBusinessVerified,
    isOrganizationVerified,
    verificationBadgeText,
    reraRegistrationNo: input.organization?.reraRegistrationNo ?? null,
    headquartersCity: input.organization?.headquartersCity ?? null,
    establishedYear: input.organization?.establishedYear ?? null,
    activeListingsCount: Math.max(0, input.activeListingsCount),
    logoUrl: input.organization?.logoUrl ?? null,
  };
}

function formatReadableEnumToken(value: string): string {
  return value
    .toLowerCase()
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatCamelOrSnakeLabel(value: string): string {
  const spaced = value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ");
  return spaced
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function formatOrdinalFloor(floor: number): string {
  if (floor === 0) return "Ground Floor";
  if (floor < 0) return `Basement ${Math.abs(floor)}`;
  const mod100 = floor % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${floor}th Floor`;
  switch (floor % 10) {
    case 1:
      return `${floor}st Floor`;
    case 2:
      return `${floor}nd Floor`;
    case 3:
      return `${floor}rd Floor`;
    default:
      return `${floor}th Floor`;
  }
}
