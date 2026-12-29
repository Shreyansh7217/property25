import { Prisma, type TransactionType } from "@/lib/db/types";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { SearchConflictError, SearchNotFoundError, SearchValidationError } from "@/modules/search/errors";
import { savedSearchFilters, savedSearchUrl } from "@/lib/search/saved-search-url";
import {
  savedSearchCreateSchema,
  savedSearchUpdateSchema,
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

const MAX_SAVED_SEARCHES_PER_USER = 50;

export interface SavedSearchDto {
  id: string;
  name: string;
  transactionType: TransactionType;
  purposeCode: string | null;
  categorySlug: string | null;
  propertyTypeSlug: string | null;
  locationSlug: string | null;
  serializedQuery: string;
  filters: Partial<AdvancedPropertySearchFilters>;
  alertFrequency: string;
  createdAt: string;
  updatedAt: string;
  /** When an alert for this search last went out. */
  lastNotifiedAt?: string | null;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function deriveTransactionType(filters: Partial<AdvancedPropertySearchFilters>): TransactionType {
  if (filters.category === "pg-coliving") return "PG";
  if (filters.category === "land-plots") return "PLOT";
  if (filters.category === "commercial" || filters.purpose === "lease") return "COMMERCIAL";
  if (filters.purpose === "rent") return "RENT";
  return "BUY";
}

/** Two searches are the same when they find the same listings, whatever their order or layout. */
function searchIdentity(filters: Partial<AdvancedPropertySearchFilters>): string {
  return serializeAdvancedSearchUrl({
    ...filters,
    localities: filters.localities ? [...filters.localities].sort() : undefined,
    amenities: filters.amenities ? [...filters.amenities].sort() : undefined,
    sort: undefined,
    view: undefined,
    page: undefined,
    pageSize: undefined,
  });
}

type AuthenticatedActor = AuthorizationActor & { userId: string; isAuthenticated: true };

function requireSignedInUser(actor: AuthorizationActor | null): AuthenticatedActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Please sign in to save and manage property searches.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertFutureModuleAvailable(actor, "Saved Property Searches");
  return actor as AuthenticatedActor;
}

export async function listUserSavedSearches(
  actor: AuthorizationActor | null
): Promise<SavedSearchDto[]> {
  const user = requireSignedInUser(actor);
  if (!isDatabaseConfigured()) return [];

  const rows = await prisma.savedSearch.findMany({
    where: { userId: user.userId, isActive: true },
    orderBy: [{ updatedAt: "desc" }],
    take: MAX_SAVED_SEARCHES_PER_USER,
  });

  return rows.map((row) => {
    const parsedFilters =
      row.filters && typeof row.filters === "object"
        ? (row.filters as Partial<AdvancedPropertySearchFilters>)
        : {};
    const serializedQuery = savedSearchUrl(row.serializedQuery, parsedFilters);
    const isLegacy = Boolean(row.serializedQuery && serializedQuery !== row.serializedQuery);

    return {
      id: row.id,
      name: row.name,
      transactionType: row.transactionType,
      purposeCode: row.purposeCode,
      categorySlug: row.categorySlug,
      propertyTypeSlug: row.propertyTypeSlug,
      locationSlug: row.locationSlug,
      serializedQuery,
      filters: isLegacy ? savedSearchFilters(serializedQuery) : parsedFilters,
      alertFrequency: row.alertFrequency,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      lastNotifiedAt: row.lastNotifiedAt?.toISOString() ?? null,
    };
  });
}

export async function saveUserSearch(
  actor: AuthorizationActor | null,
  rawInput: unknown
): Promise<SavedSearchDto> {
  const user = requireSignedInUser(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to save searches.");
  }

  const input = savedSearchCreateSchema.parse(rawInput);

  const count = await prisma.savedSearch.count({
    where: { userId: user.userId, isActive: true },
  });
  if (count >= MAX_SAVED_SEARCHES_PER_USER) {
    throw new SearchConflictError(
      `You can keep up to ${MAX_SAVED_SEARCHES_PER_USER} active saved searches. Please remove an older one first.`
    );
  }

  const normalizedFilters: Partial<AdvancedPropertySearchFilters> = {
    ...input.filters,
    page: 1,
  };
  const identity = searchIdentity(normalizedFilters);
  const same = (await listUserSavedSearches(actor)).find((row) => searchIdentity(row.filters) === identity);
  if (same) {
    throw new SearchConflictError(`You already saved this search as "${same.name}".`);
  }

  const serializedQuery = serializeAdvancedSearchUrl(normalizedFilters);
  const transactionType = deriveTransactionType(normalizedFilters);
  const locationSlug = normalizedFilters.city || normalizedFilters.region || null;

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.savedSearch.create({
      data: {
        userId: user.userId,
        name: input.name,
        transactionType,
        purposeCode: normalizedFilters.purpose?.toUpperCase() ?? "BUY",
        categorySlug: normalizedFilters.category ?? null,
        propertyTypeSlug: normalizedFilters.type ?? null,
        locationSlug,
        serializedQuery,
        filters: toJson(normalizedFilters),
        alertFrequency: input.alertFrequency,
        isActive: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.userId,
        action: "search.saved.create",
        entityType: "SavedSearch",
        entityId: row.id,
        previousState: Prisma.DbNull,
        nextState: toJson({ name: row.name, serializedQuery }),
      },
    });

    return row;
  });

  return {
    id: created.id,
    name: created.name,
    transactionType: created.transactionType,
    purposeCode: created.purposeCode,
    categorySlug: created.categorySlug,
    propertyTypeSlug: created.propertyTypeSlug,
    locationSlug: created.locationSlug,
    serializedQuery,
    filters: normalizedFilters,
    alertFrequency: created.alertFrequency,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function deleteUserSavedSearch(
  actor: AuthorizationActor | null,
  savedSearchId: string
): Promise<{ deleted: true; id: string }> {
  const user = requireSignedInUser(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to delete saved searches.");
  }

  // Strictly scoped to userId so users can never delete someone else's saved search
  const existing = await prisma.savedSearch.findFirst({
    where: { id: savedSearchId, userId: user.userId },
  });
  if (!existing) {
    throw new SearchNotFoundError("Saved search was not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.savedSearch.delete({ where: { id: existing.id } });
    await tx.auditLog.create({
      data: {
        actorId: user.userId,
        action: "search.saved.delete",
        entityType: "SavedSearch",
        entityId: existing.id,
        previousState: toJson({ name: existing.name }),
        nextState: Prisma.DbNull,
      },
    });
  });

  return { deleted: true, id: existing.id };
}

/**
 * Updates a user's saved search (rename, update validated filters, or change alert frequency).
 * Strictly scoped to `userId` to prevent cross-account IDOR. (BE-07 Phase 16)
 */
export async function updateUserSavedSearch(
  actor: AuthorizationActor | null,
  savedSearchId: string,
  rawInput: unknown
): Promise<SavedSearchDto> {
  const user = requireSignedInUser(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to update saved searches.");
  }

  const input = savedSearchUpdateSchema.parse(rawInput);

  const existing = await prisma.savedSearch.findFirst({
    where: { id: savedSearchId, userId: user.userId, isActive: true },
  });
  if (!existing) {
    throw new SearchNotFoundError("Saved search was not found.");
  }

  const currentFilters =
    existing.filters && typeof existing.filters === "object"
      ? (existing.filters as Partial<AdvancedPropertySearchFilters>)
      : {};
  const nextFilters: Partial<AdvancedPropertySearchFilters> =
    input.filters !== undefined
      ? { ...input.filters, page: 1 }
      : currentFilters;
  const serializedQuery = serializeAdvancedSearchUrl(nextFilters);
  const transactionType = deriveTransactionType(nextFilters);
  const locationSlug = nextFilters.city || nextFilters.region || null;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.savedSearch.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.alertFrequency !== undefined
          ? { alertFrequency: input.alertFrequency }
          : {}),
        ...(input.filters !== undefined
          ? {
              transactionType,
              purposeCode: nextFilters.purpose?.toUpperCase() ?? "BUY",
              categorySlug: nextFilters.category ?? null,
              propertyTypeSlug: nextFilters.type ?? null,
              locationSlug,
              serializedQuery,
              filters: toJson(nextFilters),
            }
          : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.userId,
        action: "search.saved.update",
        entityType: "SavedSearch",
        entityId: row.id,
        previousState: toJson({
          name: existing.name,
          alertFrequency: existing.alertFrequency,
          serializedQuery: existing.serializedQuery,
        }),
        nextState: toJson({
          name: row.name,
          alertFrequency: row.alertFrequency,
          serializedQuery: row.serializedQuery,
        }),
      },
    });

    return row;
  });

  return {
    id: updated.id,
    name: updated.name,
    transactionType: updated.transactionType,
    purposeCode: updated.purposeCode,
    categorySlug: updated.categorySlug,
    propertyTypeSlug: updated.propertyTypeSlug,
    locationSlug: updated.locationSlug,
    serializedQuery: updated.serializedQuery || serializedQuery,
    filters: nextFilters,
    alertFrequency: updated.alertFrequency,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}
