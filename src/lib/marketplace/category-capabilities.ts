import type { PropertySummary } from "@/types";
import type { PropertyTypeValue, TransactionTypeValue } from "@/validations/search";

/**
 * Authoritative Frontend Category Capability Matrix (Property25 Phase 22)
 * Driven strictly by real backend taxonomy categories (`RESIDENTIAL`, `COMMERCIAL`,
 * `COWORKING`, `INDUSTRIAL`, `LAND_PLOTS`, `PG_COLIVING`) and `PropertyType` values.
 *
 * Responsibilities:
 * - Resolves asset presentation profile (Office, Retail, Warehouse/Industrial, Plot/Land,
 *   PG/Co-living, Residential) without inventing backend categories or overriding authorization.
 * - Controls card spec priorities, PDP specification group headings, lease vs sale pricing,
 *   contextual quick search shortcuts (strictly omitting BHK on commercial & land),
 *   and honest regulatory/land-use advisory notices.
 */

export type AssetPresentationProfile =
  | "OFFICE_COWORKING"
  | "RETAIL_SHOWROOM"
  | "WAREHOUSE_INDUSTRIAL"
  | "PLOT_LAND"
  | "PG_COLIVING"
  | "RESIDENTIAL";

export interface CategoryBudgetShortcut {
  id: string;
  label: string;
  caption: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface CategoryQuickSearchLink {
  id: string;
  label: string;
  href: string;
}

export interface CategorySubtypeCardMeta {
  slug: string;
  imageSrc: string;
  tagline: string;
}

export interface CategoryLandingPresentation {
  code: string;
  eyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroImageSrc: string;
  heroImageAlt: string;
  heroCaption: string;
  subtypesHeading: string;
  subtypesSubheading: string;
  listingsHeading: string;
  listingsSubheading: string;
  citySectionHeading: string;
  supportsBhk: boolean;
  supportsLandAreaConverter: boolean;
  supportsLeaseMode: boolean;
  buyBudgetShortcuts: readonly CategoryBudgetShortcut[];
  leaseRentBudgetShortcuts: readonly CategoryBudgetShortcut[];
  regulatoryAdvisory: {
    eyebrow: string;
    title: string;
    body: string;
  } | null;
}

export interface AssetDetailPresentation {
  profile: AssetPresentationProfile;
  isCommercial: boolean;
  isPlot: boolean;
  isPg: boolean;
  isResidential: boolean;
  isWarehouseOrIndustrial: boolean;
  isOfficeOrCoworking: boolean;
  isRetailOrShowroom: boolean;
  isAgriculturalLand: boolean;
  supportsBhk: boolean;
  supportsBathroomsAsWashrooms: boolean;
  supportsFitOutLabel: boolean;
  primaryGroupTitle: string;
  secondaryGroupTitle: string;
  tertiaryGroupTitle: string;
  priceBreakdownHeading: string;
  regulatoryNotice: string | null;
}

const RETAIL_SLUGS = new Set([
  "commercial-shop",
  "showroom",
  "retail-space",
]);

const WAREHOUSE_INDUSTRIAL_SLUGS = new Set([
  "warehouse",
  "factory",
  "industrial-shed",
  "manufacturing-facility",
  "logistics-facility",
  "industrial-building",
]);

const PLOT_LAND_SLUGS = new Set([
  "residential-plot",
  "commercial-plot",
  "commercial-land",
  "agricultural-land",
  "farm-land",
  "industrial-plot",
  "other-land",
]);

const AGRICULTURAL_SLUGS = new Set(["agricultural-land", "farm-land"]);

const OFFICE_COWORKING_SLUGS = new Set([
  "office-space",
  "commercial-building",
  "business-centre",
  "dedicated-desk",
  "hot-desk",
  "private-cabin",
  "managed-office",
  "meeting-room",
  "shared-office",
]);

/**
 * Determine whether a listing uses recurring monthly rent/lease pricing
 * rather than a one-time outright sale price.
 */
export function isRecurringLeaseOrRentListing(input: {
  transactionType: TransactionTypeValue;
  listingPurposeCode?: string | null;
}): boolean {
  const purpose = input.listingPurposeCode?.toUpperCase();
  if (purpose === "RENT" || purpose === "LEASE") return true;
  if (purpose === "BUY") return false;
  return input.transactionType === "RENT" || input.transactionType === "PG";
}

/**
 * Resolves the asset presentation profile for any property summary or detail DTO.
 */
export function resolveAssetPresentationProfile(input: {
  transactionType: TransactionTypeValue;
  category?: string | null;
  propertyType: PropertyTypeValue;
  propertyTypeSlug?: string | null;
  categorySlug?: string | null;
}): AssetDetailPresentation {
  const typeSlug = (input.propertyTypeSlug ?? "").trim().toLowerCase();
  const catSlug = (input.categorySlug ?? "").trim().toLowerCase();
  const catCode = (input.category ?? "").trim().toUpperCase();

  const isAgriculturalLand = AGRICULTURAL_SLUGS.has(typeSlug);

  const isPlot =
    input.transactionType === "PLOT" ||
    catCode === "PLOT_LAND" ||
    catCode === "LAND_PLOTS" ||
    catSlug === "land-plots" ||
    input.propertyType === "RESIDENTIAL_PLOT" ||
    PLOT_LAND_SLUGS.has(typeSlug);

  const isPg =
    !isPlot &&
    (input.transactionType === "PG" ||
      catCode === "PG_COLIVING" ||
      catSlug === "pg-coliving" ||
      input.propertyType === "PG_ACCOMMODATION");

  const isWarehouseOrIndustrial =
    !isPlot &&
    !isPg &&
    (input.propertyType === "WAREHOUSE" ||
      catCode === "INDUSTRIAL" ||
      catSlug === "industrial" ||
      WAREHOUSE_INDUSTRIAL_SLUGS.has(typeSlug));

  const isRetailOrShowroom =
    !isPlot &&
    !isPg &&
    !isWarehouseOrIndustrial &&
    (input.propertyType === "RETAIL_SHOP" || RETAIL_SLUGS.has(typeSlug));

  const isOfficeOrCoworking =
    !isPlot &&
    !isPg &&
    !isWarehouseOrIndustrial &&
    !isRetailOrShowroom &&
    (input.propertyType === "COMMERCIAL_OFFICE" ||
      input.propertyType === "CO_WORKING" ||
      catCode === "COWORKING" ||
      catSlug === "coworking" ||
      OFFICE_COWORKING_SLUGS.has(typeSlug) ||
      input.transactionType === "COMMERCIAL" ||
      catCode === "COMMERCIAL");

  let profile: AssetPresentationProfile = "RESIDENTIAL";
  if (isPlot) profile = "PLOT_LAND";
  else if (isPg) profile = "PG_COLIVING";
  else if (isWarehouseOrIndustrial) profile = "WAREHOUSE_INDUSTRIAL";
  else if (isRetailOrShowroom) profile = "RETAIL_SHOWROOM";
  else if (isOfficeOrCoworking) profile = "OFFICE_COWORKING";

  if (profile === "OFFICE_COWORKING") {
    return {
      profile,
      isCommercial: true,
      isPlot: false,
      isPg: false,
      isResidential: false,
      isWarehouseOrIndustrial: false,
      isOfficeOrCoworking: true,
      isRetailOrShowroom: false,
      isAgriculturalLand: false,
      supportsBhk: false,
      supportsBathroomsAsWashrooms: true,
      supportsFitOutLabel: true,
      primaryGroupTitle: "Space & Area Information",
      secondaryGroupTitle: "Workplace & Fit-Out Specifications",
      tertiaryGroupTitle: "Building, Ownership & Availability",
      priceBreakdownHeading: "Commercial Pricing & Area Breakdown",
      regulatoryNotice:
        "Commercial specifications, fit-out condition, and RERA/OC details reflect advertiser records. Confirm sanctioned commercial usage, fire NOC, and lease terms directly before executing an agreement.",
    };
  }

  if (profile === "RETAIL_SHOWROOM") {
    return {
      profile,
      isCommercial: true,
      isPlot: false,
      isPg: false,
      isResidential: false,
      isWarehouseOrIndustrial: false,
      isOfficeOrCoworking: false,
      isRetailOrShowroom: true,
      isAgriculturalLand: false,
      supportsBhk: false,
      supportsBathroomsAsWashrooms: true,
      supportsFitOutLabel: true,
      primaryGroupTitle: "Retail Space & Visibility",
      secondaryGroupTitle: "Floor, Fit-Out & Access",
      tertiaryGroupTitle: "Ownership & Availability",
      priceBreakdownHeading: "Retail Pricing & Area Breakdown",
      regulatoryNotice:
        "Retail dimensions, frontage, and commercial usage records are advertiser-supplied. Independently confirm municipal trade eligibility, signage permissions, and society/mall bylaws.",
    };
  }

  if (profile === "WAREHOUSE_INDUSTRIAL") {
    return {
      profile,
      isCommercial: true,
      isPlot: false,
      isPg: false,
      isResidential: false,
      isWarehouseOrIndustrial: true,
      isOfficeOrCoworking: false,
      isRetailOrShowroom: false,
      isAgriculturalLand: false,
      supportsBhk: false,
      supportsBathroomsAsWashrooms: true,
      supportsFitOutLabel: true,
      primaryGroupTitle: "Facility Scale & Dimensions",
      secondaryGroupTitle: "Industrial Infrastructure & Access",
      tertiaryGroupTitle: "Ownership, Approvals & Availability",
      priceBreakdownHeading: "Industrial / Warehouse Pricing & Area Breakdown",
      regulatoryNotice:
        "Clear ceiling height, floor loading capacity, sanctioned kVA/kW power load, Fire NOC, and Pollution Board clearances reflect seller-supplied metadata and are not independently certified by Property25.",
    };
  }

  if (profile === "PLOT_LAND") {
    return {
      profile,
      isCommercial: false,
      isPlot: true,
      isPg: false,
      isResidential: false,
      isWarehouseOrIndustrial: false,
      isOfficeOrCoworking: false,
      isRetailOrShowroom: false,
      isAgriculturalLand,
      supportsBhk: false,
      supportsBathroomsAsWashrooms: false,
      supportsFitOutLabel: false,
      primaryGroupTitle: "Plot Area, Dimensions & Road Access",
      secondaryGroupTitle: "Site Features & Utilities",
      tertiaryGroupTitle: "Land Use, Ownership & Regulatory Records",
      priceBreakdownHeading: "Plot Pricing & Exact Area Conversions",
      regulatoryNotice: isAgriculturalLand
        ? "Agricultural and farm land classifications reflect advertiser disclosures. Agricultural land cannot automatically be used for residential or commercial construction without formal statutory CLU / NA conversion approval from the local revenue authority."
        : "Plot area, dimensions, zoning, and authority approvals reflect advertiser disclosures. Always verify title deeds, encumbrance certificates, revenue records, and approved layout plans directly with the competent authority.",
    };
  }

  if (profile === "PG_COLIVING") {
    return {
      profile,
      isCommercial: false,
      isPlot: false,
      isPg: true,
      isResidential: false,
      isWarehouseOrIndustrial: false,
      isOfficeOrCoworking: false,
      isRetailOrShowroom: false,
      isAgriculturalLand: false,
      supportsBhk: false,
      supportsBathroomsAsWashrooms: false,
      supportsFitOutLabel: false,
      primaryGroupTitle: "Accommodation Details",
      secondaryGroupTitle: "Occupancy, Meals & Facilities",
      tertiaryGroupTitle: "Availability & Terms",
      priceBreakdownHeading: "Monthly Tariff & Deposit Breakdown",
      regulatoryNotice: null,
    };
  }

  return {
    profile: "RESIDENTIAL",
    isCommercial: false,
    isPlot: false,
    isPg: false,
    isResidential: true,
    isWarehouseOrIndustrial: false,
    isOfficeOrCoworking: false,
    isRetailOrShowroom: false,
    isAgriculturalLand: false,
    supportsBhk: true,
    supportsBathroomsAsWashrooms: false,
    supportsFitOutLabel: false,
    primaryGroupTitle: "Property Details",
    secondaryGroupTitle: "Interior & Building Details",
    tertiaryGroupTitle: "Construction & Ownership",
    priceBreakdownHeading: "Price & Area Breakdown",
    regulatoryNotice: null,
  };
}

/**
 * Authorized local photography & taglines for commercial, industrial, coworking,
 * and land subtype visual discovery cards (never presented as actual listing photos).
 */
export const SUBTYPE_DISCOVERY_MEDIA: Record<string, CategorySubtypeCardMeta> = {
  "office-space": {
    slug: "office-space",
    imageSrc: "/images/categories/commercial-offices.jpg",
    tagline: "Fitted, bare-shell & Grade-A office floors",
  },
  "commercial-shop": {
    slug: "commercial-shop",
    imageSrc: "/images/categories/retail-showrooms.jpg",
    tagline: "High-street retail shops & neighbourhood markets",
  },
  showroom: {
    slug: "showroom",
    imageSrc: "/images/categories/retail-showrooms.jpg",
    tagline: "Main-road showrooms with display frontage",
  },
  "retail-space": {
    slug: "retail-space",
    imageSrc: "/images/categories/retail-showrooms.jpg",
    tagline: "Mall, arcade & commercial complex retail units",
  },
  "commercial-building": {
    slug: "commercial-building",
    imageSrc: "/images/auth/auth-architecture.jpg",
    tagline: "Standalone & multi-floor commercial buildings",
  },
  "business-centre": {
    slug: "business-centre",
    imageSrc: "/images/categories/coworking-spaces.jpg",
    tagline: "Managed business centres & executive suites",
  },
  "commercial-plot": {
    slug: "commercial-plot",
    imageSrc: "/images/categories/land-plots.jpg",
    tagline: "Commercial-zoned plots on growth corridors",
  },
  "commercial-land": {
    slug: "commercial-land",
    imageSrc: "/images/categories/land-plots.jpg",
    tagline: "Commercial land parcels for retail or office development",
  },
  "dedicated-desk": {
    slug: "dedicated-desk",
    imageSrc: "/images/categories/coworking-spaces.jpg",
    tagline: "Reserved desks in shared business hubs",
  },
  "hot-desk": {
    slug: "hot-desk",
    imageSrc: "/images/categories/coworking-spaces.jpg",
    tagline: "Flexible open-seating workspace passes",
  },
  "private-cabin": {
    slug: "private-cabin",
    imageSrc: "/images/categories/commercial-offices.jpg",
    tagline: "Lockable private team suites with shared amenities",
  },
  "managed-office": {
    slug: "managed-office",
    imageSrc: "/images/categories/commercial-offices.jpg",
    tagline: "Custom turnkey managed offices for growing teams",
  },
  "meeting-room": {
    slug: "meeting-room",
    imageSrc: "/images/categories/coworking-spaces.jpg",
    tagline: "Boardrooms and conference rooms on demand",
  },
  "shared-office": {
    slug: "shared-office",
    imageSrc: "/images/categories/coworking-spaces.jpg",
    tagline: "Collaborative shared office seats & cabins",
  },
  warehouse: {
    slug: "warehouse",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Storage warehouses, godowns & cold-storage bays",
  },
  factory: {
    slug: "factory",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Operational factory units with industrial power",
  },
  "industrial-shed": {
    slug: "industrial-shed",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Pre-engineered industrial sheds & high-bay units",
  },
  "manufacturing-facility": {
    slug: "manufacturing-facility",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Light & heavy manufacturing plants in industrial belts",
  },
  "logistics-facility": {
    slug: "logistics-facility",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Highway-connected fulfillment & distribution hubs",
  },
  "industrial-building": {
    slug: "industrial-building",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Multi-level industrial & R&D structures",
  },
  "residential-plot": {
    slug: "residential-plot",
    imageSrc: "/images/categories/land-plots.jpg",
    tagline: "Gated & independent residential plots across cities",
  },
  "agricultural-land": {
    slug: "agricultural-land",
    imageSrc: "/images/categories/land-plots.jpg",
    tagline: "Agricultural land parcels (subject to statutory land use)",
  },
  "farm-land": {
    slug: "farm-land",
    imageSrc: "/images/categories/land-plots.jpg",
    tagline: "Farm land & rural acreage parcels",
  },
  "industrial-plot": {
    slug: "industrial-plot",
    imageSrc: "/images/categories/industrial-warehouses.jpg",
    tagline: "Notified industrial-estate & MIDC/RIICO/SIDC plots",
  },
  "other-land": {
    slug: "other-land",
    imageSrc: "/images/categories/land-plots.jpg",
    tagline: "Mixed-use & institutional land parcels",
  },
};

const COMMERCIAL_BUY_BUDGETS: readonly CategoryBudgetShortcut[] = [
  { id: "comm-under-1cr", label: "Under ₹1 Cr", caption: "Compact shops & starter offices", maxPrice: 10_000_000 },
  { id: "comm-1cr-3cr", label: "₹1 Cr – ₹3 Cr", caption: "Mid-size offices & retail units", minPrice: 10_000_000, maxPrice: 30_000_000 },
  { id: "comm-3cr-10cr", label: "₹3 Cr – ₹10 Cr", caption: "Showrooms & full commercial floors", minPrice: 30_000_000, maxPrice: 100_000_000 },
  { id: "comm-above-10cr", label: "Above ₹10 Cr", caption: "Commercial buildings & large floors", minPrice: 100_000_000 },
];

const COMMERCIAL_LEASE_BUDGETS: readonly CategoryBudgetShortcut[] = [
  { id: "comm-lease-50k", label: "Under ₹50,000 / mo", caption: "Boutique shops & small cabins", maxPrice: 50_000 },
  { id: "comm-lease-50k-1.5l", label: "₹50K – ₹1.5 L / mo", caption: "Team offices & main-road shops", minPrice: 50_000, maxPrice: 150_000 },
  { id: "comm-lease-1.5l-5l", label: "₹1.5 L – ₹5 L / mo", caption: "Fitted offices & showrooms", minPrice: 150_000, maxPrice: 500_000 },
  { id: "comm-lease-5l-plus", label: "Above ₹5 L / mo", caption: "Enterprise floors & warehouses", minPrice: 500_000 },
];

const PLOT_BUY_BUDGETS: readonly CategoryBudgetShortcut[] = [
  { id: "plot-under-50l", label: "Under ₹50 L", caption: "Emerging corridor plots", maxPrice: 5_000_000 },
  { id: "plot-50l-1.5cr", label: "₹50 L – ₹1.5 Cr", caption: "City residential & corner plots", minPrice: 5_000_000, maxPrice: 15_000_000 },
  { id: "plot-1.5cr-5cr", label: "₹1.5 Cr – ₹5 Cr", caption: "Large residential & commercial plots", minPrice: 15_000_000, maxPrice: 50_000_000 },
  { id: "plot-above-5cr", label: "Above ₹5 Cr", caption: "Commercial, industrial & acreage land", minPrice: 50_000_000 },
];

const PLOT_LEASE_BUDGETS: readonly CategoryBudgetShortcut[] = [
  { id: "plot-lease-50k", label: "Under ₹50,000 / mo", caption: "Open yard & small plot leases", maxPrice: 50_000 },
  { id: "plot-lease-50k-2l", label: "₹50K – ₹2 L / mo", caption: "Highway & logistics yards", minPrice: 50_000, maxPrice: 200_000 },
  { id: "plot-lease-2l-5l", label: "₹2 L – ₹5 L / mo", caption: "Commercial & industrial land leases", minPrice: 200_000, maxPrice: 500_000 },
  { id: "plot-lease-5l-plus", label: "Above ₹5 L / mo", caption: "Large-scale institutional & industrial land", minPrice: 500_000 },
];

const RESIDENTIAL_BUY_BUDGETS: readonly CategoryBudgetShortcut[] = [
  { id: "res-under-50l", label: "Under ₹50 L", caption: "Entry & value homes", maxPrice: 5_000_000 },
  { id: "res-50l-1cr", label: "₹50 L – ₹1 Cr", caption: "Mid-segment residences", minPrice: 5_000_000, maxPrice: 10_000_000 },
  { id: "res-1cr-2cr", label: "₹1 Cr – ₹2 Cr", caption: "Spacious family homes", minPrice: 10_000_000, maxPrice: 20_000_000 },
  { id: "res-above-2cr", label: "Above ₹2 Cr", caption: "Premium residences & villas", minPrice: 20_000_000 },
];

const RESIDENTIAL_RENT_BUDGETS: readonly CategoryBudgetShortcut[] = [
  { id: "res-rent-25k", label: "Under ₹25,000 / mo", caption: "Monthly rentals", maxPrice: 25_000 },
  { id: "res-rent-25k-50k", label: "₹25,000 – ₹50,000 / mo", caption: "1–2 BHK & studio homes", minPrice: 25_000, maxPrice: 50_000 },
  { id: "res-rent-50k-1l", label: "₹50,000 – ₹1 Lakh / mo", caption: "Spacious apartments", minPrice: 50_000, maxPrice: 100_000 },
  { id: "res-rent-1l-plus", label: "Above ₹1 Lakh / mo", caption: "Executive homes & villas", minPrice: 100_000 },
];

export function resolveCategoryLandingPresentation(
  categoryCode: string,
  categoryName: string,
  fallbackDescription: string
): CategoryLandingPresentation {
  const code = categoryCode.toUpperCase();

  if (code === "COMMERCIAL") {
    return {
      code,
      eyebrow: "Commercial Real Estate",
      heroTitle: "Find the right space for your business",
      heroDescription:
        "Explore available office spaces, retail shops, showrooms, business centres, and commercial buildings for purchase, rent, or lease across Indian cities.",
      heroImageSrc: "/images/categories/commercial-offices.jpg",
      heroImageAlt: "Modern commercial office workspace and architectural glass facade",
      heroCaption: "Offices, Retail Showrooms & Commercial Buildings",
      subtypesHeading: "Explore Commercial Categories",
      subtypesSubheading:
        "Select a commercial asset type to browse tailored area, floor, fit-out, and lease filters.",
      listingsHeading: "Available Commercial Properties",
      listingsSubheading:
        "Published commercial spaces with transparent pricing, area basis, and direct representative contact.",
      citySectionHeading: "Explore Commercial Properties by City",
      supportsBhk: false,
      supportsLandAreaConverter: false,
      supportsLeaseMode: true,
      buyBudgetShortcuts: COMMERCIAL_BUY_BUDGETS,
      leaseRentBudgetShortcuts: COMMERCIAL_LEASE_BUDGETS,
      regulatoryAdvisory: {
        eyebrow: "Commercial Due Diligence",
        title: "Verify commercial zoning, OC, and lease covenants before signing",
        body: "Commercial specifications such as carpet vs super built-up area, fit-out status, workstation counts, and lock-in clauses are supplied by listing representatives. Confirm occupancy certificates, fire NOCs, and municipal trade eligibility independently.",
      },
    };
  }

  if (code === "INDUSTRIAL") {
    return {
      code,
      eyebrow: "Industrial & Warehousing",
      heroTitle: "Warehouses, factories & industrial spaces",
      heroDescription:
        "Discover logistics hubs, industrial sheds, manufacturing facilities, and industrial plots with clear ceiling height, power load, and highway access details.",
      heroImageSrc: "/images/categories/industrial-warehouses.jpg",
      heroImageAlt: "Modern industrial warehouse and logistics distribution facility",
      heroCaption: "Warehouses, Industrial Sheds & Logistics Hubs",
      subtypesHeading: "Explore Industrial & Warehouse Types",
      subtypesSubheading:
        "Browse storage, manufacturing, and logistics categories with industrial-specific attributes.",
      listingsHeading: "Available Warehouses & Industrial Properties",
      listingsSubheading:
        "Published industrial spaces displaying built-up area, plot scale, and seller-supplied infrastructure specs.",
      citySectionHeading: "Explore Industrial & Warehouse Hubs by City",
      supportsBhk: false,
      supportsLandAreaConverter: true,
      supportsLeaseMode: true,
      buyBudgetShortcuts: COMMERCIAL_BUY_BUDGETS,
      leaseRentBudgetShortcuts: COMMERCIAL_LEASE_BUDGETS,
      regulatoryAdvisory: {
        eyebrow: "Industrial Compliance Notice",
        title: "Independently confirm industrial clearances and structural capacity",
        body: "Clear height, floor loading capacity (MT/sq.m), sanctioned kVA/kW power load, Fire NOC, and Pollution Board consents reflect advertiser disclosures and require independent physical and statutory verification.",
      },
    };
  }

  if (code === "COWORKING") {
    return {
      code,
      eyebrow: "Flexible Workspaces",
      heroTitle: "Coworking desks, private cabins & managed offices",
      heroDescription:
        "Compare dedicated desks, private team cabins, meeting rooms, and turnkey managed offices across India's business districts.",
      heroImageSrc: "/images/categories/coworking-spaces.jpg",
      heroImageAlt: "Contemporary coworking workspace with workstations and glass cabins",
      heroCaption: "Managed Offices, Team Cabins & Dedicated Desks",
      subtypesHeading: "Explore Coworking Formats",
      subtypesSubheading:
        "Choose a seating format tailored to solo professionals, growing teams, or enterprise branches.",
      listingsHeading: "Available Coworking Spaces",
      listingsSubheading:
        "Published managed offices and coworking hubs with transparent monthly pricing and deposit terms.",
      citySectionHeading: "Explore Coworking Hubs by City",
      supportsBhk: false,
      supportsLandAreaConverter: false,
      supportsLeaseMode: true,
      buyBudgetShortcuts: COMMERCIAL_LEASE_BUDGETS,
      leaseRentBudgetShortcuts: COMMERCIAL_LEASE_BUDGETS,
      regulatoryAdvisory: {
        eyebrow: "Workspace Terms Notice",
        title: "Confirm seat inclusions, lock-in period & GST billing",
        body: "Published monthly tariffs reflect advertiser-stated desk or cabin rates. Verify meeting room credits, parking allocation, lock-in duration, and applicable GST directly with the workspace operator.",
      },
    };
  }

  if (code === "LAND_PLOTS") {
    return {
      code,
      eyebrow: "Land & Plots Marketplace",
      heroTitle: "Find the right land for your plans",
      heroDescription:
        "Explore residential plots, commercial plots, industrial land, and agricultural land parcels with transparent plot area, road width, facing, and ownership disclosures.",
      heroImageSrc: "/images/categories/land-plots.jpg",
      heroImageAlt: "Planned residential plotted development surrounded by green terrain",
      heroCaption: "Residential Plots, Commercial Land & Industrial Parcels",
      subtypesHeading: "Explore Land & Plot Categories",
      subtypesSubheading:
        "Browse verified land classifications without mixing incompatible residential apartment filters.",
      listingsHeading: "Available Plots & Land Parcels",
      listingsSubheading:
        "Published plots with transparent area units, road access, facing, and seller-supplied ownership disclosures.",
      citySectionHeading: "Explore Plots & Land by City",
      supportsBhk: false,
      supportsLandAreaConverter: true,
      supportsLeaseMode: true,
      buyBudgetShortcuts: PLOT_BUY_BUDGETS,
      leaseRentBudgetShortcuts: PLOT_LEASE_BUDGETS,
      regulatoryAdvisory: {
        eyebrow: "Land Use & Title Verification",
        title: "Verify zoning, title deeds & statutory land conversion independently",
        body: "Land categories, dimensions, road access, and approval references reflect seller disclosures. Agricultural or farm land cannot automatically be used for residential or commercial construction without formal CLU / NA conversion approval from the local revenue authority.",
      },
    };
  }

  if (code === "PG_COLIVING") {
    return {
      code,
      eyebrow: "PG & Co-living",
      heroTitle: "Managed PG & co-living accommodations",
      heroDescription:
        "Browse verified paying guest stays, hostels, and co-living suites with transparent monthly tariffs, sharing options, and meal disclosures.",
      heroImageSrc: "/images/categories/pg-coliving.jpg",
      heroImageAlt: "Modern managed co-living room interior",
      heroCaption: "Verified PG Stays & Managed Co-living",
      subtypesHeading: "Explore PG & Co-living Formats",
      subtypesSubheading:
        "Filter by resident preference, room sharing, and meal availability.",
      listingsHeading: "Available PG & Co-living Listings",
      listingsSubheading:
        "Published paying guest and co-living spaces with transparent monthly tariff and security deposit disclosures.",
      citySectionHeading: "Explore PG & Co-living by City",
      supportsBhk: false,
      supportsLandAreaConverter: false,
      supportsLeaseMode: false,
      buyBudgetShortcuts: RESIDENTIAL_RENT_BUDGETS,
      leaseRentBudgetShortcuts: RESIDENTIAL_RENT_BUDGETS,
      regulatoryAdvisory: null,
    };
  }

  return {
    code,
    eyebrow: "Residential Marketplace",
    heroTitle: `${categoryName} Properties`,
    heroDescription: fallbackDescription,
    heroImageSrc: "/images/categories/residential-apartments.jpg",
    heroImageAlt: "Modern Indian residential apartment community",
    heroCaption: "Verified Residential Homes, Villas & Apartments",
    subtypesHeading: `Browse ${categoryName} Subtypes`,
    subtypesSubheading:
      "Choose a residential property format to jump directly into tailored BHK and budget filters.",
    listingsHeading: `Featured ${categoryName} Listings`,
    listingsSubheading:
      "Live published residential properties with transparent pricing and direct enquiry.",
    citySectionHeading: `Explore ${categoryName} by City`,
    supportsBhk: true,
    supportsLandAreaConverter: false,
    supportsLeaseMode: false,
    buyBudgetShortcuts: RESIDENTIAL_BUY_BUDGETS,
    leaseRentBudgetShortcuts: RESIDENTIAL_RENT_BUDGETS,
    regulatoryAdvisory: null,
  };
}

/**
 * Category-aware Quick Search Links for the Search Results Toolbar.
 * Guarantees BHK / residential links NEVER appear when browsing Commercial,
 * Industrial, Coworking, Land/Plots, or PG/Co-living!
 */
export function getContextualSearchQuickLinks(
  categorySlug: string | undefined,
  cityParam?: string
): readonly CategoryQuickSearchLink[] {
  const slug = (categorySlug ?? "residential").trim().toLowerCase();
  const cityQs = cityParam ? `&city=${encodeURIComponent(cityParam)}` : "";

  if (slug === "commercial") {
    return [
      { id: "q-office", label: "Office Spaces", href: `/properties?purpose=lease&category=commercial&type=office-space${cityQs}` },
      { id: "q-shop", label: "Retail Shops", href: `/properties?purpose=buy&category=commercial&type=commercial-shop${cityQs}` },
      { id: "q-showroom", label: "Showrooms", href: `/properties?purpose=lease&category=commercial&type=showroom${cityQs}` },
      { id: "q-comm-plot", label: "Commercial Plots", href: `/properties?purpose=buy&category=commercial&type=commercial-plot${cityQs}` },
    ];
  }

  if (slug === "industrial") {
    return [
      { id: "q-wh", label: "Warehouses", href: `/properties?purpose=lease&category=industrial&type=warehouse${cityQs}` },
      { id: "q-shed", label: "Industrial Sheds", href: `/properties?purpose=lease&category=industrial&type=industrial-shed${cityQs}` },
      { id: "q-factory", label: "Factories", href: `/properties?purpose=buy&category=industrial&type=factory${cityQs}` },
      { id: "q-logistics", label: "Logistics Hubs", href: `/properties?purpose=lease&category=industrial&type=logistics-facility${cityQs}` },
    ];
  }

  if (slug === "coworking") {
    return [
      { id: "q-desk", label: "Dedicated Desks", href: `/properties?purpose=lease&category=coworking&type=dedicated-desk${cityQs}` },
      { id: "q-cabin", label: "Private Cabins", href: `/properties?purpose=lease&category=coworking&type=private-cabin${cityQs}` },
      { id: "q-managed", label: "Managed Offices", href: `/properties?purpose=lease&category=coworking&type=managed-office${cityQs}` },
      { id: "q-meeting", label: "Meeting Rooms", href: `/properties?purpose=rent&category=coworking&type=meeting-room${cityQs}` },
    ];
  }

  if (slug === "land-plots") {
    return [
      { id: "q-res-plot", label: "Residential Plots", href: `/properties?purpose=buy&category=land-plots&type=residential-plot${cityQs}` },
      { id: "q-comm-land", label: "Commercial Plots", href: `/properties?purpose=buy&category=land-plots&type=commercial-plot${cityQs}` },
      { id: "q-ind-plot", label: "Industrial Plots", href: `/properties?purpose=buy&category=land-plots&type=industrial-plot${cityQs}` },
      { id: "q-agri-land", label: "Agricultural Land", href: `/properties?purpose=buy&category=land-plots&type=agricultural-land${cityQs}` },
    ];
  }

  if (slug === "pg-coliving") {
    return [
      { id: "q-boys-pg", label: "Boys PG", href: `/properties?purpose=rent&category=pg-coliving&type=boys-pg${cityQs}` },
      { id: "q-girls-pg", label: "Girls PG", href: `/properties?purpose=rent&category=pg-coliving&type=girls-pg${cityQs}` },
      { id: "q-coliving", label: "Co-living Spaces", href: `/properties?purpose=rent&category=pg-coliving&type=coliving-space${cityQs}` },
      { id: "q-hostel", label: "Hostels", href: `/properties?purpose=rent&category=pg-coliving&type=hostel${cityQs}` },
    ];
  }

  return [
    { id: "q-2bhk", label: "2 BHK Apartments", href: `/properties?purpose=buy&category=residential&type=apartment&bhk=2${cityQs}` },
    { id: "q-3bhk", label: "3 BHK Homes", href: `/properties?purpose=buy&category=residential&bhk=3${cityQs}` },
    { id: "q-rtm", label: "Ready to Move", href: `/properties?purpose=buy&category=residential&possession=READY_TO_MOVE${cityQs}` },
    { id: "q-rent-furn", label: "Furnished Rentals", href: `/properties?purpose=rent&category=residential&furnishing=FULLY_FURNISHED${cityQs}` },
  ];
}

/**
 * Safe helper to extract a named dynamic spec value from PropertyDetailDto sections.
 */
export function findDynamicFieldDisplayValue(
  sections: ReadonlyArray<{
    sectionName: string;
    fields: ReadonlyArray<{ key: string; label: string; displayValue: string }>;
  }>,
  candidateKeys: readonly string[]
): string | null {
  const targets = new Set(candidateKeys.map((k) => k.toLowerCase()));
  for (const sec of sections) {
    for (const f of sec.fields) {
      if (targets.has(f.key.toLowerCase())) {
        const cleaned = f.displayValue?.trim();
        if (cleaned && cleaned !== "undefined" && cleaned !== "null") {
          return cleaned;
        }
      }
    }
  }
  return null;
}

export function resolveSummaryAssetProfile(property: PropertySummary): AssetDetailPresentation {
  return resolveAssetPresentationProfile({
    transactionType: property.transactionType,
    category: property.category,
    propertyType: property.propertyType,
    propertyTypeSlug:
      (property as PropertySummary & { propertyTypeSlug?: string | null }).propertyTypeSlug ??
      null,
    categorySlug:
      (property as PropertySummary & { categorySlug?: string | null }).categorySlug ??
      null,
  });
}
