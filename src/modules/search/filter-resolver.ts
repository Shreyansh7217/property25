import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { SEED_LISTING_PURPOSES, SEED_PROPERTY_CATEGORIES, SEED_PROPERTY_TYPES, FIELD_TEMPLATE_MAP, SEED_FIELD_DEFINITIONS } from "@/modules/taxonomy/seed-data";
import type { ListingPurposeCodeValue } from "@/validations/taxonomy";
import {
  type AreaMetricValue,
  type FilterPresentationControlValue,
  type QuickSelectRange,
} from "@/validations/search-config";

import {
  type FilterOptionItem,
  type ResolvedSearchFilterItem,
  type ResolvedSearchFilterSchema,
} from "@/lib/search/types";
import { pruneIncompatibleFilters } from "@/lib/search/prune-filters";

export type { FilterOptionItem, ResolvedSearchFilterItem, ResolvedSearchFilterSchema };
export { pruneIncompatibleFilters };

export const BUY_BUDGET_QUICK_RANGES: QuickSelectRange[] = [
  { label: "Under ₹50 L", max: 5_000_000 },
  { label: "₹50 L – ₹1 Cr", min: 5_000_000, max: 10_000_000 },
  { label: "₹1 Cr – ₹2 Cr", min: 10_000_000, max: 20_000_000 },
  { label: "₹2 Cr – ₹5 Cr", min: 20_000_000, max: 50_000_000 },
  { label: "₹5 Cr+", min: 50_000_000 },
];

export const RENT_BUDGET_QUICK_RANGES: QuickSelectRange[] = [
  { label: "Under ₹15K", max: 15_000 },
  { label: "₹15K – ₹35K", min: 15_000, max: 35_000 },
  { label: "₹35K – ₹75K", min: 35_000, max: 75_000 },
  { label: "₹75K – ₹1.5 L", min: 75_000, max: 150_000 },
  { label: "₹1.5 L+ / mo", min: 150_000 },
];

export const AREA_QUICK_RANGES_SQFT: QuickSelectRange[] = [
  { label: "Under 800 sq ft", max: 800 },
  { label: "800 – 1,500 sq ft", min: 800, max: 1500 },
  { label: "1,500 – 2,500 sq ft", min: 1500, max: 2500 },
  { label: "2,500+ sq ft", min: 2500 },
];

export const PLOT_AREA_QUICK_RANGES_SQFT: QuickSelectRange[] = [
  { label: "Under 1,000 sq ft", max: 1000 },
  { label: "1,000 – 2,500 sq ft", min: 1000, max: 2500 },
  { label: "2,500 – 5,000 sq ft", min: 2500, max: 5000 },
  { label: "5,000+ sq ft", min: 5000 },
];

export const CORE_FILTER_KEYS = new Set([
  "budget",
  "bhk",
  "area",
  "furnishing",
  "possession",
  "available_from",
  "age",
  "floor",
  "amenities",
  "posted_by",
  "listing_attributes",
  "bathrooms",
  "parking_spaces",
  "facing",
  "ownership_type",
  "deposit_max",
  "road_width_ft",
  "pg_gender",
  "pg_sharing",
  "pg_food",
  "pg_ac",
  "pg_wifi",
  "workstations_min",
  "cabins_min",
]);

export function buildSearchScopeKey(input: {
  purposeCode?: string | null;
  categorySlug?: string | null;
  propertyTypeSlug?: string | null;
}): string {
  const p = input.purposeCode?.toUpperCase() || "*";
  const c = input.categorySlug?.toLowerCase() || "*";
  const t = input.propertyTypeSlug?.toLowerCase() || "*";
  return `${p}:${c}:${t}`;
}

interface ContextFlags {
  purposeCode: ListingPurposeCodeValue;
  categoryCode: string;
  propertyTypeCode: string | null;
  supportsBhk: boolean;
  supportsFurnishing: boolean;
  supportsPossession: boolean;
  supportsAvailableFrom: boolean;
  supportsFloor: boolean;
  supportsAge: boolean;
  supportsPg: boolean;
  supportsPlot: boolean;
  supportsCommercial: boolean;
  defaultAreaMetric: AreaMetricValue;
}

const RESIDENTIAL_LIVING_CODES = new Set([
  "APARTMENT",
  "INDEPENDENT_HOUSE",
  "VILLA",
  "BUILDER_FLOOR",
  "STUDIO_APARTMENT",
  "PENTHOUSE",
  "DUPLEX",
  "FARMHOUSE",
  "SERVICED_APARTMENT",
  "INDEPENDENT_FLOOR",
  "OTHER_RESIDENTIAL",
]);

const PLOT_LAND_CODES = new Set([
  "RESIDENTIAL_PLOT",
  "COMMERCIAL_PLOT",
  "COMMERCIAL_LAND",
  "AGRICULTURAL_LAND",
  "FARM_LAND",
  "INDUSTRIAL_PLOT",
  "OTHER_LAND",
]);

