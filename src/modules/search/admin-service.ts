import { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import {
  buildSearchScopeKey,
  getSearchFilters,
  type ResolvedSearchFilterSchema,
} from "@/modules/search/filter-resolver";
import {
  SearchConflictError,
  SearchNotFoundError,
  SearchValidationError,
} from "@/modules/search/errors";
import { DEFAULT_SEARCH_PRESETS } from "@/modules/search/presets-data";
import {
  adminPublishSearchFiltersSchema,
  adminSaveSearchFiltersSchema,
  searchPresetInputSchema,
  searchPresetUpdateSchema,
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function requireAdminSearchActor(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor) {
    throw new AuthorizationError("Authentication is required to manage search configuration.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_search");
  return actor;
}

export interface SearchConfigRevisionDto {
  id: string;
  scopeKey: string;
  revisionNumber: number;
  event: string;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  createdAt: string;
}

export interface AdminSearchPresetDto {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  purposeCode: string;
  categorySlug: string | null;
  propertyTypeSlug: string | null;
  citySlug: string | null;
  icon: string | null;
  filterParams: Partial<AdvancedPropertySearchFilters>;
  href: string;
  displayOrder: number;
  isEnabled: boolean;
  isPublished: boolean;
  updatedAt: string;
}

export interface AdminSearchWorkspaceDto {
  scopeKey: string;
  filterSchema: ResolvedSearchFilterSchema;
  hasUnpublishedDrafts: boolean;
  revisions: SearchConfigRevisionDto[];
  presets: AdminSearchPresetDto[];
}

async function resolveScopeForeignIds(input: {
  purposeCode?: string | null;
  categorySlug?: string | null;
  propertyTypeSlug?: string | null;
}) {
  const [purpose, category, propertyType] = await Promise.all([
    input.purposeCode
      ? prisma.listingPurpose.findUnique({
          where: { code: input.purposeCode.toUpperCase() },
          select: { id: true, code: true },
        })
      : null,
    input.categorySlug
      ? prisma.propertyCategoryDefinition.findUnique({
          where: { slug: input.categorySlug },
          select: { id: true, slug: true },
        })
      : null,
    input.propertyTypeSlug
      ? prisma.propertyTypeDefinition.findUnique({
          where: { slug: input.propertyTypeSlug },
          select: { id: true, slug: true },
        })
      : null,
  ]);

  if (input.purposeCode && !purpose) {
    throw new SearchValidationError(`Unknown listing purpose "${input.purposeCode}".`);
  }
  if (input.categorySlug && !category) {
    throw new SearchValidationError(`Unknown property category "${input.categorySlug}".`);
  }
  if (input.propertyTypeSlug && !propertyType) {
    throw new SearchValidationError(`Unknown property type "${input.propertyTypeSlug}".`);
  }

  return { purpose, category, propertyType };
}

export async function getAdminSearchFilterWorkspace(
  actor: AuthorizationActor | null,
  options?: {
    purposeCode?: string | null;
    categorySlug?: string | null;
    propertyTypeSlug?: string | null;
  }
): Promise<AdminSearchWorkspaceDto> {
  requireAdminSearchActor(actor);

  const filterSchema = await getSearchFilters({
    purposeCode: options?.purposeCode ?? null,
    categorySlug: options?.categorySlug ?? null,
    propertyTypeSlug: options?.propertyTypeSlug ?? null,
    includeDraftForAdmin: true,
  });

  const scopeKey = buildSearchScopeKey({
    purposeCode: options?.purposeCode ?? filterSchema.purposeCode,
    categorySlug: options?.categorySlug ?? filterSchema.categorySlug,
    propertyTypeSlug: options?.propertyTypeSlug ?? filterSchema.propertyTypeSlug,
  });

  if (!isDatabaseConfigured()) {
    return {
      scopeKey,
      filterSchema,
      hasUnpublishedDrafts: false,
      revisions: [],
      presets: DEFAULT_SEARCH_PRESETS.map((p) => ({
        id: `preset-${p.slug}`,
        slug: p.slug,
        label: p.label,
        description: p.description,
        purposeCode: p.purposeCode,
        categorySlug: p.categorySlug,
        propertyTypeSlug: p.propertyTypeSlug,
        citySlug: p.citySlug,
        icon: p.icon,
        filterParams: p.filterParams,
        href: serializeAdvancedSearchUrl(p.filterParams),
        displayOrder: p.displayOrder,
        isEnabled: true,
        isPublished: true,
        updatedAt: new Date(0).toISOString(),
      })),
    };
  }

  const [draftCount, revisions, presets] = await Promise.all([
    prisma.searchFilterConfiguration.count({
      where: {
        OR: [{ scopeKey }, { scopeKey: filterSchema.scopeKey }],
        hasUnpublishedDraft: true,
      },
    }),
    prisma.searchConfigRevision.findMany({
      where: { OR: [{ scopeKey }, { scopeKey: filterSchema.scopeKey }] },
      orderBy: [{ revisionNumber: "desc" }],
      take: 15,
      include: {
        actor: { select: { fullName: true, email: true } },
      },
    }),
    prisma.searchPreset.findMany({
      orderBy: [{ displayOrder: "asc" }, { label: "asc" }],
    }),
  ]);

  return {
    scopeKey,
    filterSchema,
    hasUnpublishedDrafts:
      draftCount > 0 || filterSchema.filters.some((f) => Boolean(f.hasUnpublishedDraft)),
    revisions: revisions.map((rev) => ({
      id: rev.id,
      scopeKey: rev.scopeKey,
      revisionNumber: rev.revisionNumber,
      event: rev.event,
      actorId: rev.actorId,
      actorName: rev.actor?.fullName ?? null,
      actorEmail: rev.actor?.email ?? null,
      createdAt: rev.createdAt.toISOString(),
    })),
    presets: presets.map((p) => {
      const params =
        p.filterParamsJson && typeof p.filterParamsJson === "object"
          ? (p.filterParamsJson as Partial<AdvancedPropertySearchFilters>)
          : {};
      return {
        id: p.id,
        slug: p.slug,
        label: p.label,
        description: p.description,
        purposeCode: p.purposeCode,
        categorySlug: p.categorySlug,
        propertyTypeSlug: p.propertyTypeSlug,
        citySlug: p.citySlug,
        icon: p.icon,
        filterParams: params,
        href: serializeAdvancedSearchUrl(params),
        displayOrder: p.displayOrder,
        isEnabled: p.isEnabled,
        isPublished: p.isPublished,
        updatedAt: p.updatedAt.toISOString(),
      };
    }),
  };
}

/**
 * Saves admin filter edits strictly into Draft storage (`draftConfigJson` + `hasUnpublishedDraft=true`).
 * Brand-new filter rows are created with `isPublished=false` so public search queries
 * continue serving only previously published config until an explicit Publish occurs.
 */
export async function saveAdminSearchFilterDraft(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireAdminSearchActor(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to save search filter configuration.");
  }

  const input = adminSaveSearchFiltersSchema.parse(rawInput);
  const scopeKey = buildSearchScopeKey({
    purposeCode: input.purposeCode ?? null,
    categorySlug: input.categorySlug ?? null,
    propertyTypeSlug: input.propertyTypeSlug ?? null,
  });

  const { purpose, category, propertyType } = await resolveScopeForeignIds(input);

  const saved = await prisma.$transaction(async (tx) => {
    const existingRows = await tx.searchFilterConfiguration.findMany({
      where: { scopeKey },
    });
    const existingMap = new Map(existingRows.map((r) => [r.filterKey, r]));

    for (const item of input.items) {
      const existing = existingMap.get(item.filterKey);
      const draftPayload = {
        groupKey: item.groupKey,
        displayLabel: item.displayLabel,
        helpText: item.helpText ?? null,
        controlType: item.controlType,
        displayOrder: item.displayOrder,
        isEnabled: item.isEnabled,
        isVisibleInBasic: item.isVisibleInBasic,
        isDefaultExpanded: item.isDefaultExpanded,
        defaultValueJson: item.defaultValueJson ?? null,
        quickSelectRangesJson: item.quickSelectRangesJson ?? null,
        allowedOptionValues: item.allowedOptionValues,
      };

      if (existing) {
        await tx.searchFilterConfiguration.update({
          where: { id: existing.id },
          data: {
            draftConfigJson: toJson(draftPayload),
            hasUnpublishedDraft: true,
          },
        });
      } else {
        await tx.searchFilterConfiguration.create({
          data: {
            scopeKey,
            filterKey: item.filterKey,
            purposeId: purpose?.id ?? null,
            categoryId: category?.id ?? null,
            propertyTypeId: propertyType?.id ?? null,
            fieldDefinitionId: item.fieldDefinitionId ?? null,
            groupKey: item.groupKey,
            displayLabel: item.displayLabel,
            helpText: item.helpText ?? null,
            controlType: item.controlType,
            displayOrder: item.displayOrder,
            isEnabled: item.isEnabled,
            isVisibleInBasic: item.isVisibleInBasic,
            isDefaultExpanded: item.isDefaultExpanded,
            defaultValueJson:
              item.defaultValueJson !== undefined && item.defaultValueJson !== null
                ? toJson(item.defaultValueJson)
                : Prisma.DbNull,
            quickSelectRangesJson:
              item.quickSelectRangesJson !== undefined && item.quickSelectRangesJson !== null
                ? toJson(item.quickSelectRangesJson)
                : Prisma.DbNull,
            allowedOptionValues: item.allowedOptionValues,
            draftConfigJson: toJson(draftPayload),
            hasUnpublishedDraft: true,
            isPublished: false,
            configVersion: 1,
          },
        });
      }
    }

    const lastRev = await tx.searchConfigRevision.findFirst({
      where: { scopeKey },
      orderBy: { revisionNumber: "desc" },
      select: { revisionNumber: true },
    });

    await tx.searchConfigRevision.create({
      data: {
        scopeKey,
        revisionNumber: (lastRev?.revisionNumber ?? 0) + 1,
        event: "DRAFT_SAVED",
        snapshot: toJson({ scopeKey, items: input.items }),
        actorId: admin.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "search.filter_config.draft_save",
        entityType: "SearchFilterConfiguration",
        entityId: scopeKey,
        previousState: Prisma.DbNull,
        nextState: toJson({ scopeKey, filterCount: input.items.length }),
      },
    });

    return { scopeKey, filterCount: input.items.length };
  });

  return saved;
}

/**
 * Publishes any staged Draft filter configuration (`draftConfigJson`) into the live
 * public search configuration for a scope, increments `configVersion`, and logs a revision.
 */
export async function publishAdminSearchFilterConfig(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireAdminSearchActor(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to publish search filter configuration.");
  }

  const input = adminPublishSearchFiltersSchema.parse(rawInput);
  const scopeKey = buildSearchScopeKey({
    purposeCode: input.purposeCode ?? null,
    categorySlug: input.categorySlug ?? null,
    propertyTypeSlug: input.propertyTypeSlug ?? null,
  });

  return prisma.$transaction(async (tx) => {
    const rows = await tx.searchFilterConfiguration.findMany({
      where: { scopeKey },
      orderBy: { displayOrder: "asc" },
    });

    if (rows.length === 0) {
      throw new SearchValidationError(
        `No saved filter configuration draft exists for scope "${scopeKey}". Save a draft first.`
      );
    }

    const publishedSnapshots: unknown[] = [];
    const now = new Date();

    for (const row of rows) {
      const draft =
        row.draftConfigJson && typeof row.draftConfigJson === "object"
          ? (row.draftConfigJson as Record<string, unknown>)
          : null;

      const updated = await tx.searchFilterConfiguration.update({
        where: { id: row.id },
        data: {
          groupKey:
            draft && typeof draft.groupKey === "string" ? draft.groupKey : row.groupKey,
          displayLabel:
            draft && typeof draft.displayLabel === "string" ? draft.displayLabel : row.displayLabel,
          helpText:
            draft && "helpText" in draft ? ((draft.helpText as string | null) ?? null) : row.helpText,
          controlType:
            draft && typeof draft.controlType === "string" ? draft.controlType : row.controlType,
          displayOrder:
            draft && typeof draft.displayOrder === "number" ? draft.displayOrder : row.displayOrder,
          isEnabled:
            draft && typeof draft.isEnabled === "boolean" ? draft.isEnabled : row.isEnabled,
          isVisibleInBasic:
            draft && typeof draft.isVisibleInBasic === "boolean"
              ? draft.isVisibleInBasic
              : row.isVisibleInBasic,
          isDefaultExpanded:
            draft && typeof draft.isDefaultExpanded === "boolean"
              ? draft.isDefaultExpanded
              : row.isDefaultExpanded,
          defaultValueJson:
            draft && "defaultValueJson" in draft
              ? draft.defaultValueJson !== null && draft.defaultValueJson !== undefined
                ? toJson(draft.defaultValueJson)
                : Prisma.DbNull
              : undefined,
          quickSelectRangesJson:
            draft && "quickSelectRangesJson" in draft
              ? Array.isArray(draft.quickSelectRangesJson)
                ? toJson(draft.quickSelectRangesJson)
                : Prisma.DbNull
              : undefined,
          allowedOptionValues:
            draft && Array.isArray(draft.allowedOptionValues)
              ? (draft.allowedOptionValues as string[])
              : row.allowedOptionValues,
          hasUnpublishedDraft: false,
          isPublished: true,
          publishedAt: now,
          configVersion: row.configVersion + 1,
        },
      });
      publishedSnapshots.push({
        filterKey: updated.filterKey,
        displayLabel: updated.displayLabel,
        displayOrder: updated.displayOrder,
        isEnabled: updated.isEnabled,
        isVisibleInBasic: updated.isVisibleInBasic,
        configVersion: updated.configVersion,
      });
    }

    const lastRev = await tx.searchConfigRevision.findFirst({
      where: { scopeKey },
      orderBy: { revisionNumber: "desc" },
      select: { revisionNumber: true },
    });

    await tx.searchConfigRevision.create({
      data: {
        scopeKey,
        revisionNumber: (lastRev?.revisionNumber ?? 0) + 1,
        event: "PUBLISHED",
        snapshot: toJson({ scopeKey, filters: publishedSnapshots }),
        actorId: admin.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "search.filter_config.publish",
        entityType: "SearchFilterConfiguration",
        entityId: scopeKey,
        previousState: Prisma.DbNull,
        nextState: toJson({ scopeKey, publishedCount: publishedSnapshots.length }),
      },
    });

    return { scopeKey, publishedCount: publishedSnapshots.length };
  });
}

export async function createAdminSearchPreset(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireAdminSearchActor(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to create search presets.");
  }

  const input = searchPresetInputSchema.parse(rawInput);

  const existing = await prisma.searchPreset.findUnique({ where: { slug: input.slug } });
  if (existing) {
    throw new SearchConflictError(`A search preset with slug "${input.slug}" already exists.`);
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.searchPreset.create({
      data: {
        slug: input.slug,
        label: input.label,
        description: input.description ?? null,
        purposeCode: input.purposeCode,
        categorySlug: input.categorySlug ?? null,
        propertyTypeSlug: input.propertyTypeSlug ?? null,
        citySlug: input.citySlug ?? null,
        icon: input.icon ?? null,
        filterParamsJson: toJson(input.filterParamsJson),
        displayOrder: input.displayOrder,
        isEnabled: input.isEnabled,
        isPublished: input.isPublished,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "search.preset.create",
        entityType: "SearchPreset",
        entityId: created.id,
        previousState: Prisma.DbNull,
        nextState: toJson({ slug: created.slug, label: created.label, isPublished: created.isPublished }),
      },
    });

    return created;
  });
}

export async function updateAdminSearchPreset(
  actor: AuthorizationActor | null,
  presetId: string,
  rawInput: unknown
) {
  const admin = requireAdminSearchActor(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to update search presets.");
  }

  const input = searchPresetUpdateSchema.parse(rawInput);
  const existing = await prisma.searchPreset.findUnique({ where: { id: presetId } });
  if (!existing) {
    throw new SearchNotFoundError("Search preset was not found.");
  }

  if (input.slug && input.slug !== existing.slug) {
    const clash = await prisma.searchPreset.findUnique({ where: { slug: input.slug } });
    if (clash) {
      throw new SearchConflictError(`Search preset slug "${input.slug}" is already in use.`);
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.searchPreset.update({
      where: { id: presetId },
      data: {
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.label !== undefined ? { label: input.label } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.purposeCode !== undefined ? { purposeCode: input.purposeCode } : {}),
        ...(input.categorySlug !== undefined ? { categorySlug: input.categorySlug } : {}),
        ...(input.propertyTypeSlug !== undefined ? { propertyTypeSlug: input.propertyTypeSlug } : {}),
        ...(input.citySlug !== undefined ? { citySlug: input.citySlug } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        ...(input.filterParamsJson !== undefined
          ? { filterParamsJson: toJson(input.filterParamsJson) }
          : {}),
        ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
        ...(input.isEnabled !== undefined ? { isEnabled: input.isEnabled } : {}),
        ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "search.preset.update",
        entityType: "SearchPreset",
        entityId: updated.id,
        previousState: toJson({ label: existing.label, isEnabled: existing.isEnabled, isPublished: existing.isPublished }),
        nextState: toJson({ label: updated.label, isEnabled: updated.isEnabled, isPublished: updated.isPublished }),
      },
    });

    return updated;
  });
}

export async function deleteAdminSearchPreset(
  actor: AuthorizationActor | null,
  presetId: string
) {
  const admin = requireAdminSearchActor(actor);
  if (!isDatabaseConfigured()) {
    throw new SearchValidationError("Database is required to delete search presets.");
  }

  const existing = await prisma.searchPreset.findUnique({ where: { id: presetId } });
  if (!existing) {
    throw new SearchNotFoundError("Search preset was not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.searchPreset.delete({ where: { id: presetId } });
    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "search.preset.delete",
        entityType: "SearchPreset",
        entityId: existing.id,
        previousState: toJson({ slug: existing.slug, label: existing.label }),
        nextState: Prisma.DbNull,
      },
    });
  });

  return { deleted: true, id: presetId };
}
