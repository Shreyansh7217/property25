import type {
  DynamicFilterSchemaResponse,
  LocalityIntelligenceResponse,
  MobileBootstrapResponse,
  MobileSessionState,
  NearbyPlacesResponse,
  PropertyEnquiryRequest,
  PropertySearchFilters,
  PropertySearchResult,
  PublicCityRecord,
  PublicDeveloperSummary,
  PublicProjectSummary,
  PublicPropertyDetail,
  PublicPropertySummary,
  StampDutyEstimateResponse,
} from "../contracts/api";
import { mobileApiRequest, type ApiRequestOptions } from "./client";

/**
 * Typed Mobile API Endpoints consuming ONLY the existing Next.js backend.
 * Zero direct MongoDB access; zero duplicated search/project/calculator engines.
 */

export async function fetchMobileBootstrap(opts?: ApiRequestOptions) {
  return mobileApiRequest<MobileBootstrapResponse>("/api/mobile/bootstrap", opts);
}

export async function searchPublishedProperties(
  filters: PropertySearchFilters,
  opts?: ApiRequestOptions
): Promise<PropertySearchResult> {
  const raw = await mobileApiRequest<Record<string, unknown>>("/api/search/properties", {
    ...opts,
    query: {
      q: filters.q,
      city: filters.city,
      locality: filters.locality,
      purpose: filters.purpose,
      category: filters.category,
      type: filters.propertyType,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      bedrooms: filters.bedrooms?.length ? filters.bedrooms.join(",") : undefined,
      minArea: filters.minArea,
      maxArea: filters.maxArea,
      possessionStatus: filters.possessionStatus,
      sort: filters.sort,
      page: filters.page ?? 1,
      pageSize: filters.pageSize ?? 12,
      bbox: filters.bbox,
      lat: filters.lat,
      lng: filters.lng,
      radiusKm: filters.radiusKm,
    },
  });

  const items = Array.isArray(raw.items) ? (raw.items as PublicPropertySummary[]) : [];
  const totalCount = typeof raw.totalCount === "number" ? raw.totalCount : items.length;
  const page = typeof raw.page === "number" ? raw.page : filters.page ?? 1;
  const pageSize = typeof raw.pageSize === "number" ? raw.pageSize : filters.pageSize ?? 12;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items,
    totalCount,
    page,
    pageSize,
    totalPages,
    hasMore: page < totalPages,
    warnings: Array.isArray(raw.warnings) ? (raw.warnings as string[]) : [],
  };
}

export async function fetchDynamicFilterSchema(
  params?: { purpose?: string; category?: string; type?: string },
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<DynamicFilterSchemaResponse>("/api/search/filters", {
    ...opts,
    query: params,
  });
}

export async function fetchPropertyDetailBySlug(slug: string, opts?: ApiRequestOptions) {
  const res = await mobileApiRequest<{ property: PublicPropertyDetail }>(
    `/api/properties/${encodeURIComponent(slug)}`,
    opts
  );
  return res.property;
}

export async function fetchComparableProperties(identifiers: string[], opts?: ApiRequestOptions) {
  const clean = identifiers.slice(0, 4).filter(Boolean);
  return mobileApiRequest<{
    items: PublicPropertySummary[];
    unavailableIdentifiers: string[];
    maxAllowed: number;
  }>("/api/properties/compare", {
    ...opts,
    query: { ids: clean.join(",") },
  });
}

export async function searchPanIndiaCities(
  params?: { q?: string; popularOnly?: boolean; limit?: number },
  opts?: ApiRequestOptions
) {
  const raw = await mobileApiRequest<Record<string, unknown>>("/api/locations/cities", {
    ...opts,
    query: {
      q: params?.q ?? "",
      popularOnly: params?.popularOnly ? "true" : undefined,
      limit: params?.limit ?? 20,
    },
  });
  const items = Array.isArray(raw.items)
    ? (raw.items as PublicCityRecord[])
    : Array.isArray(raw.cities)
      ? (raw.cities as PublicCityRecord[])
      : [];
  return { items, totalCount: typeof raw.totalCount === "number" ? raw.totalCount : items.length };
}

