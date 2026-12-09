import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  parsePropertyImportCsv,
  validatePropertyImportRows,
  type PropertyImportCatalogContext,
  type PropertyImportValidationReport,
  type RawPropertyImportRow,
} from "@/lib/properties/inventory-import";
import { PropertyValidationError } from "@/modules/properties/errors";
import { saveOrSubmitPropertyListing } from "@/modules/properties/posting-service";
import { getPropertyFieldSchema } from "@/modules/taxonomy/service";
import type { ListingPurposeCodeValue } from "@/validations/taxonomy";

/**
 * Authorized Property Inventory Onboarding Service (BE-03 Phases 26–30, 37–39).
 *
 * - Strictly requires `property:moderate` permission (active Super Admin scope).
 * - Reuses existing taxonomy, location hierarchy, dynamic field schema, and `saveOrSubmitPropertyListing`.
 * - NEVER bypasses validation, NEVER introduces a second Property model, and NEVER auto-publishes to `ACTIVE`.
 */

async function loadLiveImportCatalog(): Promise<PropertyImportCatalogContext> {
  const [categories, propertyTypes, cities, localities, localityAliases, existingProperties] =
    await Promise.all([
      prisma.propertyCategoryDefinition.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, code: true, slug: true, name: true, status: true },
      }),
      prisma.propertyTypeDefinition.findMany({
        where: { status: "ACTIVE" },
        include: {
          purposes: {
            where: { enabled: true },
            include: { purpose: { select: { code: true, enabled: true } } },
          },
        },
      }),
      prisma.city.findMany({
        where: { isActive: true },
        include: { state: { select: { name: true, code: true } } },
      }),
      prisma.locality.findMany({
        where: { isActive: true },
        select: { id: true, cityId: true, name: true, slug: true, isActive: true },
      }),
      prisma.locationAlias.findMany({
        where: { isActive: true, targetType: "LOCALITY" },
        select: { localityId: true, alias: true, normalizedAlias: true },
      }),
      prisma.property.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          title: true,
          price: true,
          dynamicAttributes: true,
          propertyTypeDefinition: { select: { slug: true } },
          location: {
            select: { cityRefId: true, city: true, localityRefId: true, locality: true },
          },
        },
      }),
    ]);

  // Load dynamic field schemas only for active types referenced cleanly (cached in-memory per import batch)
  const fieldSchemaMap = new Map<string, Awaited<ReturnType<typeof getPropertyFieldSchema>>["fields"]>();
  for (const pt of propertyTypes) {
    const schema = await getPropertyFieldSchema(pt.id, "BUY");
    fieldSchemaMap.set(pt.id, schema.fields);
  }

  return {
    categories,
    propertyTypes: propertyTypes.map((pt) => ({
      id: pt.id,
      categoryId: pt.categoryId,
      code: pt.code,
      slug: pt.slug,
      name: pt.name,
      status: pt.status,
      allowedPurposes: pt.purposes
        .filter((p) => p.enabled && p.purpose.enabled)
        .map((p) => p.purpose.code as ListingPurposeCodeValue),
      requiredFields: fieldSchemaMap.get(pt.id) ?? [],
    })),
    cities: cities.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      stateName: c.state.name,
      stateCode: c.state.code,
      isActive: c.isActive,
    })),
    localities,
    localityAliases: localityAliases
      .filter((a) => typeof a.localityId === "string" && a.localityId.length > 0)
      .map((a) => ({
        localityId: a.localityId as string,
        alias: a.alias,
        normalizedAlias: a.normalizedAlias,
      })),
    existingProperties: existingProperties.map((p) => {
      const dyn =
        p.dynamicAttributes && typeof p.dynamicAttributes === "object"
          ? (p.dynamicAttributes as Record<string, unknown>)
          : null;
      const meta =
        dyn?._importMeta && typeof dyn._importMeta === "object"
          ? (dyn._importMeta as Record<string, unknown>)
          : null;
      return {
        id: p.id,
        title: p.title,
        cityId: p.location?.cityRefId ?? null,
        city: p.location?.city ?? null,
        localityId: p.location?.localityRefId ?? null,
        locality: p.location?.locality ?? null,
        propertyTypeSlug: p.propertyTypeDefinition?.slug ?? null,
        price: Number(p.price),
        externalSourceId:
          typeof meta?.externalSourceId === "string" ? meta.externalSourceId : null,
      };
    }),
  };
}

export interface PropertyImportInputPayload {
  csvText?: string;
  rows?: RawPropertyImportRow[];
  mode: "PREVIEW" | "IMPORT_DRAFTS";
}

export interface PropertyImportExecutionSummary {
  mode: "PREVIEW" | "IMPORT_DRAFTS";
  importBatchId: string;
  wroteToDatabase: boolean;
  validation: PropertyImportValidationReport;
  createdDrafts: Array<{
    rowNumber: number;
    externalSourceId: string;
    propertyId: string;
    referenceCode: string;
    slug: string;
    title: string;
    status: "DRAFT";
  }>;
  creationErrors: Array<{
    rowNumber: number;
    externalSourceId: string;
    error: string;
  }>;
}

