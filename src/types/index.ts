import type {
  FacingDirectionValue,
  ListingStatusValue,
} from "@/validations/property";
import type {
  FurnishingStatusValue,
  PossessionStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

export type PlatformRoleType =
  | "GUEST"
  | "BUYER"
  | "TENANT"
  | "OWNER"
  | "BROKER"
  | "ADMIN"
  | "AGENCY_ADMIN"
  | "BUILDER"
  | "BUILDER_STAFF"
  | "SUPPORT_STAFF"
  | "MODERATOR"
  | "SUPER_ADMIN";

export type OrganizationRoleType =
  | "OWNER"
  | "ADMIN"
  | "MANAGER"
  | "AGENT"
  | "STAFF";

export type DatabaseConnectionStatus =
  | "connected"
  | "unconfigured"
  | "unreachable";

export interface PropertyMediaSummary {
  id: string;
  url: string;
  altText: string;
  caption?: string | null;
  isPrimary: boolean;
  /** `url` is a drawing of the property type standing in for a photo that needs a verified account. */
  isIllustration?: boolean;
}

export interface LocationSummary {
  id: string;
  slug: string;
  city: string;
  state: string;
  locality: string;
  subLocality?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  activePropertyCount?: number;
}

export interface LocationSuggestionItem {
  id: string;
  city: string;
  state: string;
  locality: string;
  subLocality?: string | null;
  district?: string | null;
  pincode?: string | null;
  source: "database" | "taxonomy";
  kind?:
    | "STATE"
    | "DISTRICT"
    | "CITY"
    | "SEARCH_REGION"
    | "LOCALITY"
    | "SUB_LOCALITY"
    | "PROJECT"
    | "SOCIETY"
    | "BUILDER"
    | "PROPERTY";
  /** Set on entries that open their own page (builder, society, listing) instead of filling the search. */
  href?: string;
  slug?: string;
  matchedAlias?: string | null;
}

export interface PublicPropertySpecs {
  roadWidthFt?: number;
  workstations?: number;
  cabins?: number;
  pgGender?: string;
  pgSharing?: string;
  foodIncluded?: boolean;
  acAvailable?: boolean;
  wifiAvailable?: boolean;
  ownershipType?: string;
}

export interface PropertySummary {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  transactionType: TransactionTypeValue;
  category?: PropertyCategoryValue;
  categoryName?: string | null;
  propertyType: PropertyTypeValue;
  propertyTypeName?: string | null;
  listingPurposeCode?: string | null;
  status: ListingStatusValue;
  price: number;
  pricePerSqft?: number | null;
  securityDeposit?: number | null;
  maintenanceMonthly?: number | null;
  isPriceNegotiable: boolean;
  bedrooms?: number | null;
  bathrooms?: number | null;
  balconies?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  furnishingStatus?: FurnishingStatusValue | null;
  facing?: FacingDirectionValue | null;
  possessionStatus: PossessionStatusValue;
  availableFrom?: string | null;
  propertyAgeYears?: number | null;
  coveredParkingCount?: number;
  openParkingCount?: number;
  floorNumber?: number | null;
  totalFloors?: number | null;
  projectName?: string | null;
  reraRegistrationNo?: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  isExclusive: boolean;
  createdAt?: string | null;
  publishedAt?: string | null;
  location: LocationSummary;
  media: PropertyMediaSummary[];
  amenities?: Array<{ code: string; name: string }>;
  publicSpecs?: PublicPropertySpecs;
  listerName: string;
  listerType: "OWNER" | "BROKER" | "BUILDER";
  organizationName?: string | null;
  organizationSlug?: string | null;
}

export interface ProjectSummary {
  id: string;
  slug: string;
  name: string;
  builderName: string;
  builderSlug?: string | null;
  reraRegistrationNo?: string | null;
  possessionStatus: PossessionStatusValue;
  possessionDate?: string | null;
  launchDate?: string | null;
  updatedAt?: string | null;
  priceRangeMin?: number | null;
  priceRangeMax?: number | null;
  totalTowers?: number | null;
  totalUnits?: number | null;
  totalAreaAcres?: number | null;
  description?: string | null;
  coverImageUrl?: string | null;
  status?: string;
  isVerified: boolean;
  isFeatured: boolean;
  bhkConfigs?: number[];
  location: LocationSummary;
}

export interface DiscoveryDatasetResult<T> {
  items: T[];
  totalCount: number;
  dbStatus: DatabaseConnectionStatus;
  statusMessage?: string;
}

export * from "./property-detail";