const MULTI_FLOOR_BUILDING_CODES = new Set([
  "APARTMENT",
  "BUILDER_FLOOR",
  "PENTHOUSE",
  "DUPLEX",
  "STUDIO_APARTMENT",
  "SERVICED_APARTMENT",
  "INDEPENDENT_FLOOR",
  "COMMERCIAL_OFFICE",
  "COMMERCIAL_SHOP",
  "SHOWROOM",
  "RETAIL_SPACE",
  "BUSINESS_CENTRE",
  "DEDICATED_DESK",
  "HOT_DESK",
  "PRIVATE_CABIN",
  "MANAGED_OFFICE",
  "MEETING_ROOM",
  "SHARED_OFFICE",
]);

export function resolveContextFlags(
  purposeCode: ListingPurposeCodeValue,
  categoryCode: string,
  propertyTypeCode: string | null
): ContextFlags {
  const isPlotType = propertyTypeCode ? PLOT_LAND_CODES.has(propertyTypeCode) : false;
  const isPlotCategory = categoryCode === "LAND_PLOTS";
  const isPlot = isPlotType || (isPlotCategory && !propertyTypeCode);
  const isPg = categoryCode === "PG_COLIVING";
  const isCoworking = categoryCode === "COWORKING";
  const isIndustrial = categoryCode === "INDUSTRIAL" && !isPlot;
  const isCommercial =
    categoryCode === "COMMERCIAL" || isCoworking || isIndustrial;

  const supportsBhk =
    !isPlot &&
    !isPg &&
    !isCommercial &&
    (!propertyTypeCode || RESIDENTIAL_LIVING_CODES.has(propertyTypeCode));

  const supportsFurnishing = !isPlot && !isIndustrial;
  const supportsPossession = purposeCode === "BUY" && !isPg && !isCoworking;
  const supportsAvailableFrom = purposeCode === "RENT" || purposeCode === "LEASE" || isPg;
  const supportsAge = !isPlot;
  const supportsFloor =
    !isPlot &&
    (!propertyTypeCode || MULTI_FLOOR_BUILDING_CODES.has(propertyTypeCode) || !supportsBhk);

  const defaultAreaMetric: AreaMetricValue = isPlot
    ? "plot"
    : isIndustrial
      ? "built_up"
      : "carpet";

  return {
    purposeCode,
    categoryCode,
    propertyTypeCode,
    supportsBhk,
    supportsFurnishing,
    supportsPossession,
    supportsAvailableFrom,
    supportsFloor,
    supportsAge,
    supportsPg: isPg,
    supportsPlot: isPlot,
    supportsCommercial: isCommercial,
    defaultAreaMetric,
  };
}

