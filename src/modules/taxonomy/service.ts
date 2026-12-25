import { Prisma, type TaxonomyStatus } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import {
  resolvePropertyFieldRecords,
  detectFieldConditionCycle,
  type ResolvedPropertyField,
} from "./field-engine";
import {
  categoryInputSchema,
  categoryUpdateSchema,
  listingPurposeUpdateSchema,
  propertyFieldDefinitionInputSchema,
  propertyFieldDefinitionUpdateSchema,
  propertyTypeInputSchema,
  propertyTypeUpdateSchema,
  savePropertyTypeFieldConfigSchema,
  taxonomyReorderSchema,
  type ListingPurposeCodeValue,
  type TaxonomyStatusValue,
} from "@/validations/taxonomy";
import type { DatabaseConnectionStatus } from "@/types";
import type { PropertyCategoryValue, PropertyTypeValue } from "@/validations/search";

export class TaxonomyConflictError extends Error {
  readonly code = "TAXONOMY_CONFLICT";
  constructor(message: string) {
    super(message);
    this.name = "TaxonomyConflictError";
  }
}

export class TaxonomyNotFoundError extends Error {
  readonly code = "TAXONOMY_NOT_FOUND";
  constructor(message = "Taxonomy record was not found.") {
    super(message);
    this.name = "TaxonomyNotFoundError";
  }
}

export class TaxonomyValidationError extends Error {
  readonly code = "TAXONOMY_VALIDATION_ERROR";
  constructor(message: string) {
    super(message);
    this.name = "TaxonomyValidationError";
  }
}

export interface PublicListingPurposeDto {
  id: string;
  code: ListingPurposeCodeValue;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isDefault?: boolean;
}

export interface PublicPropertyTypeDto {
  id: string;
  categoryId: string;
  categoryCode: string;
  categorySlug: string;
  categoryName: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  legacyPropertyType: PropertyTypeValue | null;
  supportsNewProjects: boolean;
  schemaVersion: number;
  displayOrder: number;
  contextCategoryCodes: string[];
  allowedPurposes: PublicListingPurposeDto[];
}

export interface PublicCategoryDto {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  legacyCategory: PropertyCategoryValue | null;
  supportsNewProjects: boolean;
  displayOrder: number;
  allowedPurposes: PublicListingPurposeDto[];
  propertyTypeCount: number;
  propertyTypes?: PublicPropertyTypeDto[];
}

export interface TaxonomyDatasetResult<T> {
  items: T[];
  totalCount: number;
  dbStatus: DatabaseConnectionStatus;
  statusMessage?: string;
}

export interface PropertyFieldSchemaResult {
  propertyType: PublicPropertyTypeDto | null;
  eligiblePurposes: PublicListingPurposeDto[];
  selectedPurpose: ListingPurposeCodeValue | null;
  isPurposeAllowed: boolean;
  fields: ResolvedPropertyField[];
  schemaVersion: number;
  dbStatus: DatabaseConnectionStatus;
  statusMessage?: string;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

async function writeTaxonomyAudit(
  tx: Prisma.TransactionClient,
  actor: AuthorizationActor,
  action: string,
  entityType: string,
  entityId: string,
  previousState: unknown,
  nextState: unknown
) {
  await tx.auditLog.create({
    data: {
      actorId: actor.userId,
      action,
      entityType,
      entityId,
      previousState: previousState === null ? Prisma.DbNull : toJson(previousState),
      nextState: nextState === null ? Prisma.DbNull : toJson(nextState),
    },
  });
}

function mapPurpose(
  row: {
    id: string;
    code: string;
    name: string;
    slug: string;
    description: string | null;
    displayOrder: number;
  },
  isDefault?: boolean
): PublicListingPurposeDto {
  return {
    id: row.id,
    code: row.code as ListingPurposeCodeValue,
    name: row.name,
    slug: row.slug,
    description: row.description,
    displayOrder: row.displayOrder,
    ...(isDefault !== undefined ? { isDefault } : {}),
  };
}

// ===========================================================================
// PUBLIC READ SERVICES (Prompt 5 Discovery & Prompt 6 Search Readiness)
// ===========================================================================

export async function getActiveCategories(options?: {
  purposeCode?: ListingPurposeCodeValue;
  includeTypes?: boolean;
}): Promise<TaxonomyDatasetResult<PublicCategoryDto>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const rows = await prisma.propertyCategoryDefinition.findMany({
      where: {
        status: "ACTIVE",
        isVisible: true,
        ...(options?.purposeCode
          ? {
              allowedPurposes: {
                some: {
                  enabled: true,
                  purpose: { code: options.purposeCode, enabled: true },
                },
              },
            }
          : {}),
      },
      include: {
        imageAsset: { select: { publicUrl: true } },
        allowedPurposes: {
          where: { enabled: true, purpose: { enabled: true } },
          include: { purpose: true },
          orderBy: [{ displayOrder: "asc" }],
        },
        _count: {
          select: {
            propertyTypes: { where: { status: "ACTIVE", isVisible: true } },
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });

    const typesByCategory = new Map<string, PublicPropertyTypeDto[]>();
    if (options?.includeTypes && rows.length > 0) {
      const allTypes = await getPropertyTypes(undefined, {
        purposeCode: options.purposeCode,
      });
      for (const typeItem of allTypes.items) {
        const list = typesByCategory.get(typeItem.categoryCode) ?? [];
        list.push(typeItem);
        typesByCategory.set(typeItem.categoryCode, list);
        for (const ctxCode of typeItem.contextCategoryCodes) {
          const ctxList = typesByCategory.get(ctxCode) ?? [];
          ctxList.push(typeItem);
          typesByCategory.set(ctxCode, ctxList);
        }
      }
    }

    const items: PublicCategoryDto[] = rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      slug: row.slug,
      description: row.description,
      icon: row.icon,
      imageUrl: row.imageAsset?.publicUrl ?? row.imageUrl ?? null,
      legacyCategory: row.legacyCategory,
      supportsNewProjects: row.supportsNewProjects,
      displayOrder: row.displayOrder,
      allowedPurposes: row.allowedPurposes.map((ap) =>
        mapPurpose(ap.purpose, ap.isDefault)
      ),
      propertyTypeCount: row._count.propertyTypes,
      ...(options?.includeTypes
        ? { propertyTypes: typesByCategory.get(row.code) ?? [] }
        : {}),
    }));

