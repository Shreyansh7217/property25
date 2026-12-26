import {
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import type { PropertySummary } from "@/types";
import { propertyTypeLabelOf } from "@/lib/property/card-specs";
import { resolveRateForArea } from "@/lib/property/rate-basis";

export type MarketDataConfidenceStatus =
  | "SUFFICIENT_SAMPLE"
  | "LIMITED_SAMPLE"
  | "INSUFFICIENT_DATA";

export type LocalityCategoryKey =
  | "RESIDENTIAL_HOMES"
  | "PLOTS_LAND"
  | "COMMERCIAL"
  | "PG_COLIVING";

export interface AreaBasisRateMetric {
  basis: "CARPET" | "PLOT" | "BUILT_UP" | "SUPER_BUILT_UP";
  basisLabel: string;
  medianPricePerSqft: number;
  minPricePerSqft: number;
  maxPricePerSqft: number;
  sampleCount: number;
}

export interface SaleCategoryInsightDto {
  categoryKey: LocalityCategoryKey;
  categoryLabel: string;
  sampleCount: number;
  status: MarketDataConfidenceStatus;
  medianAskingPrice: number;
  minAskingPrice: number;
  maxAskingPrice: number;
  areaBasisRates: AreaBasisRateMetric[];
  configurations: string[];
  lastUpdatedAt: string | null;
  sourceLabel: string;
  methodologyNote: string;
}

export interface RentalCategoryInsightDto {
  categoryKey: LocalityCategoryKey;
  categoryLabel: string;
  sampleCount: number;
  status: MarketDataConfidenceStatus;
  medianMonthlyRent: number;
  minMonthlyRent: number;
  maxMonthlyRent: number;
  depositRange: { min: number; max: number; sampleCount: number } | null;
  furnishingBreakdown: Array<{ label: string; count: number }>;
  configurations: string[];
  lastUpdatedAt: string | null;
  sourceLabel: string;
  methodologyNote: string;
}

export interface PriceTrendPointDto {
  periodLabel: string;
  periodIso: string;
  medianPricePerSqft: number;
  sampleCount: number;
  areaBasisLabel: string;
}

export interface DefensibleGrossYieldDto {
  grossAnnualYieldPercent: number;
  saleSampleCount: number;
  rentSampleCount: number;
  areaBasisLabel: string;
  disclosure: string;
}

export interface LocalityInventorySnapshotDto {
  totalActive: number;
  forSaleCount: number;
  forRentCount: number;
  apartmentsCount: number;
  villasAndHousesCount: number;
  plotsAndLandCount: number;
  commercialCount: number;
  pgColivingCount: number;
  propertyTypeBreakdown: Array<{
    propertyType: string;
    label: string;
    count: number;
    intent: "buy" | "rent" | "commercial" | "plots" | "pg";
    href: string;
  }>;
}

export interface LocalityPoiItemDto {
  id: string;
  name: string;
  category: "TRANSIT" | "SCHOOL" | "HOSPITAL" | "SHOPPING_PARK";
  subCategory: string;
  addressLabel: string;
  distanceKm: number | null;
  distanceBasis: "STRAIGHT_LINE" | "ROAD" | "WALKING" | null;
  travelMinutes: number | null;
  travelMode: "WALKING" | "DRIVING" | "TRANSIT" | null;
  operationalStatus: "OPERATIONAL" | "UNDER_CONSTRUCTION" | "ANNOUNCED" | null;
  latitude: number | null;
  longitude: number | null;
  sourceAttribution: string;
}

export interface LocalityMarketIntelligenceDto {
  inventory: LocalityInventorySnapshotDto;
  saleInsights: SaleCategoryInsightDto[];
  rentalInsights: RentalCategoryInsightDto[];
  historicalTrend: {
    available: boolean;
    points: PriceTrendPointDto[];
    unavailableReason: string;
  };
  rentalYield: DefensibleGrossYieldDto | null;
  dataTransparency: {
    dataType: "ACTIVE_PUBLISHED_ASKING_LISTINGS";
    sourceName: string;
    observationScope: string;
    totalListingsAnalysed: number;
    lastUpdatedAt: string | null;
    methodologySummary: string;
  };
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
  }
  return sorted[mid]!;
}

