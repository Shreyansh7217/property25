import type { LocationSuggestionItem } from "@/types";
import type {
  PgSharingValue,
  PossessionStatusValue,
  PropertyTypeValue,
  SearchIntentValue,
  TransactionTypeValue,
} from "@/validations/search";

export interface SearchTabConfig {
  intent: SearchIntentValue;
  transactionType: TransactionTypeValue;
  label: string;
  shortLabel: string;
  description: string;
  searchPlaceholder: string;
  supportsBhk: boolean;
  supportsPossession: boolean;
  supportsPgSharing: boolean;
}

export const SEARCH_INTENT_TABS: readonly SearchTabConfig[] = [
  {
    intent: "buy",
    transactionType: "BUY",
    label: "Buy",
    shortLabel: "Buy",
    description:
      "Residential apartments, independent houses, villas & builder floors for purchase",
    searchPlaceholder:
      "Search locality, society, or landmark (e.g., Whitefield, Powai, Golf Course Road)...",
    supportsBhk: true,
    supportsPossession: true,
    supportsPgSharing: false,
  },
  {
    intent: "rent",
    transactionType: "RENT",
    label: "Rent",
    shortLabel: "Rent",
    description:
      "Residential rental homes, builder floors & serviced apartments with transparent terms",
    searchPlaceholder:
      "Search rental localities, metro corridors, or gated societies...",
    supportsBhk: true,
    supportsPossession: false,
    supportsPgSharing: false,
  },
  {
    intent: "projects",
    transactionType: "BUY",
    label: "New Projects",
    shortLabel: "Projects",
    description:
      "New residential developments, multi-tower townships & under-construction launches",
    searchPlaceholder:
      "Search project name, developer, or growth corridor...",
    supportsBhk: true,
    supportsPossession: true,
    supportsPgSharing: false,
  },
  {
    intent: "commercial",
    transactionType: "COMMERCIAL",
    label: "Commercial",
    shortLabel: "Commercial",
    description:
      "Office spaces, retail storefronts, coworking hubs & industrial warehousing",
    searchPlaceholder:
      "Search business districts, IT parks, or commercial corridors...",
    supportsBhk: false,
    supportsPossession: true,
    supportsPgSharing: false,
  },
  {
    intent: "pg",
    transactionType: "PG",
    label: "PG / Co-living",
    shortLabel: "PG",
    description:
      "Managed paying guest accommodations and professional co-living residences",
    searchPlaceholder:
      "Search near tech parks, university campuses, or metro stations...",
    supportsBhk: false,
    supportsPossession: false,
    supportsPgSharing: true,
  },
  {
    intent: "plots",
    transactionType: "PLOT",
    label: "Plots / Land",
    shortLabel: "Plots",
    description:
      "Residential plots, gated plotted developments & commercial land parcels",
    searchPlaceholder:
      "Search developing corridors, highway belts, or plotted townships...",
    supportsBhk: false,
    supportsPossession: false,
    supportsPgSharing: false,
  },
] as const;

export interface TransactionTabOption {
  value: TransactionTypeValue;
  label: string;
  shortLabel: string;
  description: string;
  searchPlaceholder: string;
}

