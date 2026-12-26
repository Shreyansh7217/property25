import type { ListingStatusValue } from "@/validations/property";
import type { PossessionStatusValue } from "@/validations/search";
import type { PropertyMediaSummary, PropertySummary } from "@/types";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyDetailMediaItem extends PropertyMediaSummary {
  mediaType: string;
  sortOrder: number;
  width?: number | null;
  height?: number | null;
  mediaCategory?: string | null;
  floorPlanTitle?: string | null;
  floorPlanAreaSqft?: number | null;
}

export interface CategorizedPropertyMedia {
  photos: PropertyDetailMediaItem[];
  floorPlans: PropertyDetailMediaItem[];
  videos: PropertyDetailMediaItem[];
  virtualTours: PropertyDetailMediaItem[];
  brochures: PropertyDetailMediaItem[];
  photoCategories: string[];
  totalCount: number;
}

export interface PropertyHighlightItem {
  key: string;
  label: string;
  value: string;
  iconKey:
    | "bed"
    | "bath"
    | "area"
    | "floor"
    | "furnishing"
    | "facing"
    | "parking"
    | "age"
    | "possession"
    | "shield"
    | "plot"
    | "office"
    | "pg";
}

export interface PropertyDynamicSpecField {
  key: string;
  label: string;
  displayValue: string;
  unitType?: string | null;
  helpText?: string | null;
}

export interface PropertyDynamicSpecSection {
  sectionName: string;
  fields: PropertyDynamicSpecField[];
}

export interface PropertyAmenityItem {
  id: string;
  code: string;
  name: string;
  category: string;
  iconName?: string | null;
}

export interface PropertyDetailLocation {
  exactAddress?: string | null;
  city: string;
  citySlug?: string | null;
  state: string;
  locality: string;
  localitySlug?: string | null;
  subLocality?: string | null;
  subLocalitySlug?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  hasCoordinates: boolean;
}

export interface PropertyProjectContext {
  id: string;
  slug: string;
  name: string;
  reraRegistrationNo?: string | null;
  possessionStatus: PossessionStatusValue;
  totalTowers?: number | null;
  totalUnits?: number | null;
  isVerified: boolean;
  /** Optional additive fields sourced from the actual Project record when populated. */
  description?: string | null;
  coverImageUrl?: string | null;
  totalAreaAcres?: number | null;
  launchDate?: string | null;
  possessionDate?: string | null;
  priceRangeMin?: number | null;
  priceRangeMax?: number | null;
  bhkConfigs?: number[];
  developerName?: string | null;
  developerSlug?: string | null;
  developerLogoUrl?: string | null;
  developerEstablishedYear?: number | null;
  developerHeadquartersCity?: string | null;
  developerDescription?: string | null;
  developerIsVerified?: boolean;
}

export interface PublicAdvertiserSummary {
  roleType: "OWNER" | "BROKER" | "BUILDER";
  roleLabel: string;
  displayName: string;
  organizationName?: string | null;
  organizationSlug?: string | null;
  organizationDescription?: string | null;
  isBusinessVerified: boolean;
  isOrganizationVerified: boolean;
  verificationBadgeText?: string | null;
  reraRegistrationNo?: string | null;
  headquartersCity?: string | null;
  establishedYear?: number | null;
  activeListingsCount: number;
  logoUrl?: string | null;
}

/**
 * Lightweight truthful locality context derived strictly from active published
 * listings and canonical Locality records (zero fabricated stats or trends).
 */
export interface PropertyLocalityContextSummary {
  localityName: string;
  cityName: string;
  citySlug: string;
  localitySlug: string | null;
  stateName: string;
  district: string | null;
  pincode: string | null;
  editorialIntro: string | null;
  activePropertyCount: number;
  forSaleCount: number;
  forRentCount: number;
  projectsCount: number;
  saleMedianPricePerSqft: number | null;
  saleMinPricePerSqft: number | null;
  saleMaxPricePerSqft: number | null;
  saleAreaBasisLabel: string | null;
  saleSampleCount: number;
  saleConfidenceStatus: "SUFFICIENT_SAMPLE" | "LIMITED_SAMPLE" | "INSUFFICIENT_DATA";
  rentMedianMonthly: number | null;
  rentMinMonthly: number | null;
  rentMaxMonthly: number | null;
  rentSampleCount: number;
  lastUpdatedAt: string | null;
  dataSourceLabel: string;
}

export interface PropertyBreadcrumbItem {
  label: string;
  href?: string;
}

export interface PropertyDetailDto extends Omit<PropertySummary, "location"> {
  requiresPhoneVerification?: boolean;
  /** How much media exists, for a viewer who may not open it yet. */
  lockedMedia?: { photos: number; floorPlans: number; videos: number };
  /** Public centre of the locality or city. Never derived from the listing's own position. */
  areaCentre?: { lat: number; lng: number; label: string; precision: "LOCALITY" | "CITY" } | null;
  description: string;
  status: ListingStatusValue;
  categorySlug?: string | null;
  propertyTypeSlug?: string | null;
  balconies?: number | null;
  fieldSchemaVersion?: number | null;
  expiresAt?: string | null;
  updatedAt: string;
  isPreviewMode: boolean;
  isDemoPreview: boolean;
  location: PropertyDetailLocation;
  project?: PropertyProjectContext | null;
  categorizedMedia: CategorizedPropertyMedia;
  highlights: PropertyHighlightItem[];
  dynamicAttributeSections: PropertyDynamicSpecSection[];
  amenities: PropertyAmenityItem[];
  advertiser: PublicAdvertiserSummary;
  breadcrumbs: PropertyBreadcrumbItem[];
  initialIsSaved: boolean;
}

export interface PropertyDetailCmsBundle {
  config: PropertyDetailConfigPayload;
  faqs: Array<{ question: string; answer: string }>;
  editorialTitle?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}