function classifyCategory(prop: PropertySummary): {
  key: LocalityCategoryKey;
  label: string;
} {
  if (prop.propertyType === "RESIDENTIAL_PLOT" || prop.category === "PLOT_LAND") {
    return { key: "PLOTS_LAND", label: "Residential Plots & Land" };
  }
  if (prop.propertyType === "PG_ACCOMMODATION" || prop.category === "PG_COLIVING") {
    return { key: "PG_COLIVING", label: "PG & Co-living" };
  }
  if (
    prop.category === "COMMERCIAL" ||
    prop.propertyType?.startsWith("COMMERCIAL_") ||
    prop.propertyType === "RETAIL_SHOP" ||
    prop.propertyType === "WAREHOUSE" ||
    prop.propertyType === "CO_WORKING"
  ) {
    return { key: "COMMERCIAL", label: "Commercial Spaces" };
  }
  return { key: "RESIDENTIAL_HOMES", label: "Residential Homes & Villas" };
}

function isRentalListing(prop: PropertySummary): boolean {
  const code = prop.listingPurposeCode?.toUpperCase();
  if (code === "RENT" || code === "LEASE") return true;
  if (code === "BUY") return false;
  return (
    prop.transactionType === "RENT" ||
    prop.transactionType === "PG" ||
    prop.transactionType === "COMMERCIAL"
  );
}

function extractAreaBasis(prop: PropertySummary): {
  basis: AreaBasisRateMetric["basis"];
  basisLabel: string;
  sqft: number;
} | null {
  if (prop.propertyType === "RESIDENTIAL_PLOT" && prop.plotAreaSqft && prop.plotAreaSqft > 0) {
    return { basis: "PLOT", basisLabel: "Plot Area", sqft: prop.plotAreaSqft };
  }
  if (prop.carpetAreaSqft && prop.carpetAreaSqft > 0) {
    return { basis: "CARPET", basisLabel: "Carpet Area", sqft: prop.carpetAreaSqft };
  }
  if (prop.builtUpAreaSqft && prop.builtUpAreaSqft > 0) {
    return { basis: "BUILT_UP", basisLabel: "Built-up Area", sqft: prop.builtUpAreaSqft };
  }
  if (prop.superBuiltUpAreaSqft && prop.superBuiltUpAreaSqft > 0) {
    return {
      basis: "SUPER_BUILT_UP",
      basisLabel: "Super Built-up Area",
      sqft: prop.superBuiltUpAreaSqft,
    };
  }
  if (prop.plotAreaSqft && prop.plotAreaSqft > 0) {
    return { basis: "PLOT", basisLabel: "Plot Area", sqft: prop.plotAreaSqft };
  }
  return null;
}

