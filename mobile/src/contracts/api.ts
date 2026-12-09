/**
 * Client-safe shared TypeScript contracts for property25 Mobile (BE-14 Phase 08).
 * Strictly models sanitized public API payloads — never imports Mongoose or server internals.
 */

export type ListingPurposeCode = "BUY" | "RENT" | "LEASE" | "PG";

export interface PublicLocationRef {
  id?: string;
  slug?: string;
  city: string;
  state: string;
  locality: string;
  subLocality?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface MediaAssetDto {
  id?: string;
  url: string;
  thumbnailUrl?: string | null;
  altText?: string | null;
  mediaType?: string;
  isPrimary?: boolean;
}

export interface PublicPropertySummary {
  id: string;
  slug: string;
  referenceCode?: string | null;
  title: string;
  transactionType: string;
  listingPurposeCode?: string | null;
  category: string;
  propertyType: string;
  price: number;
  priceUnit?: string | null;
  pricePerSqft?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  balconies?: number | null;
  furnishingStatus?: string | null;
  possessionStatus?: string | null;
  coverImageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isApproximateLocation?: boolean;
  projectName?: string | null;
  projectSlug?: string | null;
  societyName?: string | null;
  location: PublicLocationRef;
  publishedAt?: string | null;
}

export interface PublicPropertyDetail extends PublicPropertySummary {
  description?: string | null;
  amenities?: Array<{ id?: string; name: string; category?: string | null }>;
  gallery?: MediaAssetDto[];
  media?: MediaAssetDto[];
  reraRegistrationNo?: string | null;
  facing?: string | null;
  floorNumber?: number | null;
  totalFloors?: number | null;
  parkingCount?: number | null;
  ageOfProperty?: string | null;
  postedByRole?: string | null;
  coordinatePrivacyNote?: string | null;
}

export interface PropertySearchFilters {
  q?: string;
  city?: string;
  locality?: string;
  purpose?: ListingPurposeCode | string;
  category?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number[];
  minArea?: number;
  maxArea?: number;
  possessionStatus?: string;
  sort?: "RELEVANCE" | "NEWEST" | "PRICE_ASC" | "PRICE_DESC";
  page?: number;
  pageSize?: number;
  // Optional geospatial bbox: [westLng, southLat, eastLng, northLat]
  bbox?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export interface PropertySearchResult {
  items: PublicPropertySummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore?: boolean;
  warnings?: string[];
}

export interface DynamicFilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface DynamicFilterField {
  key: string;
  label: string;
  fieldType: string;
  options?: DynamicFilterOption[];
  min?: number | null;
  max?: number | null;
}

export interface DynamicFilterSchemaResponse {
  purposes?: DynamicFilterOption[];
  categories?: DynamicFilterOption[];
  propertyTypes?: DynamicFilterOption[];
  dynamicFields?: DynamicFilterField[];
}

export interface PublicCityRecord {
  id: string;
  name: string;
  slug: string;
  stateName?: string;
  stateCode?: string;
  districtName?: string | null;
  isPopular?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export interface PublicProjectSummary {
  id: string;
  slug: string;
  name: string;
  builderName: string;
  builderSlug?: string | null;
  reraRegistrationNo?: string | null;
  possessionStatus?: string | null;
  possessionDate?: string | null;
  priceRangeMin?: number | null;
  priceRangeMax?: number | null;
  totalTowers?: number | null;
  totalUnits?: number | null;
  totalAreaAcres?: number | null;
  description?: string | null;
  coverImageUrl?: string | null;
  status: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  bhkConfigs: number[];
  location: PublicLocationRef;
}

export interface PublicDeveloperSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  website?: string | null;
  city?: string | null;
  activeProjectCount?: number;
  reraRegisteredProjectsCount?: number;
  isVerified?: boolean;
}

export interface LocalityIntelligenceResponse {
  mode: "locality";
  city: { name: string; slug: string };
  locality: { id: string; name: string; slug: string; pincode?: string | null };
  market: {
    activeListingCount: number;
    avgPricePerSqft: number | null;
    medianAskingPrice: number | null;
    disclosure?: string | null;
  };
  projectsCount: number;
  pois?: Array<{
    id: string;
    name: string;
    category: string;
    distanceKm: number | null;
    sourceAttribution?: string | null;
  }>;
}

export interface NearbyPlacesResponse {
  providerConfigured: boolean;
  providerStatus: string;
  sourceNotice: string;
  items: Array<{
    id: string;
    name: string;
    category: string;
    subCategory?: string | null;
    addressLabel?: string | null;
    distanceKm: number | null;
    latitude: number;
    longitude: number;
    sourceAttribution?: string | null;
  }>;
}

export interface StampDutyEstimateResponse {
  ok: boolean;
  ruleSourceMode?: string;
  errorCode?: string;
  message?: string;
  estimate?: {
    stateName: string;
    effectivePropertyValueInr: number;
    stampDutyRatePct: number;
    stampDutyInr: number;
    registrationFeeInr: number;
    totalStatutoryChargesInr: number;
    sourceAttribution?: string | null;
    disclaimer?: string | null;
  };
}

export interface PropertyEnquiryRequest {
  propertyId?: string;
  projectId?: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  consentAccepted: boolean;
}

export interface MobileBootstrapResponse {
  brandName: string;
  apiVersion: string;
  minSupportedAppVersion: string;
  recommendedAppVersion: string;
  publicLaunchMode: boolean;
  generatedAtIso: string;
  capabilities: {
    guestDiscovery: boolean;
    propertySearch: boolean;
    dynamicFilters: boolean;
    propertyDetail: boolean;
    propertyComparison: boolean;
    maxCompareItems: number;
    interactiveMap: boolean;
    projectsDirectory: boolean;
    developersDirectory: boolean;
    localityIntelligence: boolean;
    financialCalculators: boolean;
    publicPropertyEnquiry: boolean;
    customerAuthUnlocked: boolean;
    buyerDashboard: boolean;
    tenantDashboard: boolean;
    ownerDashboard: boolean;
    brokerDashboard: boolean;
    builderDashboard: boolean;
    savedProperties: boolean;
    savedSearches: boolean;
    paymentsAndSubscriptions: boolean;
    whatsappAutomation: boolean;
    aiChatbot: boolean;
    aiPropertyMatching: boolean;
    pushDeliveryLive: boolean;
  };
  deepLinks: {
    scheme: string;
    allowedPublicPaths: string[];
    universalLinksConfigured: boolean;
    androidAppLinksConfigured: boolean;
  };
  mapProvider: {
    providerType: string;
    approximateCoordinatesOnly: boolean;
    privacyNotice: string;
  };
}

export interface MobileSessionState {
  isAuthenticated: boolean;
  userId: string | null;
  activeRole: string | null;
  roles: string[];
  publicLaunchMode: boolean;
}