export const TRANSACTION_TABS: readonly TransactionTabOption[] = [
  {
    value: "BUY",
    label: "Buy",
    shortLabel: "Buy",
    description:
      "Residential apartments, independent houses, villas & builder floors for purchase",
    searchPlaceholder:
      "Search city, locality, project, or landmark (e.g., Whitefield, Powai, Golf Course Road)...",
  },
  {
    value: "RENT",
    label: "Rent",
    shortLabel: "Rent",
    description:
      "Residential rental homes, builder floors & serviced apartments with transparent terms",
    searchPlaceholder:
      "Search rental localities, metro corridors, or gated societies...",
  },
  {
    value: "COMMERCIAL",
    label: "Commercial",
    shortLabel: "Commercial",
    description:
      "Office spaces, retail storefronts, coworking hubs & industrial warehousing",
    searchPlaceholder:
      "Search business districts, IT parks, or commercial corridors...",
  },
  {
    value: "PG",
    label: "PG / Co-living",
    shortLabel: "PG",
    description:
      "Managed paying guest accommodations and professional co-living residences",
    searchPlaceholder:
      "Search near tech parks, university campuses, or metro stations...",
  },
  {
    value: "PLOT",
    label: "Plots & Land",
    shortLabel: "Plots",
    description:
      "Residential plots, gated plotted developments & commercial land",
    searchPlaceholder:
      "Search developing corridors, highway belts, or plotted townships...",
  },
] as const;

export interface PropertyTypeOption {
  value: PropertyTypeValue;
  label: string;
  applicableModes: readonly TransactionTypeValue[];
  applicableIntents: readonly SearchIntentValue[];
}

export const PROPERTY_TYPE_OPTIONS: readonly PropertyTypeOption[] = [
  {
    value: "APARTMENT",
    label: "Residential Apartment",
    applicableModes: ["BUY", "RENT"],
    applicableIntents: ["buy", "rent", "projects"],
  },
  {
    value: "INDEPENDENT_HOUSE",
    label: "Independent House",
    applicableModes: ["BUY", "RENT"],
    applicableIntents: ["buy", "rent"],
  },
  {
    value: "VILLA",
    label: "Residential Villa",
    applicableModes: ["BUY", "RENT"],
    applicableIntents: ["buy", "rent", "projects"],
  },
  {
    value: "FARMHOUSE",
    label: "Farmhouse",
    applicableModes: ["BUY"],
    applicableIntents: ["buy"],
  },
  {
    value: "BUILDER_FLOOR",
    label: "Independent Builder Floor",
    applicableModes: ["BUY", "RENT"],
    applicableIntents: ["buy", "rent"],
  },
  {
    value: "PENTHOUSE",
    label: "Penthouse",
    applicableModes: ["BUY", "RENT"],
    applicableIntents: ["buy", "rent", "projects"],
  },
  {
    value: "STUDIO",
    label: "1 RK / Studio Apartment",
    applicableModes: ["BUY", "RENT"],
    applicableIntents: ["buy", "rent"],
  },
  {
    value: "RESIDENTIAL_PLOT",
    label: "Residential Plot / Land",
    applicableModes: ["PLOT", "BUY"],
    applicableIntents: ["plots", "buy", "projects"],
  },
  {
    value: "COMMERCIAL_OFFICE",
    label: "Grade-A Office Space",
    applicableModes: ["COMMERCIAL"],
    applicableIntents: ["commercial"],
  },
  {
    value: "RETAIL_SHOP",
    label: "Retail Shop / Showroom",
    applicableModes: ["COMMERCIAL"],
    applicableIntents: ["commercial"],
  },
  {
    value: "CO_WORKING",
    label: "Managed Co-working Space",
    applicableModes: ["COMMERCIAL"],
    applicableIntents: ["commercial"],
  },
  {
    value: "WAREHOUSE",
    label: "Warehouse / Logistics Unit",
    applicableModes: ["COMMERCIAL"],
    applicableIntents: ["commercial"],
  },
  {
    value: "PG_ACCOMMODATION",
    label: "PG / Managed Co-living",
    applicableModes: ["PG"],
    applicableIntents: ["pg"],
  },
] as const;

export const PG_SHARING_OPTIONS: readonly {
  value: PgSharingValue;
  label: string;
}[] = [
  { value: "PRIVATE_ROOM", label: "Private Single Room" },
  { value: "TWIN_SHARING", label: "Twin Sharing" },
  { value: "TRIPLE_SHARING", label: "Triple Sharing" },
  { value: "COLIVING_SUITE", label: "Managed Co-living Suite" },
] as const;