function buildBaselineFilters(
  flags: ContextFlags,
  amenities: Array<{ code: string; name: string; category: string }>,
  mappedFieldKeys: Set<string>
): ResolvedSearchFilterItem[] {
  const items: ResolvedSearchFilterItem[] = [];
  let order = 1;

  const isRentOrLease =
    flags.purposeCode === "RENT" || flags.purposeCode === "LEASE" || flags.supportsPg;

  items.push({
    filterKey: "budget",
    fieldDefinitionId: null,
    groupKey: "BUDGET",
    displayLabel: isRentOrLease ? "Monthly Rent Budget" : "Purchase Budget (INR)",
    helpText: isRentOrLease
      ? "Filter by monthly rental tariff in INR"
      : "Enter custom budget or choose standard Lakh/Crore brackets",
    controlType: "RANGE_BUDGET",
    displayOrder: order++,
    isEnabled: true,
    isVisibleInBasic: true,
    isDefaultExpanded: true,
    unitType: "INR",
    options: [],
    quickSelectRanges: isRentOrLease
      ? RENT_BUDGET_QUICK_RANGES
      : BUY_BUDGET_QUICK_RANGES,
    defaultValue: null,
    source: "CORE",
    configVersion: 1,
  });

  if (flags.supportsBhk) {
    items.push({
      filterKey: "bhk",
      fieldDefinitionId: null,
      groupKey: "CONFIGURATION",
      displayLabel: "BHK Configuration",
      helpText: "Select one or more bedroom configurations",
      controlType: "CHIP_MULTI",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: true,
      isDefaultExpanded: true,
      unitType: null,
      options: [
        { value: "0", label: "Studio / 1 RK" },
        { value: "1", label: "1 BHK" },
        { value: "2", label: "2 BHK" },
        { value: "3", label: "3 BHK" },
        { value: "4", label: "4 BHK" },
        { value: "5", label: "5+ BHK" },
      ],
      quickSelectRanges: [],
      defaultValue: [],
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsPg) {
    items.push(
      {
        filterKey: "pg_gender",
        fieldDefinitionId: null,
        groupKey: "CONFIGURATION",
        displayLabel: "Resident Eligibility",
        helpText: "Boys, Girls, or Unisex/Co-living",
        controlType: "SELECT",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: true,
        isDefaultExpanded: true,
        unitType: null,
        options: [
          { value: "BOYS", label: "Boys PG" },
          { value: "GIRLS", label: "Girls PG" },
          { value: "COED", label: "Unisex / Co-living" },
        ],
        quickSelectRanges: [],
        defaultValue: null,
        source: "CORE",
        configVersion: 1,
      },
      {
        filterKey: "pg_sharing",
        fieldDefinitionId: null,
        groupKey: "CONFIGURATION",
        displayLabel: "Occupancy / Sharing",
        helpText: "Single room, twin sharing, or co-living suites",
        controlType: "CHIP_MULTI",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: true,
        isDefaultExpanded: true,
        unitType: null,
        options: [
          { value: "PRIVATE_ROOM", label: "Private Room" },
          { value: "TWIN_SHARING", label: "Twin Sharing" },
          { value: "TRIPLE_SHARING", label: "Triple Sharing" },
          { value: "COLIVING_SUITE", label: "Co-living Suite" },
        ],
        quickSelectRanges: [],
        defaultValue: [],
        source: "CORE",
        configVersion: 1,
      },
      {
        filterKey: "pg_food",
        fieldDefinitionId: null,
        groupKey: "AMENITIES",
        displayLabel: "Meals / Food Included",
        helpText: null,
        controlType: "BOOLEAN_TOGGLE",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: true,
        isDefaultExpanded: true,
        unitType: null,
        options: [],
        quickSelectRanges: [],
        defaultValue: null,
        source: "CORE",
        configVersion: 1,
      },
      {
        filterKey: "pg_ac",
        fieldDefinitionId: null,
        groupKey: "AMENITIES",
        displayLabel: "Air Conditioning (AC)",
        helpText: null,
        controlType: "BOOLEAN_TOGGLE",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: false,
        isDefaultExpanded: false,
        unitType: null,
        options: [],
        quickSelectRanges: [],
        defaultValue: null,
        source: "CORE",
        configVersion: 1,
      },
      {
        filterKey: "pg_wifi",
        fieldDefinitionId: null,
        groupKey: "AMENITIES",
        displayLabel: "High-Speed Wi-Fi",
        helpText: null,
        controlType: "BOOLEAN_TOGGLE",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: false,
        isDefaultExpanded: false,
        unitType: null,
        options: [],
        quickSelectRanges: [],
        defaultValue: null,
        source: "CORE",
        configVersion: 1,
      }
    );
  }

  items.push({
    filterKey: "area",
    fieldDefinitionId: null,
    groupKey: "AREA",
    displayLabel: flags.supportsPlot ? "Plot Area & Dimensions" : "Area Size",
    helpText: "Select area basis (Carpet, Built-up, Super Built-up, or Plot) and unit",
    controlType: "RANGE_AREA",
    displayOrder: order++,
    isEnabled: true,
    isVisibleInBasic: true,
    isDefaultExpanded: flags.supportsPlot,
    unitType: "SQFT",
    options: [
      { value: "carpet", label: "Carpet Area" },
      { value: "built_up", label: "Built-up Area" },
      { value: "super_built_up", label: "Super Built-up Area" },
      { value: "plot", label: "Plot Area" },
    ],
    quickSelectRanges: flags.supportsPlot
      ? PLOT_AREA_QUICK_RANGES_SQFT
      : AREA_QUICK_RANGES_SQFT,
    defaultValue: flags.defaultAreaMetric,
    source: "CORE",
    configVersion: 1,
  });

  if (flags.supportsPlot && (mappedFieldKeys.has("road_width_ft") || flags.supportsPlot)) {
    items.push({
      filterKey: "road_width_ft",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Facing Road Width (Min Ft)",
      helpText: "Filter plots by minimum adjoining access road width in feet",
      controlType: "SELECT",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: true,
      isDefaultExpanded: true,
      unitType: "FT",
      options: [
        { value: "20", label: "20+ ft Road" },
        { value: "30", label: "30+ ft Road" },
        { value: "40", label: "40+ ft Road" },
        { value: "60", label: "60+ ft Highway / Sector Road" },
      ],
      quickSelectRanges: [],
      defaultValue: null,
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsFurnishing) {
    items.push({
      filterKey: "furnishing",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Furnishing Status",
      helpText: null,
      controlType: "CHIP_MULTI",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: true,
      isDefaultExpanded: true,
      unitType: null,
      options: [
        { value: "FULLY_FURNISHED", label: "Furnished" },
        { value: "SEMI_FURNISHED", label: "Semi-Furnished" },
        { value: "UNFURNISHED", label: "Unfurnished" },
      ],
      quickSelectRanges: [],
      defaultValue: [],
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsPossession) {
    items.push({
      filterKey: "possession",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Possession Status",
      helpText: null,
      controlType: "CHIP_MULTI",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: true,
      isDefaultExpanded: false,
      unitType: null,
      options: [
        { value: "READY_TO_MOVE", label: "Ready to Move" },
        { value: "UNDER_CONSTRUCTION", label: "Under Construction" },
        { value: "NEW_LAUNCH", label: "New Launch" },
      ],
      quickSelectRanges: [],
      defaultValue: [],
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsAvailableFrom) {
    items.push({
      filterKey: "available_from",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Available By Date",
      helpText: "Show properties available on or before selected move-in date",
      controlType: "DATE",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: null,
      options: [],
      quickSelectRanges: [],
      defaultValue: null,
      source: "CORE",
      configVersion: 1,
    });
  }

  if (isRentOrLease) {
    items.push({
      filterKey: "deposit_max",
      fieldDefinitionId: null,
      groupKey: "BUDGET",
      displayLabel: "Maximum Security Deposit (INR)",
      helpText: "Cap upfront refundable security deposit",
      controlType: "SELECT",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: "INR",
      options: [
        { value: "25000", label: "Up to ₹25,000" },
        { value: "50000", label: "Up to ₹50,000" },
        { value: "100000", label: "Up to ₹1 Lakh" },
        { value: "300000", label: "Up to ₹3 Lakh" },
        { value: "500000", label: "Up to ₹5 Lakh" },
      ],
      quickSelectRanges: [],
      defaultValue: null,
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsAge) {
    items.push({
      filterKey: "age",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Property Age",
      helpText: null,
      controlType: "CHIP_MULTI",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: "YEARS",
      options: [
        { value: "NEW", label: "New / Pre-Launch" },
        { value: "0_5", label: "0 – 5 Years" },
        { value: "5_10", label: "5 – 10 Years" },
        { value: "10_PLUS", label: "10+ Years" },
      ],
      quickSelectRanges: [],
      defaultValue: [],
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsFloor) {
    items.push({
      filterKey: "floor",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Floor Preference",
      helpText: null,
      controlType: "CHIP_MULTI",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: null,
      options: [
        { value: "GROUND", label: "Ground Floor" },
        { value: "LOW", label: "Low (1 – 4)" },
        { value: "MID", label: "Mid (5 – 12)" },
        { value: "HIGH", label: "High (13+)" },
        { value: "TOP", label: "Top Floor" },
      ],
      quickSelectRanges: [],
      defaultValue: [],
      source: "CORE",
      configVersion: 1,
    });
  }

  if (flags.supportsCommercial) {
    items.push(
      {
        filterKey: "workstations_min",
        fieldDefinitionId: null,
        groupKey: "CONFIGURATION",
        displayLabel: "Minimum Workstations",
        helpText: null,
        controlType: "SELECT",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: true,
        isDefaultExpanded: false,
        unitType: "SEATS",
        options: [
          { value: "5", label: "5+ Seats" },
          { value: "10", label: "10+ Seats" },
          { value: "25", label: "25+ Seats" },
          { value: "50", label: "50+ Seats" },
          { value: "100", label: "100+ Seats" },
        ],
        quickSelectRanges: [],
        defaultValue: null,
        source: "CORE",
        configVersion: 1,
      },
      {
        filterKey: "cabins_min",
        fieldDefinitionId: null,
        groupKey: "CONFIGURATION",
        displayLabel: "Minimum Private Cabins",
        helpText: null,
        controlType: "SELECT",
        displayOrder: order++,
        isEnabled: true,
        isVisibleInBasic: false,
        isDefaultExpanded: false,
        unitType: null,
        options: [
          { value: "1", label: "1+ Cabins" },
          { value: "2", label: "2+ Cabins" },
          { value: "5", label: "5+ Cabins" },
        ],
        quickSelectRanges: [],
        defaultValue: null,
        source: "CORE",
        configVersion: 1,
      }
    );
  }

  items.push({
    filterKey: "facing",
    fieldDefinitionId: null,
    groupKey: "PROPERTY_SPECS",
    displayLabel: "Facing Direction",
    helpText: null,
    controlType: "CHIP_MULTI",
    displayOrder: order++,
    isEnabled: true,
    isVisibleInBasic: false,
    isDefaultExpanded: false,
    unitType: null,
    options: [
      { value: "NORTH", label: "North" },
      { value: "EAST", label: "East" },
      { value: "NORTH_EAST", label: "North-East" },
      { value: "SOUTH", label: "South" },
      { value: "WEST", label: "West" },
      { value: "NORTH_WEST", label: "North-West" },
      { value: "SOUTH_EAST", label: "South-East" },
      { value: "SOUTH_WEST", label: "South-West" },
    ],
    quickSelectRanges: [],
    defaultValue: [],
    source: "CORE",
    configVersion: 1,
  });

  if (flags.purposeCode === "BUY") {
    items.push({
      filterKey: "ownership_type",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Ownership Type",
      helpText: null,
      controlType: "SELECT",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: null,
      options: [
        { value: "FREEHOLD", label: "Freehold" },
        { value: "LEASEHOLD", label: "Leasehold" },
        { value: "COOPERATIVE", label: "Co-operative Society" },
        { value: "POWER_OF_ATTORNEY", label: "Power of Attorney" },
      ],
      quickSelectRanges: [],
      defaultValue: null,
      source: "CORE",
      configVersion: 1,
    });
  }

  if (!flags.supportsPlot) {
    items.push({
      filterKey: "bathrooms",
      fieldDefinitionId: null,
      groupKey: "CONFIGURATION",
      displayLabel: flags.supportsCommercial ? "Minimum Washrooms" : "Minimum Bathrooms",
      helpText: null,
      controlType: "SELECT",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: null,
      options: [
        { value: "1", label: "1+" },
        { value: "2", label: "2+" },
        { value: "3", label: "3+" },
        { value: "4", label: "4+" },
      ],
      quickSelectRanges: [],
      defaultValue: null,
      source: "CORE",
      configVersion: 1,
    });

    items.push({
      filterKey: "parking_spaces",
      fieldDefinitionId: null,
      groupKey: "PROPERTY_SPECS",
      displayLabel: "Covered / Reserved Parking",
      helpText: null,
      controlType: "SELECT",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: null,
      options: [
        { value: "1", label: "1+ Parking" },
        { value: "2", label: "2+ Parkings" },
        { value: "4", label: "4+ Parkings" },
      ],
      quickSelectRanges: [],
      defaultValue: null,
      source: "CORE",
      configVersion: 1,
    });
  }

  const relevantAmenities = flags.supportsPlot
    ? amenities.filter((a) =>
        ["CCTV_SECURITY", "POWER_BACKUP", "RAINWATER_HARVESTING"].includes(a.code)
      )
    : amenities;

  if (relevantAmenities.length > 0) {
    items.push({
      filterKey: "amenities",
      fieldDefinitionId: null,
      groupKey: "AMENITIES",
      displayLabel: "Amenities & Facilities",
      helpText: null,
      controlType: "CHECKBOX_LIST",
      displayOrder: order++,
      isEnabled: true,
      isVisibleInBasic: false,
      isDefaultExpanded: false,
      unitType: null,
      options: relevantAmenities.map((a) => ({ value: a.code, label: a.name })),
      quickSelectRanges: [],
      defaultValue: [],
      source: "AMENITY",
      configVersion: 1,
    });
  }

  items.push({
    filterKey: "posted_by",
    fieldDefinitionId: null,
    groupKey: "POSTED_BY",
    displayLabel: "Posted By",
    helpText: null,
    controlType: "CHECKBOX_LIST",
    displayOrder: order++,
    isEnabled: true,
    isVisibleInBasic: true,
    isDefaultExpanded: false,
    unitType: null,
    options: [
      { value: "OWNER", label: "Direct Owner" },
      { value: "BROKER", label: "Channel Partner / Broker" },
      { value: "BUILDER", label: "Builder / Developer" },
    ],
    quickSelectRanges: [],
    defaultValue: [],
    source: "CORE",
    configVersion: 1,
  });

  items.push({
    filterKey: "listing_attributes",
    fieldDefinitionId: null,
    groupKey: "LISTING_ATTRIBUTES",
    displayLabel: "Listing Quality & Media",
    helpText: "Filter only genuine verified flags and uploaded media availability",
    controlType: "CHECKBOX_LIST",
    displayOrder: order++,
    isEnabled: true,
    isVisibleInBasic: false,
    isDefaultExpanded: false,
    unitType: null,
    options: [
      { value: "verifiedOnly", label: "Verified Only" },
      { value: "featuredOnly", label: "Featured Listings" },
      { value: "hasPhotos", label: "With Photos" },
      { value: "hasVideos", label: "With Videos" },
    ],
    quickSelectRanges: [],
    defaultValue: [],
    source: "CORE",
    configVersion: 1,
  });

  return items;
}

const DEFAULT_FALLBACK_AMENITIES = [
  { code: "POWER_BACKUP", name: "24x7 Power Backup", category: "UTILITIES" },
  { code: "COVERED_PARKING", name: "Covered Car Parking", category: "PARKING" },
  { code: "CCTV_SECURITY", name: "24x7 CCTV & Gated Security", category: "SECURITY" },
  { code: "CLUBHOUSE", name: "Clubhouse & Community Hall", category: "LIFESTYLE" },
  { code: "SWIMMING_POOL", name: "Temperature Controlled Pool", category: "LIFESTYLE" },
  { code: "GYMNASIUM", name: "Equipped Fitness Centre", category: "FITNESS" },
  { code: "HIGH_SPEED_ELEVATORS", name: "High-Speed Lifts", category: "UTILITIES" },
];

const CORE_EQUIVALENT_FIELD_KEYS = new Set([
  "bhk_configuration",
  "carpet_area",
  "built_up_area",
  "super_built_up_area",
  "plot_area",
  "furnishing_status",
  "possession_status",
  "property_age",
  "floor_number",
  "bathrooms",
  "facing_direction",
  "ownership_type",
  "parking_slots",
  "road_width_ft",
  "security_deposit",
  "gender_eligibility",
  "sharing_type",
  "food_included",
  "ac_available",
  "wifi_available",
  "workstations",
  "cabins",
  "monthly_rent",
  "expected_price",
]);

export async function getSearchFilters(options: {
  categorySlug?: string | null;
  propertyTypeSlug?: string | null;
  purposeCode?: string | null;
  includeDraftForAdmin?: boolean;
} = {}): Promise<ResolvedSearchFilterSchema> {
  const normalizedPurpose: ListingPurposeCodeValue =
    options.purposeCode?.toUpperCase() === "RENT"
      ? "RENT"
      : options.purposeCode?.toUpperCase() === "LEASE"
        ? "LEASE"
        : "BUY";
  const normalizedCatSlug = options.categorySlug?.trim().toLowerCase() || "residential";
  const normalizedTypeSlug = options.propertyTypeSlug?.trim().toLowerCase() || null;

  if (!isDatabaseConfigured()) {
    return buildOfflineSearchFilters(normalizedCatSlug, normalizedTypeSlug, normalizedPurpose);
  }

  try {
    const [categoryRow, typeRow, amenitiesRows] = await Promise.all([
      prisma.propertyCategoryDefinition.findFirst({
        where: {
          OR: [{ slug: normalizedCatSlug }, { code: normalizedCatSlug.toUpperCase() }],
          status: "ACTIVE",
        },
        include: {
          allowedPurposes: {
            where: { enabled: true },
            include: { purpose: true },
            orderBy: { displayOrder: "asc" },
          },
        },
      }),
      normalizedTypeSlug
        ? prisma.propertyTypeDefinition.findFirst({
            where: {
              OR: [{ slug: normalizedTypeSlug }, { code: normalizedTypeSlug.toUpperCase() }],
              status: "ACTIVE",
            },
            include: {
              category: true,
              fields: {
                where: { isVisible: true, isFilterable: true },
                include: {
                  fieldDefinition: {
                    include: { options: { where: { enabled: true }, orderBy: { displayOrder: "asc" } } },
                  },
                },
                orderBy: { displayOrder: "asc" },
              },
            },
          })
        : Promise.resolve(null),
      prisma.propertyAmenity.findMany({
        select: { code: true, name: true, category: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const effectiveCat = categoryRow ?? typeRow?.category ?? null;
    const categoryCode = effectiveCat?.code ?? "RESIDENTIAL";
    const categorySlug = effectiveCat?.slug ?? normalizedCatSlug;
    const categoryName = effectiveCat?.name ?? "Residential";
    const propertyTypeCode = typeRow?.code ?? null;
    const propertyTypeSlug = typeRow?.slug ?? null;
    const propertyTypeName = typeRow?.name ?? null;

    const flags = resolveContextFlags(normalizedPurpose, categoryCode, propertyTypeCode);

    const mappedFieldKeys = new Set<string>();
    if (typeRow?.fields) {
      for (const mapping of typeRow.fields) {
        mappedFieldKeys.add(mapping.fieldDefinition.key);
      }
    }

    const baseFilters = buildBaselineFilters(flags, amenitiesRows, mappedFieldKeys);

    // Load dynamic enum/boolean field definitions from Prompt 5 not already represented as core filters
    if (typeRow?.fields) {
      let dynOrder = 100;
      for (const mapping of typeRow.fields) {
        const def = mapping.fieldDefinition;
        if (def.status !== "ACTIVE" || !def.isFilterable) continue;
        if (CORE_EQUIVALENT_FIELD_KEYS.has(def.key)) continue;
        if (
          mapping.applicablePurposeCodes.length > 0 &&
          !mapping.applicablePurposeCodes.includes(normalizedPurpose)
        ) {
          continue;
        }
        if (def.dataType !== "ENUM" && def.dataType !== "ENUM_ARRAY" && def.dataType !== "BOOLEAN") {
          continue;
        }

        const allowSet =
          mapping.allowedOptionValues.length > 0 ? new Set(mapping.allowedOptionValues) : null;
        const opts = def.options
          .filter((o) => !allowSet || allowSet.has(o.value))
          .map((o) => ({ value: o.value, label: o.label }));

        baseFilters.push({
          filterKey: def.key,
          fieldDefinitionId: def.id,
          groupKey: "PROPERTY_SPECS",
          displayLabel: mapping.labelOverride ?? def.label,
          helpText: def.helpText,
          controlType:
            def.dataType === "BOOLEAN"
              ? "BOOLEAN_TOGGLE"
              : def.dataType === "ENUM_ARRAY"
                ? "CHECKBOX_LIST"
                : "SELECT",
          displayOrder: dynOrder++,
          isEnabled: true,
          isVisibleInBasic: false,
          isDefaultExpanded: false,
          unitType: def.unitType,
          options: opts,
          quickSelectRanges: [],
          defaultValue: null,
          source: "DYNAMIC_FIELD",
          configVersion: 1,
        });
      }
    }

    // Apply persisted admin SearchFilterConfiguration hierarchy (specific scope -> category scope -> purpose fallback)
    const candidateScopes = [
      buildSearchScopeKey({ purposeCode: normalizedPurpose, categorySlug, propertyTypeSlug }),
      ...(propertyTypeSlug
        ? [buildSearchScopeKey({ purposeCode: null, categorySlug, propertyTypeSlug })]
        : []),
      buildSearchScopeKey({ purposeCode: normalizedPurpose, categorySlug, propertyTypeSlug: null }),
      buildSearchScopeKey({ purposeCode: null, categorySlug, propertyTypeSlug: null }),
    ];

    const dbConfigs = await prisma.searchFilterConfiguration.findMany({
      where: {
        scopeKey: { in: candidateScopes },
        ...(options.includeDraftForAdmin ? {} : { isPublished: true }),
      },
      orderBy: [{ displayOrder: "asc" }],
    });

    const scopePriority = new Map(candidateScopes.map((s, idx) => [s, idx]));
    const configByFilterKey = new Map<string, (typeof dbConfigs)[number]>();

    const sortedConfigs = [...dbConfigs].sort(
      (a, b) => (scopePriority.get(a.scopeKey) ?? 99) - (scopePriority.get(b.scopeKey) ?? 99)
    );
    for (const cfg of sortedConfigs) {
      if (!configByFilterKey.has(cfg.filterKey)) {
        configByFilterKey.set(cfg.filterKey, cfg);
      }
    }

    let maxVersion = 1;
    const merged = baseFilters
      .map((item) => {
        const override = configByFilterKey.get(item.filterKey);
        if (!override) return item;
        maxVersion = Math.max(maxVersion, override.configVersion);

        const draftPayload =
          options.includeDraftForAdmin &&
          override.hasUnpublishedDraft &&
          override.draftConfigJson &&
          typeof override.draftConfigJson === "object"
            ? (override.draftConfigJson as Record<string, unknown>)
            : null;

        const isEnabled =
          draftPayload && typeof draftPayload.isEnabled === "boolean"
            ? draftPayload.isEnabled
            : override.isEnabled;
        const displayLabel =
          draftPayload && typeof draftPayload.displayLabel === "string"
            ? draftPayload.displayLabel
            : override.displayLabel;
        const controlType =
          draftPayload && typeof draftPayload.controlType === "string"
            ? (draftPayload.controlType as FilterPresentationControlValue)
            : ((override.controlType as FilterPresentationControlValue) || item.controlType);
        const displayOrder =
          draftPayload && typeof draftPayload.displayOrder === "number"
            ? draftPayload.displayOrder
            : override.displayOrder;
        const isVisibleInBasic =
          draftPayload && typeof draftPayload.isVisibleInBasic === "boolean"
            ? draftPayload.isVisibleInBasic
            : override.isVisibleInBasic;
        const isDefaultExpanded =
          draftPayload && typeof draftPayload.isDefaultExpanded === "boolean"
            ? draftPayload.isDefaultExpanded
            : override.isDefaultExpanded;
        const helpText =
          draftPayload && "helpText" in draftPayload
            ? ((draftPayload.helpText as string | null) ?? null)
            : override.helpText;
        const rawRanges =
          draftPayload && Array.isArray(draftPayload.quickSelectRangesJson)
            ? draftPayload.quickSelectRangesJson
            : Array.isArray(override.quickSelectRangesJson)
              ? override.quickSelectRangesJson
              : null;
        const allowedOptionList =
          draftPayload && Array.isArray(draftPayload.allowedOptionValues)
            ? (draftPayload.allowedOptionValues as string[])
            : override.allowedOptionValues;

        const filteredOptions =
          allowedOptionList.length > 0 && item.options.length > 0
            ? item.options.filter((opt) => allowedOptionList.includes(opt.value))
            : item.options;

        return {
          ...item,
          displayLabel,
          helpText,
          controlType,
          displayOrder,
          isEnabled,
          isVisibleInBasic,
          isDefaultExpanded,
          options: filteredOptions,
          quickSelectRanges: (rawRanges as QuickSelectRange[] | null) ?? item.quickSelectRanges,
          defaultValue:
            draftPayload && "defaultValueJson" in draftPayload
              ? draftPayload.defaultValueJson
              : override.defaultValueJson ?? item.defaultValue,
          hasUnpublishedDraft: override.hasUnpublishedDraft,
          configVersion: override.configVersion,
        };
      })
      .filter((item) => (options.includeDraftForAdmin ? true : item.isEnabled))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    return {
      scopeKey: candidateScopes[0]!,
      purposeCode: normalizedPurpose,
      categorySlug,
      categoryName,
      propertyTypeSlug,
      propertyTypeName,
      supportsBhk: flags.supportsBhk,
      supportsFurnishing: flags.supportsFurnishing,
      supportsPossession: flags.supportsPossession,
      supportsAvailableFrom: flags.supportsAvailableFrom,
      supportsFloor: flags.supportsFloor,
      supportsAge: flags.supportsAge,
      supportsPg: flags.supportsPg,
      supportsPlot: flags.supportsPlot,
      supportsCommercial: flags.supportsCommercial,
      defaultAreaMetric: flags.defaultAreaMetric,
      filters: merged,
      configVersion: maxVersion,
      dbStatus: "connected",
    };
  } catch {
    return buildOfflineSearchFilters(normalizedCatSlug, normalizedTypeSlug, normalizedPurpose, "unreachable");
  }
}

export function buildOfflineSearchFilters(
  categorySlug = "residential",
  propertyTypeSlug: string | null = null,
  purposeCode: ListingPurposeCodeValue = "BUY",
  dbStatus: "unconfigured" | "unreachable" = "unconfigured"
): ResolvedSearchFilterSchema {
  const cat =
    SEED_PROPERTY_CATEGORIES.find((c) => c.slug === categorySlug || c.code.toLowerCase() === categorySlug) ??
    SEED_PROPERTY_CATEGORIES[0]!;
  const pt = propertyTypeSlug
    ? SEED_PROPERTY_TYPES.find((t) => t.slug === propertyTypeSlug || t.code.toLowerCase() === propertyTypeSlug) ??
      null
    : null;

  const validPurpose =
    pt?.allowedPurposes.includes(purposeCode) || cat.allowedPurposes.includes(purposeCode)
      ? purposeCode
      : (pt?.allowedPurposes[0] ?? cat.allowedPurposes[0] ?? SEED_LISTING_PURPOSES[0]!.code);

  const flags = resolveContextFlags(validPurpose, cat.code, pt?.code ?? null);
  const mappedKeys = new Set<string>();
  if (pt) {
    for (const item of FIELD_TEMPLATE_MAP[pt.fieldTemplate]) {
      mappedKeys.add(item.key);
    }
  }
  const baseFilters = buildBaselineFilters(flags, DEFAULT_FALLBACK_AMENITIES, mappedKeys);

  // Add reference dynamic fields from seed templates for offline preview
  if (pt) {
    const defMap = new Map(SEED_FIELD_DEFINITIONS.map((d) => [d.key, d]));
    let dynOrder = 100;
    for (const item of FIELD_TEMPLATE_MAP[pt.fieldTemplate]) {
      const def = defMap.get(item.key);
      if (!def || !def.isFilterable) continue;
      if (CORE_EQUIVALENT_FIELD_KEYS.has(def.key)) {
        continue;
      }
      if (def.dataType === "ENUM" || def.dataType === "BOOLEAN") {
        baseFilters.push({
          filterKey: def.key,
          fieldDefinitionId: null,
          groupKey: "PROPERTY_SPECS",
          displayLabel: def.label,
          helpText: def.description,
          controlType: def.dataType === "BOOLEAN" ? "BOOLEAN_TOGGLE" : "SELECT",
          displayOrder: dynOrder++,
          isEnabled: true,
          isVisibleInBasic: false,
          isDefaultExpanded: false,
          unitType: def.unitType ?? null,
          options: def.options?.map((o) => ({ value: o.value, label: o.label })) ?? [],
          quickSelectRanges: [],
          defaultValue: null,
          source: "DYNAMIC_FIELD",
          configVersion: 1,
        });
      }
    }
  }

  return {
    scopeKey: buildSearchScopeKey({
      purposeCode: validPurpose,
      categorySlug: cat.slug,
      propertyTypeSlug: pt?.slug ?? null,
    }),
    purposeCode: validPurpose,
    categorySlug: cat.slug,
    categoryName: cat.name,
    propertyTypeSlug: pt?.slug ?? null,
    propertyTypeName: pt?.name ?? null,
    supportsBhk: flags.supportsBhk,
    supportsFurnishing: flags.supportsFurnishing,
    supportsPossession: flags.supportsPossession,
    supportsAvailableFrom: flags.supportsAvailableFrom,
    supportsFloor: flags.supportsFloor,
    supportsAge: flags.supportsAge,
    supportsPg: flags.supportsPg,
    supportsPlot: flags.supportsPlot,
    supportsCommercial: flags.supportsCommercial,
    defaultAreaMetric: flags.defaultAreaMetric,
    filters: baseFilters,
    configVersion: 1,
    dbStatus,
  };
}