function formatFurnishing(val: string | null | undefined): string {
  if (!val) return "Not Specified";
  return val
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * Strictly factual Locality Market Intelligence aggregator (UI-14 Phases 09, 13–19)
 * - Only aggregates active published listings within the canonical locality.
 * - Strictly separates Sale vs Rent and Residential vs Commercial vs Plots vs PG.
 * - Never mixes Carpet, Built-up, Super Built-up, and Plot sq.ft. rates.
 * - Never fabricates historical trend curves or unsupported rental yield.
 */
export function buildLocalityMarketIntelligence(
  activeProperties: readonly PropertySummary[],
  context: {
    cityName: string;
    localityName: string;
    historicalPoints?: readonly PriceTrendPointDto[];
  }
): LocalityMarketIntelligenceDto {
  // Strictly exclude any non-ACTIVE records defensively
  const eligible = activeProperties.filter((p) => p.status === "ACTIVE");

  let forSaleCount = 0;
  let forRentCount = 0;
  let apartmentsCount = 0;
  let villasAndHousesCount = 0;
  let plotsAndLandCount = 0;
  let commercialCount = 0;
  let pgColivingCount = 0;

  // The older type code can be missing; such listings are described by their category instead.
  const typeCounts = new Map<string | null, { label: string; count: number }>();
  const saleBuckets = new Map<LocalityCategoryKey, { label: string; items: PropertySummary[] }>();
  const rentBuckets = new Map<LocalityCategoryKey, { label: string; items: PropertySummary[] }>();

  let latestIso: string | null = null;

  for (const prop of eligible) {
    const isRent = isRentalListing(prop);
    if (isRent) forRentCount += 1;
    else forSaleCount += 1;

    if (
      prop.propertyType === "APARTMENT" ||
      prop.propertyType === "PENTHOUSE" ||
      prop.propertyType === "BUILDER_FLOOR" ||
      prop.propertyType === "STUDIO"
    ) {
      apartmentsCount += 1;
    } else if (
      prop.propertyType === "VILLA" ||
      prop.propertyType === "INDEPENDENT_HOUSE" ||
      prop.propertyType === "FARMHOUSE"
    ) {
      villasAndHousesCount += 1;
    } else if (prop.propertyType === "RESIDENTIAL_PLOT") {
      plotsAndLandCount += 1;
    } else if (prop.propertyType === "PG_ACCOMMODATION") {
      pgColivingCount += 1;
    } else if (classifyCategory(prop).key === "COMMERCIAL") {
      commercialCount += 1;
    }

    const type = typeCounts.get(prop.propertyType) ?? { label: propertyTypeLabelOf(prop), count: 0 };
    type.count += 1;
    typeCounts.set(prop.propertyType, type);

    const ts = prop.publishedAt ?? prop.createdAt ?? null;
    if (ts && (!latestIso || ts > latestIso)) {
      latestIso = ts;
    }

    if (Number.isFinite(prop.price) && prop.price > 0) {
      const cat = classifyCategory(prop);
      const targetMap = isRent ? rentBuckets : saleBuckets;
      const bucket = targetMap.get(cat.key) ?? { label: cat.label, items: [] };
      bucket.items.push(prop);
      targetMap.set(cat.key, bucket);
    }
  }

  const propertyTypeBreakdown = Array.from(typeCounts.entries())
    .flatMap(([pt, { label, count }]) => (pt ? [{ pt, label, count }] : []))
    .sort((a, b) => b.count - a.count)
    .map(({ pt, label, count }) => {
      const intent: LocalityInventorySnapshotDto["propertyTypeBreakdown"][number]["intent"] =
        pt === "RESIDENTIAL_PLOT"
          ? "plots"
          : pt === "PG_ACCOMMODATION"
            ? "pg"
            : pt.startsWith("COMMERCIAL") ||
                pt === "RETAIL_SHOP" ||
                pt === "WAREHOUSE" ||
                pt === "CO_WORKING"
              ? "commercial"
              : "buy";
      return {
        propertyType: pt,
        label,
        count,
        intent,
        href: `/search?intent=${intent}&city=${encodeURIComponent(
          context.cityName
        )}&locality=${encodeURIComponent(context.localityName)}&propertyType=${encodeURIComponent(
          pt
        )}`,
      };
    });

  // Sale insights by category
  const saleInsights: SaleCategoryInsightDto[] = [];
  for (const [key, bucket] of saleBuckets.entries()) {
    const prices = bucket.items.map((i) => i.price);
    const rateGroups = new Map<
      AreaBasisRateMetric["basis"],
      { basisLabel: string; rates: number[] }
    >();
    const configs = new Set<string>();
    let bucketLatest: string | null = null;

    for (const item of bucket.items) {
      const area = extractAreaBasis(item);
      if (area) {
        const rate = resolveRateForArea(item.price, area.sqft, item.pricePerSqft);
        if (rate > 0) {
          const g = rateGroups.get(area.basis) ?? {
            basisLabel: area.basisLabel,
            rates: [],
          };
          g.rates.push(rate);
          rateGroups.set(area.basis, g);
        }
      }
      if (item.bedrooms && item.bedrooms > 0) {
        configs.add(`${item.bedrooms} BHK`);
      } else {
        configs.add(propertyTypeLabelOf(item));
      }
      const ts = item.publishedAt ?? item.createdAt ?? null;
      if (ts && (!bucketLatest || ts > bucketLatest)) bucketLatest = ts;
    }

    const areaBasisRates: AreaBasisRateMetric[] = Array.from(rateGroups.entries()).map(
      ([basis, g]) => ({
        basis,
        basisLabel: g.basisLabel,
        medianPricePerSqft: median(g.rates),
        minPricePerSqft: Math.min(...g.rates),
        maxPricePerSqft: Math.max(...g.rates),
        sampleCount: g.rates.length,
      })
    );

    const status: MarketDataConfidenceStatus =
      bucket.items.length >= 3 ? "SUFFICIENT_SAMPLE" : "LIMITED_SAMPLE";

    saleInsights.push({
      categoryKey: key,
      categoryLabel: bucket.label,
      sampleCount: bucket.items.length,
      status,
      medianAskingPrice: median(prices),
      minAskingPrice: Math.min(...prices),
      maxAskingPrice: Math.max(...prices),
      areaBasisRates,
      configurations: Array.from(configs).sort(),
      lastUpdatedAt: bucketLatest,
      sourceLabel: "Active Published Asking Listings (property25)",
      methodologyNote:
        bucket.items.length < 3
          ? `Derived from ${bucket.items.length} active asking ${bucket.items.length === 1 ? "listing" : "listings"} in ${context.localityName}. Small sample size — reflects advertised asking prices, not completed registry transaction values.`
          : `Median and range calculated across ${bucket.items.length} active published asking listings in ${context.localityName}. Asking prices differ from completed sale registrations.`,
    });
  }

  // Rental insights by category
  const rentalInsights: RentalCategoryInsightDto[] = [];
  for (const [key, bucket] of rentBuckets.entries()) {
    const rents = bucket.items.map((i) => i.price);
    const deposits = bucket.items
      .map((i) => i.securityDeposit)
      .filter((d): d is number => typeof d === "number" && d > 0);
    const furnishingMap = new Map<string, number>();
    const configs = new Set<string>();
    let bucketLatest: string | null = null;

    for (const item of bucket.items) {
      const fLabel = formatFurnishing(item.furnishingStatus);
      furnishingMap.set(fLabel, (furnishingMap.get(fLabel) ?? 0) + 1);
      if (item.bedrooms && item.bedrooms > 0) {
        configs.add(`${item.bedrooms} BHK`);
      } else {
        configs.add(propertyTypeLabelOf(item));
      }
      const ts = item.publishedAt ?? item.createdAt ?? null;
      if (ts && (!bucketLatest || ts > bucketLatest)) bucketLatest = ts;
    }

    const status: MarketDataConfidenceStatus =
      bucket.items.length >= 3 ? "SUFFICIENT_SAMPLE" : "LIMITED_SAMPLE";

    rentalInsights.push({
      categoryKey: key,
      categoryLabel: bucket.label,
      sampleCount: bucket.items.length,
      status,
      medianMonthlyRent: median(rents),
      minMonthlyRent: Math.min(...rents),
      maxMonthlyRent: Math.max(...rents),
      depositRange:
        deposits.length > 0
          ? {
              min: Math.min(...deposits),
              max: Math.max(...deposits),
              sampleCount: deposits.length,
            }
          : null,
      furnishingBreakdown: Array.from(furnishingMap.entries()).map(
        ([label, count]) => ({ label, count })
      ),
      configurations: Array.from(configs).sort(),
      lastUpdatedAt: bucketLatest,
      sourceLabel: "Active Published Rental Listings (property25)",
      methodologyNote:
        bucket.items.length < 3
          ? `Reflects ${bucket.items.length} active advertised monthly ${bucket.items.length === 1 ? "rental" : "rentals"} in ${context.localityName}. Security deposits are shown separately from monthly rent.`
          : `Median and range across ${bucket.items.length} active advertised monthly rentals in ${context.localityName}. Reflects asking rent rather than executed lease agreements.`,
    });
  }

  // Defensible Gross Illustrative Rental Yield ONLY when >= 3 residential sale AND >= 3 residential rent with matching Carpet Area basis!
  let rentalYield: DefensibleGrossYieldDto | null = null;
  const resSale = saleBuckets.get("RESIDENTIAL_HOMES")?.items ?? [];
  const resRent = rentBuckets.get("RESIDENTIAL_HOMES")?.items ?? [];
  const saleCarpetRates = resSale
    .filter((p) => p.carpetAreaSqft && p.carpetAreaSqft > 0)
    .map((p) => p.price / p.carpetAreaSqft!);
  const rentCarpetRates = resRent
    .filter((p) => p.carpetAreaSqft && p.carpetAreaSqft > 0)
    .map((p) => p.price / p.carpetAreaSqft!);

  if (saleCarpetRates.length >= 3 && rentCarpetRates.length >= 3) {
    const medianSalePerSqft = median(saleCarpetRates);
    const medianRentPerSqft = median(rentCarpetRates);
    if (medianSalePerSqft > 0 && medianRentPerSqft > 0) {
      const grossYield = Number(
        (((medianRentPerSqft * 12) / medianSalePerSqft) * 100).toFixed(2)
      );
      if (grossYield > 0 && grossYield < 20) {
        rentalYield = {
          grossAnnualYieldPercent: grossYield,
          saleSampleCount: saleCarpetRates.length,
          rentSampleCount: rentCarpetRates.length,
          areaBasisLabel: "Carpet Area",
          disclosure:
            "Gross illustrative ratio derived strictly from active asking prices and asking monthly rents per Carpet sq.ft. Excludes maintenance, vacancy, property taxes, and brokerage — not guaranteed return.",
        };
      }
    }
  }

  const validTrendPoints = (context.historicalPoints ?? []).filter(
    (pt) => pt.medianPricePerSqft > 0 && pt.sampleCount > 0
  );

  return {
    inventory: {
      totalActive: eligible.length,
      forSaleCount,
      forRentCount,
      apartmentsCount,
      villasAndHousesCount,
      plotsAndLandCount,
      commercialCount,
      pgColivingCount,
      propertyTypeBreakdown,
    },
    saleInsights,
    rentalInsights,
    historicalTrend: {
      available: validTrendPoints.length >= 2,
      points: validTrendPoints,
      unavailableReason:
        "Reliable historical price data is not available for this locality yet.",
    },
    rentalYield,
    dataTransparency: {
      dataType: "ACTIVE_PUBLISHED_ASKING_LISTINGS",
      sourceName: "property25 Published Inventory",
      observationScope: "Current live published active listings only (draft, archived, and demo listings excluded)",
      totalListingsAnalysed: eligible.length,
      lastUpdatedAt: latestIso,
      methodologySummary:
        "All metrics reflect real advertised asking prices and rents from currently active published listings in this canonical locality, separated by property category and measurement basis.",
    },
  };
}

export interface LocalityComparisonTarget {
  canonicalKey: string;
  citySlug: string;
  cityName: string;
  stateName: string;
  localitySlug: string;
  localityName: string;
  district: string | null;
  pincode: string | null;
  href: string;
  projectsCount: number;
  market: LocalityMarketIntelligenceDto;
}

export interface LocalityComparisonRow {
  id: string;
  section: "GEOGRAPHY" | "INVENTORY" | "SALE_INSIGHTS" | "RENTAL_INSIGHTS" | "PROJECTS_FACILITIES";
  label: string;
  valueA: string;
  subA?: string | null;
  valueB: string;
  subB?: string | null;
}

function summarizeSaleMetric(
  target: LocalityComparisonTarget,
  categoryKey: LocalityCategoryKey
): { value: string; sub: string | null } {
  const hit = target.market.saleInsights.find((s) => s.categoryKey === categoryKey);
  if (!hit) return { value: "Data unavailable", sub: null };
  const range =
    hit.minAskingPrice === hit.maxAskingPrice
      ? formatIndianPrice(hit.medianAskingPrice).compactFormatted
      : `${formatIndianPrice(hit.minAskingPrice).compactFormatted} – ${formatIndianPrice(hit.maxAskingPrice).compactFormatted}`;
  const firstRate = hit.areaBasisRates[0];
  const rateText = firstRate
    ? `${formatPricePerSqft(firstRate.medianPricePerSqft)} (${firstRate.basisLabel})`
    : null;
  return {
    value: range,
    sub: [
      `${hit.sampleCount} active ${hit.sampleCount === 1 ? "listing" : "listings"}`,
      rateText,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

function summarizeRentMetric(
  target: LocalityComparisonTarget,
  categoryKey: LocalityCategoryKey
): { value: string; sub: string | null } {
  const hit = target.market.rentalInsights.find((r) => r.categoryKey === categoryKey);
  if (!hit) return { value: "Data unavailable", sub: null };
  const range =
    hit.minMonthlyRent === hit.maxMonthlyRent
      ? `${formatIndianPrice(hit.medianMonthlyRent).compactFormatted}/month`
      : `${formatIndianPrice(hit.minMonthlyRent).compactFormatted} – ${formatIndianPrice(hit.maxMonthlyRent).compactFormatted}/month`;
  return {
    value: range,
    sub: `${hit.sampleCount} active rental ${hit.sampleCount === 1 ? "listing" : "listings"}`,
  };
}

/**
 * Builds factual side-by-side comparison rows between two genuine localities (UI-14 Phases 30–31).
 * Never declares a winner, never invents scores, and marks missing values honestly as "Data unavailable".
 */
export function buildLocalityComparisonRows(
  a: LocalityComparisonTarget,
  b: LocalityComparisonTarget
): LocalityComparisonRow[] {
  const resSaleA = summarizeSaleMetric(a, "RESIDENTIAL_HOMES");
  const resSaleB = summarizeSaleMetric(b, "RESIDENTIAL_HOMES");
  const plotSaleA = summarizeSaleMetric(a, "PLOTS_LAND");
  const plotSaleB = summarizeSaleMetric(b, "PLOTS_LAND");
  const resRentA = summarizeRentMetric(a, "RESIDENTIAL_HOMES");
  const resRentB = summarizeRentMetric(b, "RESIDENTIAL_HOMES");
  const commRentA = summarizeRentMetric(a, "COMMERCIAL");
  const commRentB = summarizeRentMetric(b, "COMMERCIAL");

  return [
    {
      id: "parent-city",
      section: "GEOGRAPHY",
      label: "City & State / UT",
      valueA: `${a.cityName}, ${a.stateName}`,
      subA: a.district ? `District: ${a.district}` : null,
      valueB: `${b.cityName}, ${b.stateName}`,
      subB: b.district ? `District: ${b.district}` : null,
    },
    {
      id: "pincode",
      section: "GEOGRAPHY",
      label: "Postal PIN Code",
      valueA: a.pincode ?? "Not recorded",
      valueB: b.pincode ?? "Not recorded",
    },
    {
      id: "total-active",
      section: "INVENTORY",
      label: "Published Active Listings",
      valueA:
        a.market.inventory.totalActive > 0
          ? `${a.market.inventory.totalActive} Active`
          : "0 published listings",
      valueB:
        b.market.inventory.totalActive > 0
          ? `${b.market.inventory.totalActive} Active`
          : "0 published listings",
    },
    {
      id: "sale-vs-rent",
      section: "INVENTORY",
      label: "For Sale / For Rent Split",
      valueA: `${a.market.inventory.forSaleCount} Sale · ${a.market.inventory.forRentCount} Rent / Lease`,
      valueB: `${b.market.inventory.forSaleCount} Sale · ${b.market.inventory.forRentCount} Rent / Lease`,
    },
    {
      id: "property-types",
      section: "INVENTORY",
      label: "Available Property Categories",
      valueA:
        a.market.inventory.propertyTypeBreakdown.length > 0
          ? a.market.inventory.propertyTypeBreakdown.map((t) => t.label).join(", ")
          : "Data unavailable",
      valueB:
        b.market.inventory.propertyTypeBreakdown.length > 0
          ? b.market.inventory.propertyTypeBreakdown.map((t) => t.label).join(", ")
          : "Data unavailable",
    },
    {
      id: "res-sale-asking",
      section: "SALE_INSIGHTS",
      label: "Residential Asking Price Range",
      valueA: resSaleA.value,
      subA: resSaleA.sub,
      valueB: resSaleB.value,
      subB: resSaleB.sub,
    },
    {
      id: "plot-sale-asking",
      section: "SALE_INSIGHTS",
      label: "Plots & Land Asking Range",
      valueA: plotSaleA.value,
      subA: plotSaleA.sub,
      valueB: plotSaleB.value,
      subB: plotSaleB.sub,
    },
    {
      id: "res-rent-asking",
      section: "RENTAL_INSIGHTS",
      label: "Residential Monthly Asking Rent",
      valueA: resRentA.value,
      subA: resRentA.sub,
      valueB: resRentB.value,
      subB: resRentB.sub,
    },
    {
      id: "comm-lease-asking",
      section: "RENTAL_INSIGHTS",
      label: "Commercial Monthly Asking Lease",
      valueA: commRentA.value,
      subA: commRentA.sub,
      valueB: commRentB.value,
      subB: commRentB.sub,
    },
    {
      id: "published-projects",
      section: "PROJECTS_FACILITIES",
      label: "Published New Projects",
      valueA:
        a.projectsCount > 0
          ? `${a.projectsCount} Published ${a.projectsCount === 1 ? "Project" : "Projects"}`
          : "0 published projects",
      valueB:
        b.projectsCount > 0
          ? `${b.projectsCount} Published ${b.projectsCount === 1 ? "Project" : "Projects"}`
          : "0 published projects",
    },
    {
      id: "transport-pois",
      section: "PROJECTS_FACILITIES",
      label: "Transport & Nearby POI Feed",
      valueA: "Provider not connected",
      subA: "Verified station/school/hospital distances unavailable",
      valueB: "Provider not connected",
      subB: "Verified station/school/hospital distances unavailable",
    },
  ];
}
