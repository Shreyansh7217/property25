import type { AdvancedPropertySearchFilters } from "../../validations/search-config";

export interface DefaultSearchPresetSeedItem {
  slug: string;
  label: string;
  description: string | null;
  purposeCode: "BUY" | "RENT" | "LEASE";
  categorySlug: string | null;
  propertyTypeSlug: string | null;
  citySlug: string | null;
  icon: string | null;
  filterParams: Partial<AdvancedPropertySearchFilters>;
  displayOrder: number;
}

export const DEFAULT_SEARCH_PRESETS: DefaultSearchPresetSeedItem[] = [
  {
    slug: "2-bhk-apartments",
    label: "2 BHK Apartments",
    description: "Ready and upcoming 2 BHK flats in residential communities",
    purposeCode: "BUY",
    categorySlug: "residential",
    propertyTypeSlug: "apartment",
    citySlug: null,
    icon: "Building2",
    filterParams: { purpose: "buy", category: "residential", type: "apartment", bhk: [2] },
    displayOrder: 10,
  },
  {
    slug: "3-bhk-apartments",
    label: "3 BHK Homes",
    description: "Spacious family apartments with lifestyle amenities",
    purposeCode: "BUY",
    categorySlug: "residential",
    propertyTypeSlug: "apartment",
    citySlug: null,
    icon: "Building",
    filterParams: { purpose: "buy", category: "residential", type: "apartment", bhk: [3] },
    displayOrder: 20,
  },
  {
    slug: "ready-to-move-homes",
    label: "Ready to Move",
    description: "Completed residential properties ready for immediate handover",
    purposeCode: "BUY",
    categorySlug: "residential",
    propertyTypeSlug: null,
    citySlug: null,
    icon: "CheckCircle2",
    filterParams: { purpose: "buy", category: "residential", possession: ["READY_TO_MOVE"] },
    displayOrder: 30,
  },
  {
    slug: "furnished-rentals",
    label: "Furnished Rentals",
    description: "Move-in ready furnished and semi-furnished rental homes",
    purposeCode: "RENT",
    categorySlug: "residential",
    propertyTypeSlug: null,
    citySlug: null,
    icon: "Sofa",
    filterParams: {
      purpose: "rent",
      category: "residential",
      furnishing: ["FULLY_FURNISHED", "SEMI_FURNISHED"],
    },
    displayOrder: 40,
  },
  {
    slug: "owner-listed-homes",
    label: "Owner Listed",
    description: "Properties listed directly by verified individual owners",
    purposeCode: "BUY",
    categorySlug: "residential",
    propertyTypeSlug: null,
    citySlug: null,
    icon: "UserCheck",
    filterParams: { purpose: "buy", category: "residential", postedBy: ["OWNER"] },
    displayOrder: 50,
  },
  {
    slug: "pg-with-meals",
    label: "PG with Meals",
    description: "Managed paying guest accommodations with dining & Wi-Fi",
    purposeCode: "RENT",
    categorySlug: "pg-coliving",
    propertyTypeSlug: null,
    citySlug: null,
    icon: "BedDouble",
    filterParams: {
      purpose: "rent",
      category: "pg-coliving",
      foodIncluded: true,
      wifiAvailable: true,
    },
    displayOrder: 60,
  },
  {
    slug: "commercial-office-spaces",
    label: "Office Spaces",
    description: "Grade-A commercial offices and business suites for lease",
    purposeCode: "LEASE",
    categorySlug: "commercial",
    propertyTypeSlug: "office-space",
    citySlug: null,
    icon: "Briefcase",
    filterParams: {
      purpose: "lease",
      category: "commercial",
      type: "office-space",
    },
    displayOrder: 70,
  },
  {
    slug: "residential-plots",
    label: "Residential Plots",
    description: "Freehold approved land parcels across prime urban corridors",
    purposeCode: "BUY",
    categorySlug: "land-plots",
    propertyTypeSlug: "residential-plot",
    citySlug: null,
    icon: "LandPlot",
    filterParams: {
      purpose: "buy",
      category: "land-plots",
      type: "residential-plot",
    },
    displayOrder: 80,
  },
];