    return {
      items,
      totalCount: items.length,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

export async function getPropertyTypes(
  categoryIdentifier?: string,
  options?: {
    purposeCode?: ListingPurposeCodeValue;
  }
): Promise<TaxonomyDatasetResult<PublicPropertyTypeDto>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    let matchedCategoryId: string | null = null;
    if (categoryIdentifier?.trim()) {
      const cat = await prisma.propertyCategoryDefinition.findFirst({
        where: {
          status: "ACTIVE",
          isVisible: true,
          OR: [
            { id: categoryIdentifier.trim() },
            { slug: categoryIdentifier.trim().toLowerCase() },
            { code: categoryIdentifier.trim().toUpperCase() },
          ],
        },
        select: { id: true },
      });
      if (!cat) {
        return {
          items: [],
          totalCount: 0,
          dbStatus: "connected",
        };
      }
      matchedCategoryId = cat.id;
    }

    const where: Prisma.PropertyTypeDefinitionWhereInput = {
      status: "ACTIVE",
      isVisible: true,
      category: { status: "ACTIVE", isVisible: true },
      ...(matchedCategoryId
        ? {
            OR: [
              { categoryId: matchedCategoryId },
              {
                displayContexts: {
                  some: {
                    categoryId: matchedCategoryId,
                    category: { status: "ACTIVE", isVisible: true },
                  },
                },
              },
            ],
          }
        : {}),
      ...(options?.purposeCode
        ? {
            purposes: {
              some: {
                enabled: true,
                purpose: { code: options.purposeCode, enabled: true },
              },
            },
          }
        : {}),
    };

    const rows = await prisma.propertyTypeDefinition.findMany({
      where,
      include: {
        category: { select: { id: true, code: true, slug: true, name: true } },
        imageAsset: { select: { publicUrl: true } },
        displayContexts: {
          include: {
            category: { select: { code: true, status: true, isVisible: true } },
          },
          orderBy: { displayOrder: "asc" },
        },
        purposes: {
          where: { enabled: true, purpose: { enabled: true } },
          include: { purpose: true },
          orderBy: { displayOrder: "asc" },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });

    const items: PublicPropertyTypeDto[] = rows.map((row) => ({
      id: row.id,
      categoryId: row.categoryId,
      categoryCode: row.category.code,
      categorySlug: row.category.slug,
      categoryName: row.category.name,
      code: row.code,
      name: row.name,
      slug: row.slug,
      description: row.description,
      icon: row.icon,
      imageUrl: row.imageAsset?.publicUrl ?? row.imageUrl ?? null,
      legacyPropertyType: row.legacyPropertyType,
      supportsNewProjects: row.supportsNewProjects,
      schemaVersion: row.schemaVersion,
      displayOrder: row.displayOrder,
      contextCategoryCodes: row.displayContexts
        .filter((ctx) => ctx.category.status === "ACTIVE" && ctx.category.isVisible)
        .map((ctx) => ctx.category.code),
      allowedPurposes: row.purposes.map((tp) =>
        mapPurpose(tp.purpose, tp.isDefault)
      ),
    }));

    return {
      items,
      totalCount: items.length,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

export async function getAllowedPurposes(
  propertyTypeIdentifier?: string
): Promise<TaxonomyDatasetResult<PublicListingPurposeDto>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    if (propertyTypeIdentifier?.trim()) {
      const token = propertyTypeIdentifier.trim();
      const typeRow = await prisma.propertyTypeDefinition.findFirst({
        where: {
          status: "ACTIVE",
          isVisible: true,
          category: { status: "ACTIVE", isVisible: true },
          OR: [
            { id: token },
            { slug: token.toLowerCase() },
            { code: token.toUpperCase() },
          ],
        },
        include: {
          purposes: {
            where: { enabled: true, purpose: { enabled: true } },
            include: { purpose: true },
            orderBy: { displayOrder: "asc" },
          },
        },
      });

      if (!typeRow) {
        return { items: [], totalCount: 0, dbStatus: "connected" };
      }

      const items = typeRow.purposes.map((tp) =>
        mapPurpose(tp.purpose, tp.isDefault)
      );
      return { items, totalCount: items.length, dbStatus: "connected" };
    }

    const rows = await prisma.listingPurpose.findMany({
      where: { enabled: true },
      orderBy: { displayOrder: "asc" },
    });
    const items = rows.map((row) => mapPurpose(row));
    return { items, totalCount: items.length, dbStatus: "connected" };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

const FIELD_SCHEMA_CACHE_TTL_MS = 60_000;
const propertyTypeRowCache = new Map<
  string,
  { row: unknown; expiresAt: number }
>();

export function clearPropertyFieldSchemaCache(): void {
  propertyTypeRowCache.clear();
}

export async function getPropertyFieldSchema(
  propertyTypeIdentifier: string,
  listingPurpose?: ListingPurposeCodeValue,
  currentValues?: Record<string, unknown>,
  options?: { includeInactive?: boolean }
): Promise<PropertyFieldSchemaResult> {
  if (!isDatabaseConfigured()) {
    return {
      propertyType: null,
      eligiblePurposes: [],
      selectedPurpose: listingPurpose ?? null,
      isPurposeAllowed: false,
      fields: [],
      schemaVersion: 1,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const token = propertyTypeIdentifier.trim();
    const canUseCache =
      process.env.NODE_ENV !== "test" && !options?.includeInactive;
    const cacheKey = token.toLowerCase();
    const cached = canUseCache ? propertyTypeRowCache.get(cacheKey) : undefined;

    const loadTypeRow = () =>
      prisma.propertyTypeDefinition.findFirst({
        where: {
          ...(options?.includeInactive ? {} : { status: "ACTIVE", isVisible: true, category: { status: "ACTIVE", isVisible: true } }),
          OR: [
            { id: token },
            { slug: token.toLowerCase() },
            { code: token.toUpperCase() },
          ],
        },
        include: {
          category: { select: { id: true, code: true, slug: true, name: true } },
          imageAsset: { select: { publicUrl: true } },
          displayContexts: {
            include: { category: { select: { code: true } } },
          },
          purposes: {
            where: { enabled: true, purpose: { enabled: true } },
            include: { purpose: true },
            orderBy: { displayOrder: "asc" },
          },
          fields: {
            include: {
              fieldDefinition: {
                include: {
                  options: {
                    orderBy: { displayOrder: "asc" },
                  },
                },
              },
            },
            orderBy: { displayOrder: "asc" },
          },
        },
      });

    const typeRow =
      cached && cached.expiresAt > Date.now()
        ? (cached.row as Awaited<ReturnType<typeof loadTypeRow>>)
        : await loadTypeRow();

    if (canUseCache && (!cached || cached.expiresAt <= Date.now())) {
      propertyTypeRowCache.set(cacheKey, {
        row: typeRow,
        expiresAt: Date.now() + FIELD_SCHEMA_CACHE_TTL_MS,
      });
    }

    if (!typeRow) {
      return {
        propertyType: null,
        eligiblePurposes: [],
        selectedPurpose: listingPurpose ?? null,
        isPurposeAllowed: false,
        fields: [],
        schemaVersion: 1,
        dbStatus: "connected",
      };
    }

    const eligiblePurposes = typeRow.purposes.map((tp) =>
      mapPurpose(tp.purpose, tp.isDefault)
    );
    const defaultPurpose =
      eligiblePurposes.find((p) => p.isDefault)?.code ??
      eligiblePurposes[0]?.code ??
      null;
    const effectivePurpose = listingPurpose ?? defaultPurpose;
    const isPurposeAllowed =
      effectivePurpose !== null &&
      eligiblePurposes.some((p) => p.code === effectivePurpose);

    const resolvedFields = isPurposeAllowed
      ? resolvePropertyFieldRecords(typeRow.fields, {
          purpose: effectivePurpose,
          values: currentValues,
          includeHidden: options?.includeInactive,
        })
      : [];

    const dto: PublicPropertyTypeDto = {
      id: typeRow.id,
      categoryId: typeRow.categoryId,
      categoryCode: typeRow.category.code,
      categorySlug: typeRow.category.slug,
      categoryName: typeRow.category.name,
      code: typeRow.code,
      name: typeRow.name,
      slug: typeRow.slug,
      description: typeRow.description,
      icon: typeRow.icon,
      imageUrl: typeRow.imageAsset?.publicUrl ?? typeRow.imageUrl ?? null,
      legacyPropertyType: typeRow.legacyPropertyType,
      supportsNewProjects: typeRow.supportsNewProjects,
      schemaVersion: typeRow.schemaVersion,
      displayOrder: typeRow.displayOrder,
      contextCategoryCodes: typeRow.displayContexts.map((c) => c.category.code),
      allowedPurposes: eligiblePurposes,
    };

    return {
      propertyType: dto,
      eligiblePurposes,
      selectedPurpose: effectivePurpose,
      isPurposeAllowed,
      fields: resolvedFields,
      schemaVersion: typeRow.schemaVersion,
      dbStatus: "connected",
    };
  } catch {
    return {
      propertyType: null,
      eligiblePurposes: [],
      selectedPurpose: listingPurpose ?? null,
      isPurposeAllowed: false,
      fields: [],
      schemaVersion: 1,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

export const getPropertyFields = getPropertyFieldSchema;

// ===========================================================================
// ADMIN SERVICES (Protected by admin:manage_taxonomy + AuditLog)
// ===========================================================================

export async function listAdminCategories(
  actor: AuthorizationActor,
  params?: { query?: string; status?: TaxonomyStatusValue | "ALL"; page?: number; pageSize?: number }
) {
  assertPermission(actor, "admin:manage_taxonomy");
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize: 25 };
  }

  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 50));
  const q = params?.query?.trim();
  const statusFilter =
    params?.status && params.status !== "ALL"
      ? (params.status as TaxonomyStatus)
      : undefined;

  const where: Prisma.PropertyCategoryDefinitionWhereInput = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { code: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.propertyCategoryDefinition.findMany({
      where,
      include: {
        imageAsset: { select: { id: true, publicUrl: true, originalName: true } },
        allowedPurposes: {
          where: { enabled: true },
          include: { purpose: true },
          orderBy: { displayOrder: "asc" },
        },
        _count: {
          select: {
            propertyTypes: true,
            contextTypes: true,
            properties: true,
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.propertyCategoryDefinition.count({ where }),
  ]);

  return { items, total, page, pageSize };
}

export async function createAdminCategory(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = categoryInputSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.propertyCategoryDefinition.findFirst({
      where: { OR: [{ code: valid.code }, { slug: valid.slug }] },
      select: { code: true, slug: true },
    });
    if (existing) {
      throw new TaxonomyConflictError(
        existing.code === valid.code
          ? `Category code "${valid.code}" already exists.`
          : `Category slug "${valid.slug}" already exists.`
      );
    }

    const purposes = await tx.listingPurpose.findMany({
      where: { code: { in: valid.allowedPurposeCodes } },
    });
    if (purposes.length !== valid.allowedPurposeCodes.length) {
      throw new TaxonomyValidationError("One or more listing purpose codes do not exist.");
    }

    const created = await tx.propertyCategoryDefinition.create({
      data: {
        code: valid.code,
        name: valid.name,
        slug: valid.slug,
        description: valid.description ?? null,
        icon: valid.icon ?? null,
        imageAssetId: valid.imageAssetId ?? null,
        imageUrl: valid.imageUrl ?? null,
        legacyCategory: valid.legacyCategory ?? null,
        supportsNewProjects: valid.supportsNewProjects,
        displayOrder: valid.displayOrder,
        status: valid.status,
        isVisible: valid.isVisible,
        allowedPurposes: {
          create: valid.allowedPurposeCodes.map((purposeCode, index) => {
            const p = purposes.find((item) => item.code === purposeCode)!;
            return {
              purposeId: p.id,
              isDefault: index === 0,
              enabled: true,
              displayOrder: index,
            };
          }),
        },
      },
      include: {
        allowedPurposes: { include: { purpose: true } },
        _count: { select: { propertyTypes: true, properties: true } },
      },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.category.create",
      "PropertyCategoryDefinition",
      created.id,
      null,
      {
        code: created.code,
        name: created.name,
        slug: created.slug,
        status: created.status,
      }
    );

    return created;
  });
}

export async function updateAdminCategory(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = categoryUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const current = await tx.propertyCategoryDefinition.findUnique({
      where: { id },
      include: { allowedPurposes: { include: { purpose: true } } },
    });
    if (!current) {
      throw new TaxonomyNotFoundError("Property category was not found.");
    }

    if (valid.slug && valid.slug !== current.slug) {
      const conflict = await tx.propertyCategoryDefinition.findFirst({
        where: { slug: valid.slug, id: { not: id } },
        select: { id: true },
      });
      if (conflict) {
        throw new TaxonomyConflictError(`Category slug "${valid.slug}" already exists.`);
      }
    }

    if (valid.allowedPurposeCodes) {
      const purposes = await tx.listingPurpose.findMany({
        where: { code: { in: valid.allowedPurposeCodes } },
      });
      if (purposes.length !== valid.allowedPurposeCodes.length) {
        throw new TaxonomyValidationError("One or more listing purpose codes are invalid.");
      }
      await tx.propertyCategoryPurpose.deleteMany({ where: { categoryId: id } });
      await tx.propertyCategoryPurpose.createMany({
        data: valid.allowedPurposeCodes.map((purposeCode, index) => {
          const p = purposes.find((item) => item.code === purposeCode)!;
          return {
            categoryId: id,
            purposeId: p.id,
            isDefault: index === 0,
            enabled: true,
            displayOrder: index,
          };
        }),
      });
    }

    const updated = await tx.propertyCategoryDefinition.update({
      where: { id },
      data: {
        ...(valid.name !== undefined ? { name: valid.name } : {}),
        ...(valid.slug !== undefined ? { slug: valid.slug } : {}),
        ...(valid.description !== undefined ? { description: valid.description } : {}),
        ...(valid.icon !== undefined ? { icon: valid.icon } : {}),
        ...(valid.imageAssetId !== undefined ? { imageAssetId: valid.imageAssetId } : {}),
        ...(valid.imageUrl !== undefined ? { imageUrl: valid.imageUrl } : {}),
        ...(valid.legacyCategory !== undefined ? { legacyCategory: valid.legacyCategory } : {}),
        ...(valid.supportsNewProjects !== undefined
          ? { supportsNewProjects: valid.supportsNewProjects }
          : {}),
        ...(valid.displayOrder !== undefined ? { displayOrder: valid.displayOrder } : {}),
        ...(valid.status !== undefined ? { status: valid.status } : {}),
        ...(valid.isVisible !== undefined ? { isVisible: valid.isVisible } : {}),
      },
      include: {
        allowedPurposes: { include: { purpose: true } },
        _count: { select: { propertyTypes: true, properties: true } },
      },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.category.update",
      "PropertyCategoryDefinition",
      id,
      { name: current.name, slug: current.slug, status: current.status, isVisible: current.isVisible },
      { name: updated.name, slug: updated.slug, status: updated.status, isVisible: updated.isVisible }
    );

    return updated;
  });
}

export async function reorderAdminCategories(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = taxonomyReorderSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    for (const item of valid.items) {
      await tx.propertyCategoryDefinition.updateMany({
        where: { id: item.id },
        data: { displayOrder: item.displayOrder },
      });
    }
    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.category.reorder",
      "PropertyCategoryDefinition",
      "batch",
      null,
      valid.items
    );
    return { updatedCount: valid.items.length };
  });
}

export async function archiveOrDeleteAdminCategory(
  actor: AuthorizationActor,
  id: string,
  mode: "ARCHIVE" | "DELETE" = "ARCHIVE"
) {
  assertPermission(actor, "admin:manage_taxonomy");

  return prisma.$transaction(async (tx) => {
    const current = await tx.propertyCategoryDefinition.findUnique({
      where: { id },
      include: {
        _count: {
          select: { propertyTypes: true, properties: true, contextTypes: true },
        },
      },
    });
    if (!current) throw new TaxonomyNotFoundError("Property category was not found.");

    if (mode === "DELETE") {
      if (
        current._count.propertyTypes > 0 ||
        current._count.properties > 0 ||
        current._count.contextTypes > 0
      ) {
        throw new TaxonomyConflictError(
          "Cannot delete category because property types or listings reference it. Archive or disable it instead."
        );
      }
      await tx.propertyCategoryDefinition.delete({ where: { id } });
      await writeTaxonomyAudit(
        tx,
        actor,
        "taxonomy.category.delete",
        "PropertyCategoryDefinition",
        id,
        { code: current.code, slug: current.slug },
        null
      );
      return { deleted: true, id };
    }

    const archived = await tx.propertyCategoryDefinition.update({
      where: { id },
      data: { status: "ARCHIVED", isVisible: false },
    });
    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.category.archive",
      "PropertyCategoryDefinition",
      id,
      { status: current.status, isVisible: current.isVisible },
      { status: "ARCHIVED", isVisible: false }
    );
    return archived;
  });
}

export async function listAdminPropertyTypes(
  actor: AuthorizationActor,
  params?: { categoryId?: string; query?: string; status?: TaxonomyStatusValue | "ALL"; page?: number; pageSize?: number }
) {
  assertPermission(actor, "admin:manage_taxonomy");
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: 1, pageSize: 50 };
  }

  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 50));
  const q = params?.query?.trim();
  const statusFilter =
    params?.status && params.status !== "ALL"
      ? (params.status as TaxonomyStatus)
      : undefined;

  const where: Prisma.PropertyTypeDefinitionWhereInput = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(params?.categoryId
      ? {
          OR: [
            { categoryId: params.categoryId },
            { displayContexts: { some: { categoryId: params.categoryId } } },
          ],
        }
      : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { code: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.propertyTypeDefinition.findMany({
      where,
      include: {
        category: { select: { id: true, code: true, name: true, slug: true } },
        displayContexts: {
          include: { category: { select: { id: true, code: true, name: true } } },
        },
        purposes: {
          where: { enabled: true },
          include: { purpose: true },
          orderBy: { displayOrder: "asc" },
        },
        _count: { select: { fields: true, properties: true } },
      },
      orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }, { name: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.propertyTypeDefinition.count({ where }),
  ]);

  return { items, total, page, pageSize };
}

export async function createAdminPropertyType(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = propertyTypeInputSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const primaryCat = await tx.propertyCategoryDefinition.findUnique({
      where: { id: valid.categoryId },
      select: { id: true },
    });
    if (!primaryCat) {
      throw new TaxonomyValidationError("Primary category does not exist.");
    }

    const existing = await tx.propertyTypeDefinition.findFirst({
      where: { OR: [{ code: valid.code }, { slug: valid.slug }] },
      select: { code: true, slug: true },
    });
    if (existing) {
      throw new TaxonomyConflictError(
        existing.code === valid.code
          ? `Property type code "${valid.code}" already exists.`
          : `Property type slug "${valid.slug}" already exists.`
      );
    }

    const contextIds = Array.from(
      new Set(valid.contextCategoryIds.filter((cid) => cid !== valid.categoryId))
    );
    if (contextIds.length > 0) {
      const foundContexts = await tx.propertyCategoryDefinition.count({
        where: { id: { in: contextIds } },
      });
      if (foundContexts !== contextIds.length) {
        throw new TaxonomyValidationError("One or more display context categories are invalid.");
      }
    }

    const purposes = await tx.listingPurpose.findMany({
      where: { code: { in: valid.allowedPurposeCodes } },
    });
    if (purposes.length !== valid.allowedPurposeCodes.length) {
      throw new TaxonomyValidationError("One or more listing purpose codes do not exist.");
    }

    const created = await tx.propertyTypeDefinition.create({
      data: {
        categoryId: valid.categoryId,
        code: valid.code,
        name: valid.name,
        slug: valid.slug,
        description: valid.description ?? null,
        icon: valid.icon ?? null,
        imageAssetId: valid.imageAssetId ?? null,
        imageUrl: valid.imageUrl ?? null,
        legacyPropertyType: valid.legacyPropertyType ?? null,
        supportsNewProjects: valid.supportsNewProjects,
        displayOrder: valid.displayOrder,
        status: valid.status,
        isVisible: valid.isVisible,
        purposes: {
          create: valid.allowedPurposeCodes.map((purposeCode, index) => {
            const p = purposes.find((item) => item.code === purposeCode)!;
            return {
              purposeId: p.id,
              isDefault: index === 0,
              enabled: true,
              displayOrder: index,
            };
          }),
        },
        displayContexts: {
          create: contextIds.map((categoryId, index) => ({
            categoryId,
            displayOrder: index,
          })),
        },
      },
      include: {
        category: { select: { id: true, code: true, name: true, slug: true } },
        displayContexts: { include: { category: { select: { id: true, code: true, name: true } } } },
        purposes: { include: { purpose: true } },
        _count: { select: { fields: true, properties: true } },
      },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.property_type.create",
      "PropertyTypeDefinition",
      created.id,
      null,
      {
        code: created.code,
        slug: created.slug,
        categoryId: created.categoryId,
        status: created.status,
      }
    );

    return created;
  });
}