export interface BudgetBracketOption {
  label: string;
  value: number;
}

export const BUY_BUDGET_BRACKETS: readonly BudgetBracketOption[] = [
  { label: "₹25 Lakh", value: 2_500_000 },
  { label: "₹50 Lakh", value: 5_000_000 },
  { label: "₹75 Lakh", value: 7_500_000 },
  { label: "₹1 Crore", value: 10_000_000 },
  { label: "₹1.5 Crore", value: 15_000_000 },
  { label: "₹2.5 Crore", value: 25_000_000 },
  { label: "₹5 Crore", value: 50_000_000 },
  { label: "₹10 Crore", value: 100_000_000 },
] as const;

export const RENT_BUDGET_BRACKETS: readonly BudgetBracketOption[] = [
  { label: "₹10,000 / mo", value: 10_000 },
  { label: "₹20,000 / mo", value: 20_000 },
  { label: "₹35,000 / mo", value: 35_000 },
  { label: "₹50,000 / mo", value: 50_000 },
  { label: "₹75,000 / mo", value: 75_000 },
  { label: "₹1 Lakh / mo", value: 100_000 },
  { label: "₹2 Lakh / mo", value: 200_000 },
] as const;

export const BHK_OPTIONS = [
  { value: 1, label: "1 BHK" },
  { value: 2, label: "2 BHK" },
  { value: 3, label: "3 BHK" },
  { value: 4, label: "4 BHK" },
  { value: 5, label: "5+ BHK" },
] as const;

export const POSSESSION_OPTIONS: readonly {
  value: PossessionStatusValue;
  label: string;
}[] = [
  { value: "READY_TO_MOVE", label: "Ready to Move" },
  { value: "UNDER_CONSTRUCTION", label: "Under Construction" },
  { value: "NEW_LAUNCH", label: "New Launch" },
] as const;

export const INDIAN_METRO_MARKETS = [
  "Bengaluru",
  "Mumbai",
  "Gurugram",
  "Noida",
  "Delhi NCR",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Ahmedabad",
  "Kolkata",
] as const;

/**
 * Static Location Taxonomy for UI Navigation & Autocomplete Fallback
 *
 * ARCHITECTURAL DISCLOSURE (Section 06):
 * This static taxonomy is used strictly for UI navigation and search input
 * autocomplete when the PostgreSQL Location table has not yet been seeded.
 * It never fabricates listing counts or market trends.
 */
export const STATIC_LOCATION_TAXONOMY: readonly LocationSuggestionItem[] = [
  {
    id: "tax-blr-whitefield",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    subLocality: "ITPL Main Road",
    pincode: "560066",
    source: "taxonomy",
  },
  {
    id: "tax-blr-indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Indiranagar",
    subLocality: "100 Feet Road",
    pincode: "560038",
    source: "taxonomy",
  },
  {
    id: "tax-blr-sarjapur",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Sarjapur Road",
    subLocality: "Bellandur Corridor",
    pincode: "560102",
    source: "taxonomy",
  },
  {
    id: "tax-ggn-golfcourse",
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
    subLocality: "Sector 54",
    pincode: "122002",
    source: "taxonomy",
  },
  {
    id: "tax-ggn-dwarka-exp",
    city: "Gurugram",
    state: "Haryana",
    locality: "Dwarka Expressway",
    subLocality: "Sector 102–113",
    pincode: "122017",
    source: "taxonomy",
  },
  {
    id: "tax-mum-powai",
    city: "Mumbai",
    state: "Maharashtra",
    locality: "Powai",
    subLocality: "JVLR Corridor",
    pincode: "400076",
    source: "taxonomy",
  },
  {
    id: "tax-mum-worli",
    city: "Mumbai",
    state: "Maharashtra",
    locality: "Worli",
    subLocality: "Lower Parel Belt",
    pincode: "400018",
    source: "taxonomy",
  },
  {
    id: "tax-hyd-gachibowli",
    city: "Hyderabad",
    state: "Telangana",
    locality: "Gachibowli",
    subLocality: "Financial District",
    pincode: "500032",
    source: "taxonomy",
  },
  {
    id: "tax-hyd-kokapet",
    city: "Hyderabad",
    state: "Telangana",
    locality: "Kokapet",
    subLocality: "Neopolis Layout",
    pincode: "500075",
    source: "taxonomy",
  },
  {
    id: "tax-pun-baner",
    city: "Pune",
    state: "Maharashtra",
    locality: "Baner",
    subLocality: "Balewadi High Street",
    pincode: "411045",
    source: "taxonomy",
  },
  {
    id: "tax-noi-sec150",
    city: "Noida",
    state: "Uttar Pradesh",
    locality: "Sector 150",
    subLocality: "Noida Expressway",
    pincode: "201310",
    source: "taxonomy",
  },
  {
    id: "tax-che-omr",
    city: "Chennai",
    state: "Tamil Nadu",
    locality: "OMR (Old Mahabalipuram Road)",
    subLocality: "Sholinganallur",
    pincode: "600119",
    source: "taxonomy",
  },
] as const;