export async function fetchPublicProjects(
  params?: { city?: string; q?: string; reraOnly?: boolean; page?: number; pageSize?: number },
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<{
    items: PublicProjectSummary[];
    totalCount: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
  }>("/api/projects", {
    ...opts,
    query: {
      city: params?.city,
      q: params?.q,
      rera: params?.reraOnly ? "1" : undefined,
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 12,
    },
  });
}

export async function fetchPublicProjectDetail(slug: string, opts?: ApiRequestOptions) {
  return mobileApiRequest<{
    project: PublicProjectSummary;
    linkedProperties: PublicPropertySummary[];
  }>(`/api/projects/${encodeURIComponent(slug)}`, opts);
}

export async function fetchPublicDevelopers(
  params?: { q?: string; city?: string; reraOnly?: boolean },
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<{ items: PublicDeveloperSummary[]; totalCount: number }>(
    "/api/developers",
    {
      ...opts,
      query: {
        q: params?.q,
        city: params?.city,
        rera: params?.reraOnly ? "1" : undefined,
      },
    }
  );
}

export async function fetchPublicDeveloperDetail(slug: string, opts?: ApiRequestOptions) {
  return mobileApiRequest<{
    developer: PublicDeveloperSummary;
    projects: PublicProjectSummary[];
    activeListings: PublicPropertySummary[];
  }>(`/api/developers/${encodeURIComponent(slug)}`, opts);
}

export async function fetchLocalityIntelligence(
  citySlug: string,
  localitySlug: string,
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<LocalityIntelligenceResponse>("/api/localities/intelligence", {
    ...opts,
    query: { city: citySlug, locality: localitySlug },
  });
}

export async function fetchNearbyPlaces(
  params: { lat: number; lng: number; radiusKm?: number },
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<NearbyPlacesResponse>("/api/maps/nearby", {
    ...opts,
    query: {
      lat: params.lat,
      lng: params.lng,
      radiusKm: params.radiusKm ?? 3,
    },
  });
}

export async function estimateStampDutyServer(
  params: {
    stateCode: string;
    propertyCategory: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND";
    buyerCategory: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE";
    transactionValueInr: number;
  },
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<StampDutyEstimateResponse>("/api/calculators/stamp-duty/estimate", {
    ...opts,
    method: "POST",
    body: params,
  });
}

export async function submitMobilePropertyEnquiry(
  payload: PropertyEnquiryRequest,
  bearerToken?: string | null,
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<{
    enquiry?: { id: string; referenceCode?: string };
    deduplicated?: boolean;
    message?: string;
  }>("/api/mobile/enquiries", {
    ...opts,
    method: "POST",
    body: payload,
    bearerToken,
  });
}

export async function mobileLogin(
  credentials: { email: string; password: string },
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<{
    authenticated: boolean;
    sessionToken: string;
    expiresAt: string;
    activeRole: string;
  }>("/api/mobile/auth/login", {
    ...opts,
    method: "POST",
    body: { ...credentials, rememberMe: true },
  });
}

export async function fetchMobileSession(bearerToken: string | null, opts?: ApiRequestOptions) {
  return mobileApiRequest<MobileSessionState>("/api/mobile/auth/session", {
    ...opts,
    bearerToken,
  });
}

export async function mobileLogout(
  bearerToken: string | null,
  deviceInstallationId?: string | null,
  opts?: ApiRequestOptions
) {
  return mobileApiRequest<{ revoked: boolean; deviceRevoked: boolean }>(
    "/api/mobile/auth/logout",
    {
      ...opts,
      method: "POST",
      bearerToken,
      body: deviceInstallationId ? { deviceInstallationId } : {},
    }
  );
}