export async function updateAdminPropertyType(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = propertyTypeUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const current = await tx.propertyTypeDefinition.findUnique({
      where: { id },
    });
    if (!current) {
      throw new TaxonomyNotFoundError("Property type was not found.");
    }

    const nextCategoryId = valid.categoryId ?? current.categoryId;
    if (valid.categoryId) {
      const catExists = await tx.propertyCategoryDefinition.findUnique({
        where: { id: valid.categoryId },
        select: { id: true },
      });
      if (!catExists) {
        throw new TaxonomyValidationError("Target primary category does not exist.");
      }
    }

    if (valid.slug && valid.slug !== current.slug) {
      const slugConflict = await tx.propertyTypeDefinition.findFirst({
        where: { slug: valid.slug, id: { not: id } },
        select: { id: true },
      });
      if (slugConflict) {
        throw new TaxonomyConflictError(`Property type slug "${valid.slug}" already exists.`);
      }
    }

    if (valid.allowedPurposeCodes) {
      const purposes = await tx.listingPurpose.findMany({
        where: { code: { in: valid.allowedPurposeCodes } },
      });
      if (purposes.length !== valid.allowedPurposeCodes.length) {
        throw new TaxonomyValidationError("Invalid listing purpose code supplied.");
      }
      await tx.propertyTypePurpose.deleteMany({ where: { propertyTypeId: id } });
      await tx.propertyTypePurpose.createMany({
        data: valid.allowedPurposeCodes.map((purposeCode, index) => {
          const p = purposes.find((item) => item.code === purposeCode)!;
          return {
            propertyTypeId: id,
            purposeId: p.id,
            isDefault: index === 0,
            enabled: true,
            displayOrder: index,
          };
        }),
      });
    }

    if (valid.contextCategoryIds !== undefined) {
      const contextIds = Array.from(
        new Set(valid.contextCategoryIds.filter((cid) => cid !== nextCategoryId))
      );
      if (contextIds.length > 0) {
        const foundContexts = await tx.propertyCategoryDefinition.count({
          where: { id: { in: contextIds } },
        });
        if (foundContexts !== contextIds.length) {
          throw new TaxonomyValidationError("Invalid context category ID supplied.");
        }
      }
      await tx.propertyTypeCategoryContext.deleteMany({
        where: { propertyTypeId: id },
      });
      if (contextIds.length > 0) {
        await tx.propertyTypeCategoryContext.createMany({
          data: contextIds.map((categoryId, index) => ({
            propertyTypeId: id,
            categoryId,
            displayOrder: index,
          })),
        });
      }
    }

    const updated = await tx.propertyTypeDefinition.update({
      where: { id },
      data: {
        ...(valid.categoryId !== undefined ? { categoryId: valid.categoryId } : {}),
        ...(valid.name !== undefined ? { name: valid.name } : {}),
        ...(valid.slug !== undefined ? { slug: valid.slug } : {}),
        ...(valid.description !== undefined ? { description: valid.description } : {}),
        ...(valid.icon !== undefined ? { icon: valid.icon } : {}),
        ...(valid.imageAssetId !== undefined ? { imageAssetId: valid.imageAssetId } : {}),
        ...(valid.imageUrl !== undefined ? { imageUrl: valid.imageUrl } : {}),
        ...(valid.legacyPropertyType !== undefined
          ? { legacyPropertyType: valid.legacyPropertyType }
          : {}),
        ...(valid.supportsNewProjects !== undefined
          ? { supportsNewProjects: valid.supportsNewProjects }
          : {}),
        ...(valid.displayOrder !== undefined ? { displayOrder: valid.displayOrder } : {}),
        ...(valid.status !== undefined ? { status: valid.status } : {}),
        ...(valid.isVisible !== undefined ? { isVisible: valid.isVisible } : {}),
      },
      include: {
        category: { select: { id: true, code: true, name: true, slug: true } },
        displayContexts: { include: { category: { select: { id: true, code: true, name: true } } } },
        purposes: { include: { purpose: true } },
        _count: { select: { fields: true, properties: true } },
      },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.property_type.update",
      "PropertyTypeDefinition",
      id,
      { name: current.name, slug: current.slug, status: current.status, isVisible: current.isVisible },
      { name: updated.name, slug: updated.slug, status: updated.status, isVisible: updated.isVisible }
    );

    return updated;
  });
}