export interface PropertyCategoryCardItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  iconName:
    | "Building2"
    | "Home"
    | "Castle"
    | "Trees"
    | "LandPlot"
    | "Briefcase"
    | "Store"
    | "Users";
}

/**
 * SECTION 02: Explore By Property Category (8 categories required in Prompt 02)
 */
export const EXPLORE_PROPERTY_CATEGORIES: readonly PropertyCategoryCardItem[] = [
  {
    id: "apartments",
    title: "Apartments",
    subtitle: "Gated multistorey flats & studio residences",
    href: "/search?intent=buy&propertyType=APARTMENT",
    iconName: "Building2",
  },
  {
    id: "independent-houses",
    title: "Independent Houses",
    subtitle: "Standalone residential homes and independent floors",
    href: "/search?intent=buy&propertyType=INDEPENDENT_HOUSE,BUILDER_FLOOR",
    iconName: "Home",
  },
  {
    id: "villas",
    title: "Villas",
    subtitle: "Private row villas & gated community estates",
    href: "/search?intent=buy&propertyType=VILLA",
    iconName: "Castle",
  },
  {
    id: "farmhouses",
    title: "Farmhouses",
    subtitle: "Detached homes with space beyond the city centre",
    href: "/search?intent=buy&propertyType=FARMHOUSE",
    iconName: "Trees",
  },
  {
    id: "residential-plots",
    title: "Residential Plots",
    subtitle: "Plotted developments & freehold land parcels",
    href: "/search?intent=plots&propertyType=RESIDENTIAL_PLOT",
    iconName: "LandPlot",
  },
  {
    id: "commercial-offices",
    title: "Commercial Offices",
    subtitle: "Grade-A office suites & managed workspaces",
    href: "/search?intent=commercial&propertyType=COMMERCIAL_OFFICE",
    iconName: "Briefcase",
  },
  {
    id: "retail-shops",
    title: "Retail Shops",
    subtitle: "High-street storefronts & commercial showrooms",
    href: "/search?intent=commercial&propertyType=RETAIL_SHOP",
    iconName: "Store",
  },
  {
    id: "pg-coliving",
    title: "PG / Co-living",
    subtitle: "Managed paying guest & shared accommodations",
    href: "/search?intent=pg&propertyType=PG_ACCOMMODATION",
    iconName: "Users",
  },
] as const;

export interface PropertyDiscoveryShortcut {
  id: string;
  title: string;
  description: string;
  filterSummary: string;
  href: string;
}

/**
 * SECTION 04: Find Your Ideal Property (6 discovery shortcuts required in Prompt 02)
 */