export async function runAuthorizedPropertyInventoryImport(
  actor: AuthorizationActor,
  input: PropertyImportInputPayload
): Promise<PropertyImportExecutionSummary> {
  assertPermission(actor, "property:moderate");

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is not configured.");
  }

  let parsedRows: RawPropertyImportRow[] = [];
  if (typeof input.csvText === "string" && input.csvText.trim().length > 0) {
    const csvRes = parsePropertyImportCsv(input.csvText);
    if (csvRes.parseError) {
      throw new PropertyValidationError(csvRes.parseError);
    }
    parsedRows = csvRes.rows;
  } else if (Array.isArray(input.rows) && input.rows.length > 0) {
    parsedRows = input.rows.map((r, idx) => ({
      ...r,
      rowNumber: typeof r.rowNumber === "number" ? r.rowNumber : idx + 1,
    }));
  } else {
    throw new PropertyValidationError("Provide non-empty CSV text or structured property rows.");
  }

  const importBatchId = `prop_import_${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const catalog = await loadLiveImportCatalog();
  const validation = validatePropertyImportRows(parsedRows, catalog);

  if (input.mode === "PREVIEW") {
    return {
      mode: "PREVIEW",
      importBatchId,
      wroteToDatabase: false,
      validation,
      createdDrafts: [],
      creationErrors: [],
    };
  }

  // IMPORT_DRAFTS: Create unpublished DRAFT properties ONLY via existing saveOrSubmitPropertyListing!
  const createdDrafts: PropertyImportExecutionSummary["createdDrafts"] = [];
  const creationErrors: PropertyImportExecutionSummary["creationErrors"] = [];

  for (const draft of validation.validDrafts) {
    try {
      const saved = await saveOrSubmitPropertyListing(actor, {
        mode: "DRAFT", // MANDATORY: Imported rows NEVER auto-publish to ACTIVE
        listingPurposeCode: draft.listingPurposeCode,
        categoryDefinitionId: draft.categoryDefinitionId,
        propertyTypeDefinitionId: draft.propertyTypeDefinitionId,
        cityId: draft.cityId,
        localityId: draft.localityId,
        privateAddress: draft.privateAddress,
        title: draft.title,
        description: draft.description,
        price: draft.price,
        priceFrequency: draft.priceFrequency,
        bedrooms: draft.bedrooms,
        bathrooms: draft.bathrooms,
        carpetAreaSqft: draft.carpetAreaSqft,
        builtUpAreaSqft: draft.builtUpAreaSqft,
        superBuiltUpAreaSqft: draft.superBuiltUpAreaSqft,
        plotAreaSqft: draft.plotAreaSqft,
        furnishingStatus: draft.furnishingStatus,
        possessionStatus: draft.possessionStatus,
        advertiserDisplayName: draft.sourceOrganization,
        dynamicAttributes: draft.dynamicAttributes,
        media: draft.approvedMediaUrls.map((url, idx) => ({
          url,
          mediaType: "IMAGE" as const,
          isPrimary: idx === 0,
          sortOrder: idx,
          altText: `${draft.title} - Photo ${idx + 1}`,
        })),
        amenityIds: [],
      });

      // Persist non-public import provenance metadata safely inside dynamicAttributes._importMeta
      const persistedProp = await prisma.property.findUnique({
        where: { id: saved.id },
        select: { dynamicAttributes: true, title: true },
      });
      const existingDyn =
        persistedProp?.dynamicAttributes && typeof persistedProp.dynamicAttributes === "object"
          ? (persistedProp.dynamicAttributes as Record<string, unknown>)
          : {};
      await prisma.property.update({
        where: { id: saved.id },
        data: {
          status: "DRAFT", // Explicit belt-and-suspenders enforcement
          dynamicAttributes: {
            ...existingDyn,
            _importMeta: {
              externalSourceId: draft.externalSourceId,
              sourceOrganization: draft.sourceOrganization,
              publicationPermissionRef: draft.publicationPermissionRef,
              importBatchId,
              importedAt: new Date().toISOString(),
              importedByUserId: actor.userId,
            },
          },
        },
      });

      createdDrafts.push({
        rowNumber: draft.rowNumber,
        externalSourceId: draft.externalSourceId,
        propertyId: saved.id,
        referenceCode: saved.referenceCode,
        slug: saved.slug,
        title: persistedProp?.title ?? draft.title,
        status: "DRAFT",
      });
    } catch (err) {
      creationErrors.push({
        rowNumber: draft.rowNumber,
        externalSourceId: draft.externalSourceId,
        error: err instanceof Error ? err.message : "Failed to create draft property.",
      });
    }
  }

  if (createdDrafts.length > 0) {
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.property.bulk_import_drafts",
        entityType: "Property",
        entityId: createdDrafts[0]!.propertyId,
        nextState: {
          importBatchId,
          totalRows: validation.totalRows,
          createdDraftCount: createdDrafts.length,
          invalidRowsCount: validation.invalidRowsCount,
          duplicateExternalIdCount: validation.duplicateExternalIdCount,
          creationErrorCount: creationErrors.length,
          createdPropertyIds: createdDrafts.map((d) => d.propertyId),
        },
      },
    });

    revalidatePropertySurfaces();
  }

  return {
    mode: "IMPORT_DRAFTS",
    importBatchId,
    wroteToDatabase: createdDrafts.length > 0,
    validation,
    createdDrafts,
    creationErrors,
  };
}