export async function reorderAdminPropertyTypes(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = taxonomyReorderSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    for (const item of valid.items) {
      await tx.propertyTypeDefinition.updateMany({
        where: { id: item.id },
        data: { displayOrder: item.displayOrder },
      });
    }
    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.property_type.reorder",
      "PropertyTypeDefinition",
      "batch",
      null,
      valid.items
    );
    return { updatedCount: valid.items.length };
  });
}

export async function archiveOrDeleteAdminPropertyType(
  actor: AuthorizationActor,
  id: string,
  mode: "ARCHIVE" | "DELETE" = "ARCHIVE"
) {
  assertPermission(actor, "admin:manage_taxonomy");

  return prisma.$transaction(async (tx) => {
    const current = await tx.propertyTypeDefinition.findUnique({
      where: { id },
      include: { _count: { select: { properties: true, fields: true } } },
    });
    if (!current) throw new TaxonomyNotFoundError("Property type was not found.");

    if (mode === "DELETE") {
      if (current._count.properties > 0) {
        throw new TaxonomyConflictError(
          "Cannot delete property type referenced by property records. Archive or disable it instead."
        );
      }
      await tx.propertyTypeDefinition.delete({ where: { id } });
      await writeTaxonomyAudit(
        tx,
        actor,
        "taxonomy.property_type.delete",
        "PropertyTypeDefinition",
        id,
        { code: current.code, slug: current.slug },
        null
      );
      return { deleted: true, id };
    }

    const archived = await tx.propertyTypeDefinition.update({
      where: { id },
      data: { status: "ARCHIVED", isVisible: false },
    });
    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.property_type.archive",
      "PropertyTypeDefinition",
      id,
      { status: current.status, isVisible: current.isVisible },
      { status: "ARCHIVED", isVisible: false }
    );
    return archived;
  });
}