export const IDEAL_PROPERTY_SHORTCUTS: readonly PropertyDiscoveryShortcut[] = [
  {
    id: "ready-to-move",
    title: "Ready to Move",
    description:
      "Completed residences available for immediate possession without construction wait times.",
    filterSummary: "Possession: Ready to Move",
    href: "/search?intent=buy&status=READY_TO_MOVE",
  },
  {
    id: "under-construction",
    title: "Under Construction",
    description:
      "Upcoming residential towers and phased developments with milestone-linked schedules.",
    filterSummary: "Possession: Under Construction",
    href: "/search?intent=buy&status=UNDER_CONSTRUCTION",
  },
  {
    id: "luxury-homes",
    title: "Luxury Homes",
    description:
      "Large-format residences, penthouses, and villas in established urban micro-markets.",
    filterSummary: "Budget: ₹2.5 Cr+",
    href: "/search?intent=buy&minPrice=25000000",
  },
  {
    id: "budget-homes",
    title: "Budget Homes",
    description:
      "Practical 1, 2 & 3 BHK apartments in connected suburban and metro corridors.",
    filterSummary: "Budget: Up to ₹75 Lakh",
    href: "/search?intent=buy&maxPrice=7500000",
  },
  {
    id: "owner-listed",
    title: "Owner Listed",
    description:
      "Properties published directly by individual homeowners for direct inquiry.",
    filterSummary: "Lister: Direct Owner",
    href: "/search?intent=buy&listedBy=OWNER",
  },
  {
    id: "commercial-investment",
    title: "Commercial Investment",
    description:
      "Office floors, retail units, and warehousing spaces across business districts.",
    filterSummary: "Category: Commercial",
    href: "/search?intent=commercial&propertyType=COMMERCIAL_OFFICE",
  },
] as const;

export interface PopularCityLocationConfig {
  city: string;
  state: string;
  corridorSummary: string;
  href: string;
}

/**
 * SECTION 07: Explore Popular Locations (Configuration-backed navigation grid;
 * never fabricates property counts or popularity rankings)
 */
export const POPULAR_CITY_LOCATIONS: readonly PopularCityLocationConfig[] = [
  {
    city: "Bengaluru",
    state: "Karnataka",
    corridorSummary: "Whitefield, Sarjapur Road, Indiranagar, North Bengaluru",
    href: "/search?intent=buy&city=Bengaluru",
  },
  {
    city: "Mumbai",
    state: "Maharashtra",
    corridorSummary: "Powai, Worli, Andheri West, Thane & Navi Mumbai",
    href: "/search?intent=buy&city=Mumbai",
  },
  {
    city: "Gurugram",
    state: "Haryana",
    corridorSummary: "Golf Course Road, Dwarka Expressway, Southern Peripheral Road",
    href: "/search?intent=buy&city=Gurugram",
  },
  {
    city: "Hyderabad",
    state: "Telangana",
    corridorSummary: "Gachibowli, Kokapet, Kondapur, Financial District",
    href: "/search?intent=buy&city=Hyderabad",
  },
  {
    city: "Pune",
    state: "Maharashtra",
    corridorSummary: "Baner, Hinjewadi, Kharadi, Wakad & Kalyani Nagar",
    href: "/search?intent=buy&city=Pune",
  },
  {
    city: "Noida",
    state: "Uttar Pradesh",
    corridorSummary: "Noida Expressway, Sector 150, Central Noida",
    href: "/search?intent=buy&city=Noida",
  },
  {
    city: "Chennai",
    state: "Tamil Nadu",
    corridorSummary: "OMR IT Corridor, Anna Nagar, Adyar & ECR",
    href: "/search?intent=buy&city=Chennai",
  },
  {
    city: "Ahmedabad",
    state: "Gujarat",
    corridorSummary: "SG Highway, Bopal, Prahlad Nagar & GIFT City Belt",
    href: "/search?intent=buy&city=Ahmedabad",
  },
] as const;