export async function listAdminListingPurposes(actor: AuthorizationActor) {
  assertPermission(actor, "admin:manage_taxonomy");
  if (!isDatabaseConfigured()) return [];
  return prisma.listingPurpose.findMany({ orderBy: { displayOrder: "asc" } });
}

export async function updateAdminListingPurpose(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = listingPurposeUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const current = await tx.listingPurpose.findUnique({ where: { id } });
    if (!current) throw new TaxonomyNotFoundError("Listing purpose was not found.");

    const updated = await tx.listingPurpose.update({
      where: { id },
      data: valid,
    });
    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.purpose.update",
      "ListingPurpose",
      id,
      current,
      updated
    );
    return updated;
  });
}

// ===========================================================================
// ADMIN DYNAMIC FIELD DEFINITIONS & PROPERTY TYPE FIELD CONFIGURATION
// ===========================================================================

export async function listAdminFieldDefinitions(
  actor: AuthorizationActor,
  params?: { query?: string; groupKey?: string; status?: TaxonomyStatusValue | "ALL" }
) {
  assertPermission(actor, "admin:manage_taxonomy");
  if (!isDatabaseConfigured()) return [];

  const q = params?.query?.trim();
  return prisma.propertyFieldDefinition.findMany({
    where: {
      ...(params?.status && params.status !== "ALL"
        ? { status: params.status as TaxonomyStatus }
        : {}),
      ...(params?.groupKey ? { groupKey: params.groupKey } : {}),
      ...(q
        ? {
            OR: [
              { key: { contains: q, mode: "insensitive" } },
              { label: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      options: { orderBy: { displayOrder: "asc" } },
      _count: { select: { typeMappings: true } },
    },
    orderBy: [{ groupKey: "asc" }, { displayOrder: "asc" }, { label: "asc" }],
  });
}

export async function createAdminFieldDefinition(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = propertyFieldDefinitionInputSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.propertyFieldDefinition.findUnique({
      where: { key: valid.key },
      select: { id: true },
    });
    if (existing) {
      throw new TaxonomyConflictError(`Field key "${valid.key}" already exists.`);
    }

    const created = await tx.propertyFieldDefinition.create({
      data: {
        key: valid.key,
        label: valid.label,
        description: valid.description ?? null,
        groupKey: valid.groupKey,
        dataType: valid.dataType,
        controlType: valid.controlType,
        validationSchema: valid.validationSchema ? toJson(valid.validationSchema) : Prisma.DbNull,
        unitType: valid.unitType ?? null,
        placeholder: valid.placeholder ?? null,
        helpText: valid.helpText ?? null,
        isFilterable: valid.isFilterable,
        isCore: false,
        displayOrder: valid.displayOrder,
        status: valid.status,
        options: {
          create: valid.options.map((opt, idx) => ({
            value: opt.value,
            label: opt.label,
            displayOrder: opt.displayOrder ?? idx,
            enabled: opt.enabled,
          })),
        },
      },
      include: { options: { orderBy: { displayOrder: "asc" } } },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.field_definition.create",
      "PropertyFieldDefinition",
      created.id,
      null,
      { key: created.key, dataType: created.dataType, controlType: created.controlType }
    );
    return created;
  });
}

export async function updateAdminFieldDefinition(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = propertyFieldDefinitionUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const current = await tx.propertyFieldDefinition.findUnique({
      where: { id },
      include: { options: true },
    });
    if (!current) throw new TaxonomyNotFoundError("Field definition was not found.");

    if (
      valid.options !== undefined &&
      (current.dataType === "ENUM" || current.dataType === "ENUM_ARRAY") &&
      valid.options.length === 0
    ) {
      throw new TaxonomyValidationError("Select and Multi-select fields must keep at least one option.");
    }

    if (valid.options !== undefined) {
      await tx.propertyFieldOption.deleteMany({ where: { fieldDefinitionId: id } });
      if (valid.options.length > 0) {
        await tx.propertyFieldOption.createMany({
          data: valid.options.map((opt, idx) => ({
            fieldDefinitionId: id,
            value: opt.value,
            label: opt.label,
            displayOrder: opt.displayOrder ?? idx,
            enabled: opt.enabled,
          })),
        });
      }
    }

    const updated = await tx.propertyFieldDefinition.update({
      where: { id },
      data: {
        ...(valid.label !== undefined ? { label: valid.label } : {}),
        ...(valid.description !== undefined ? { description: valid.description } : {}),
        ...(valid.groupKey !== undefined ? { groupKey: valid.groupKey } : {}),
        ...(valid.validationSchema !== undefined
          ? {
              validationSchema: valid.validationSchema
                ? toJson(valid.validationSchema)
                : Prisma.DbNull,
            }
          : {}),
        ...(valid.unitType !== undefined ? { unitType: valid.unitType } : {}),
        ...(valid.placeholder !== undefined ? { placeholder: valid.placeholder } : {}),
        ...(valid.helpText !== undefined ? { helpText: valid.helpText } : {}),
        ...(valid.isFilterable !== undefined ? { isFilterable: valid.isFilterable } : {}),
        ...(valid.displayOrder !== undefined ? { displayOrder: valid.displayOrder } : {}),
        ...(valid.status !== undefined ? { status: valid.status } : {}),
      },
      include: { options: { orderBy: { displayOrder: "asc" } } },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.field_definition.update",
      "PropertyFieldDefinition",
      id,
      { label: current.label, status: current.status },
      { label: updated.label, status: updated.status }
    );
    return updated;
  });
}

export async function getAdminPropertyTypeFieldConfig(
  actor: AuthorizationActor,
  propertyTypeId: string
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const propertyType = await prisma.propertyTypeDefinition.findUnique({
    where: { id: propertyTypeId },
    include: {
      category: { select: { id: true, code: true, name: true } },
      purposes: {
        where: { enabled: true },
        include: { purpose: true },
        orderBy: { displayOrder: "asc" },
      },
      fields: {
        include: {
          fieldDefinition: {
            include: { options: { orderBy: { displayOrder: "asc" } } },
          },
        },
        orderBy: { displayOrder: "asc" },
      },
    },
  });

  if (!propertyType) {
    throw new TaxonomyNotFoundError("Property type was not found.");
  }

  return propertyType;
}

export async function saveAdminPropertyTypeFieldConfig(
  actor: AuthorizationActor,
  propertyTypeId: string,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_taxonomy");
  const valid = savePropertyTypeFieldConfigSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const propertyType = await tx.propertyTypeDefinition.findUnique({
      where: { id: propertyTypeId },
      include: {
        purposes: { where: { enabled: true }, include: { purpose: true } },
        fields: { select: { fieldDefinitionId: true, isRequired: true, isVisible: true } },
      },
    });
    if (!propertyType) {
      throw new TaxonomyNotFoundError("Property type was not found.");
    }

    if (
      valid.expectedSchemaVersion !== undefined &&
      valid.expectedSchemaVersion !== propertyType.schemaVersion
    ) {
      throw new TaxonomyConflictError(
        "This field configuration was modified elsewhere. Refresh before saving."
      );
    }

    const fieldDefIds = valid.fields.map((f) => f.fieldDefinitionId);
    const definitions = fieldDefIds.length
      ? await tx.propertyFieldDefinition.findMany({
          where: { id: { in: fieldDefIds } },
          include: { options: true },
        })
      : [];

    if (definitions.length !== fieldDefIds.length) {
      throw new TaxonomyValidationError("One or more selected field definitions do not exist.");
    }

    const defById = new Map(definitions.map((d) => [d.id, d]));
    const allowedPurposeSet = new Set(propertyType.purposes.map((p) => p.purpose.code));

    for (const item of valid.fields) {
      const def = defById.get(item.fieldDefinitionId)!;
      if (def.status !== "ACTIVE" && item.isVisible) {
        throw new TaxonomyValidationError(
          `Inactive field "${def.label}" cannot be enabled as visible.`
        );
      }

      for (const purposeCode of item.applicablePurposeCodes) {
        if (!allowedPurposeSet.has(purposeCode)) {
          throw new TaxonomyValidationError(
            `Purpose "${purposeCode}" is not enabled for property type "${propertyType.name}".`
          );
        }
      }

      if (item.allowedOptionValues.length > 0) {
        const validOptions = new Set(def.options.map((o) => o.value));
        for (const optVal of item.allowedOptionValues) {
          if (!validOptions.has(optVal)) {
            throw new TaxonomyValidationError(
              `Option "${optVal}" is not defined on field "${def.key}".`
            );
          }
        }
      }
    }

    const cycleError = detectFieldConditionCycle(
      valid.fields.map((item) => ({
        fieldKey: defById.get(item.fieldDefinitionId)!.key,
        visibilityCondition: item.visibilityCondition ?? null,
      }))
    );
    if (cycleError) {
      throw new TaxonomyValidationError(cycleError);
    }

    const nextVersion = propertyType.schemaVersion + 1;

    await tx.propertyTypeField.deleteMany({ where: { propertyTypeId } });
    if (valid.fields.length > 0) {
      await tx.propertyTypeField.createMany({
        data: valid.fields.map((item, idx) => ({
          propertyTypeId,
          fieldDefinitionId: item.fieldDefinitionId,
          applicablePurposeCodes: item.applicablePurposeCodes,
          labelOverride: item.labelOverride ?? null,
          sectionName: item.sectionName ?? null,
          isRequired: item.isRequired,
          isVisible: item.isVisible,
          isSearchable: item.isSearchable,
          isFilterable: item.isFilterable,
          displayOrder: item.displayOrder ?? idx,
          defaultValue:
            item.defaultValue !== undefined && item.defaultValue !== null
              ? toJson(item.defaultValue)
              : Prisma.DbNull,
          allowedOptionValues: item.allowedOptionValues,
          visibilityCondition: item.visibilityCondition
            ? toJson(item.visibilityCondition)
            : Prisma.DbNull,
          schemaVersion: nextVersion,
        })),
      });
    }

    const updatedType = await tx.propertyTypeDefinition.update({
      where: { id: propertyTypeId },
      data: { schemaVersion: nextVersion },
      include: {
        category: { select: { id: true, code: true, name: true } },
        purposes: { where: { enabled: true }, include: { purpose: true } },
        fields: {
          include: {
            fieldDefinition: {
              include: { options: { orderBy: { displayOrder: "asc" } } },
            },
          },
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    await writeTaxonomyAudit(
      tx,
      actor,
      "taxonomy.field_configuration.update",
      "PropertyTypeDefinition",
      propertyTypeId,
      { schemaVersion: propertyType.schemaVersion, fieldCount: propertyType.fields.length },
      { schemaVersion: nextVersion, fieldCount: valid.fields.length }
    );

    return updatedType;
  });
}
