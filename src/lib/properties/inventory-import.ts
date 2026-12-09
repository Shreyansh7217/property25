import {
  normalizeDisplayName,
  normalizeLocalityMatchKey,
} from "@/lib/locations/normalization";
import {
  validateDynamicFieldValues,
  type ResolvedPropertyField,
} from "@/modules/taxonomy/field-engine";
import { normalizeLocationAliasText } from "@/validations/locations";
import type { ListingPurposeCodeValue } from "@/validations/taxonomy";

/**
 * Pure Property Inventory Onboarding & Bulk Import Validation Engine (BE-03 Phases 25–30, 38, 44).
 *
 * Guarantees:
 * - Strict file size (2 MB) and row count (200 rows) bounds.
 * - Blocks spreadsheet formula injection (=, +, -, @, leading tab/CR) in imported text cells.
 * - Reuses property25's existing taxonomy, dynamic field engine, and canonical India locations.
 * - Rejects competitor hotlinks and unsafe URL schemes in media references.
 * - Flags exact externalSourceId duplicates (idempotent skip) and similar properties (manual review, never auto-merged).
 * - Imported properties ALWAYS enter as unpublished `DRAFT` records — NEVER auto-published to `ACTIVE`.
 */

export const MAX_PROPERTY_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_PROPERTY_IMPORT_ROWS = 200;

export const PROPERTY_IMPORT_COLUMNS = [
  "externalSourceId",
  "title",
  "listingPurpose",
  "category",
  "propertyType",
  "state",
  "district",
  "city",
  "locality",
  "privateAddress",
  "price",
  "priceFrequency",
  "bedrooms",
  "bathrooms",
  "area",
  "areaType",
  "furnishingStatus",
  "possessionStatus",
  "description",
  "approvedMediaUrls",
  "sourceOrganization",
  "publicationPermissionRef",
  "dynamicAttributesJson",
] as const;

export type PropertyImportColumn = (typeof PROPERTY_IMPORT_COLUMNS)[number];

const HEADER_ALIASES: Record<string, PropertyImportColumn> = {
  externalsourceid: "externalSourceId",
  externalsourcereference: "externalSourceId",
  sourceref: "externalSourceId",
  title: "title",
  propertytitle: "title",
  listingpurpose: "listingPurpose",
  purpose: "listingPurpose",
  category: "category",
  propertycategory: "category",
  propertytype: "propertyType",
  propertysubtype: "propertyType",
  subtype: "propertyType",
  state: "state",
  stateut: "state",
  district: "district",
  city: "city",
  locality: "locality",
  privateaddress: "privateAddress",
  additionallocationdescription: "privateAddress",
  address: "privateAddress",
  price: "price",
  propertyprice: "price",
  pricefrequency: "priceFrequency",
  priceunitperiod: "priceFrequency",
  bedrooms: "bedrooms",
  bhk: "bedrooms",
  bathrooms: "bathrooms",
  area: "area",
  areatype: "areaType",
  furnishingstatus: "furnishingStatus",
  furnishing: "furnishingStatus",
  possessionstatus: "possessionStatus",
  possession: "possessionStatus",
  description: "description",
  approvedmediaurls: "approvedMediaUrls",
  approvedmediareferences: "approvedMediaUrls",
  mediaurls: "approvedMediaUrls",
  sourceorganization: "sourceOrganization",
  sourceorg: "sourceOrganization",
  publicationpermissionref: "publicationPermissionRef",
  publicationpermissionreference: "publicationPermissionRef",
  permissionref: "publicationPermissionRef",
  dynamicattributesjson: "dynamicAttributesJson",
  dynamicattributes: "dynamicAttributesJson",
};

const BLOCKED_COMPETITOR_MEDIA_HOSTS = new Set([
  "99acres.com",
  "static.99acres.com",
  "mediacdn.99acres.com",
  "magicbricks.com",
  "img.staticmb.com",
  "housing.com",
  "housing-images.n7net.in",
  "nobroker.in",
  "images.nobroker.in",
  "squareyards.com",
  "img.squareyards.com",
  "makaan.com",
  "commonfloor.com",
]);

const VALID_PURPOSES = new Set<ListingPurposeCodeValue>(["BUY", "RENT", "LEASE"]);
const VALID_PRICE_FREQUENCIES = new Set(["ONE_TIME", "MONTHLY", "YEARLY", "PER_SQFT"]);
const VALID_AREA_TYPES = new Set(["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT"]);
const VALID_FURNISHING = new Set(["UNFURNISHED", "SEMI_FURNISHED", "FULLY_FURNISHED"]);
const VALID_POSSESSION = new Set(["READY_TO_MOVE", "UNDER_CONSTRUCTION", "NEW_LAUNCH"]);

export interface RawPropertyImportRow {
  rowNumber: number;
  externalSourceId?: string;
  title?: string;
  listingPurpose?: string;
  category?: string;
  propertyType?: string;
  state?: string;
  district?: string;
  city?: string;
  locality?: string;
  privateAddress?: string;
  price?: string | number;
  priceFrequency?: string;
  bedrooms?: string | number | null;
  bathrooms?: string | number | null;
  area?: string | number;
  areaType?: string;
  furnishingStatus?: string;
  possessionStatus?: string;
  description?: string;
  approvedMediaUrls?: string | string[];
  sourceOrganization?: string;
  publicationPermissionRef?: string;
  dynamicAttributesJson?: string | Record<string, unknown>;
}

export interface PropertyImportRowError {
  rowNumber: number;
  externalSourceId: string;
  field: string;
  code: string;
  error: string;
  suggestedCorrection: string;
}

export interface PropertyImportDuplicateFlag {
  rowNumber: number;
  externalSourceId: string;
  title: string;
  kind: "DUPLICATE_EXTERNAL_ID" | "SIMILAR_EXISTING_PROPERTY";
  matchedPropertyId: string | null;
  matchedPropertyTitle: string | null;
  message: string;
}

export interface ValidatedPropertyDraftPayload {
  rowNumber: number;
  externalSourceId: string;
  sourceOrganization: string;
  publicationPermissionRef: string;
  title: string;
  description: string;
  listingPurposeCode: ListingPurposeCodeValue;
  categoryDefinitionId: string;
  categorySlug: string;
  propertyTypeDefinitionId: string;
  propertyTypeSlug: string;
  cityId: string;
  cityName: string;
  localityId: string;
  localityName: string;
  privateAddress: string | null;
  price: number;
  priceFrequency: "ONE_TIME" | "MONTHLY" | "YEARLY" | "PER_SQFT";
  bedrooms: number | null;
  bathrooms: number | null;
  carpetAreaSqft: number | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  plotAreaSqft: number | null;
  furnishingStatus: "UNFURNISHED" | "SEMI_FURNISHED" | "FULLY_FURNISHED" | null;
  possessionStatus: "READY_TO_MOVE" | "UNDER_CONSTRUCTION" | "NEW_LAUNCH" | null;
  approvedMediaUrls: string[];
  dynamicAttributes: Record<string, unknown>;
  /** Always strictly DRAFT — never auto-published */
  targetStatus: "DRAFT";
}

export interface PropertyImportCatalogContext {
  categories: ReadonlyArray<{
    id: string;
    code: string;
    slug: string;
    name: string;
    status: string;
  }>;
  propertyTypes: ReadonlyArray<{
    id: string;
    categoryId: string;
    code: string;
    slug: string;
    name: string;
    status: string;
    allowedPurposes: readonly ListingPurposeCodeValue[];
    requiredFields?: readonly ResolvedPropertyField[];
  }>;
  cities: ReadonlyArray<{
    id: string;
    name: string;
    slug: string;
    stateName: string;
    stateCode: string;
    isActive: boolean;
  }>;
  localities: ReadonlyArray<{
    id: string;
    cityId: string;
    name: string;
    slug: string;
    isActive: boolean;
  }>;
  localityAliases?: ReadonlyArray<{
    localityId: string;
    alias: string;
    normalizedAlias: string;
  }>;
  existingProperties: ReadonlyArray<{
    id: string;
    title: string;
    cityId?: string | null;
    city?: string | null;
    localityId?: string | null;
    locality?: string | null;
    propertyTypeSlug?: string | null;
    price: number;
    externalSourceId?: string | null;
  }>;
}

export interface PropertyImportValidationReport {
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  duplicateExternalIdCount: number;
  similarReviewFlagsCount: number;
  validDrafts: ValidatedPropertyDraftPayload[];
  errors: PropertyImportRowError[];
  duplicateFlags: PropertyImportDuplicateFlag[];
}

/**
 * Generates an empty, header-only RFC-4180 CSV template aligned strictly to the
 * property25 Property schema so operators never accidentally upload fake sample rows.
 */
export function buildPropertyImportCsvTemplate(): string {
  return `${PROPERTY_IMPORT_COLUMNS.join(",")}\n`;
}

/**
 * Detects OWASP spreadsheet formula injection payloads (`=`, `@`, `\t`, `\r`, or `+[a-z]`/`-[a-z]`).
 * Pure numeric strings (e.g. `12500000`) are allowed for numeric columns.
 */
export function containsFormulaInjection(raw: string): boolean {
  const trimmed = raw.trimStart();
  if (!trimmed) return false;
  if (/^[=@\t\r]/.test(trimmed)) return true;
  if (/^[+-]/.test(trimmed) && !/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Validates an approved media URL for property import:
 * - Accepts clean HTTPS URLs (non-competitor domains) or relative internal `/images/` / `/uploads/` paths
 * - Rejects `javascript:`, `data:`, `vbscript:`, plain `http://`, malformed URLs, and blocked competitor CDNs
 */
export function validateApprovedMediaUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl: string | null;
  error: string | null;
} {
  const clean = rawUrl.trim();
  if (!clean) return { valid: true, normalizedUrl: null, error: null };

  if (containsFormulaInjection(clean)) {
    return {
      valid: false,
      normalizedUrl: null,
      error: "Media URL contains disallowed spreadsheet formula characters.",
    };
  }

  if (clean.startsWith("/images/") || clean.startsWith("/uploads/")) {
    if (clean.includes("..")) {
      return {
        valid: false,
        normalizedUrl: null,
        error: "Relative media URL cannot contain path traversal segments.",
      };
    }
    return { valid: true, normalizedUrl: clean, error: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return {
      valid: false,
      normalizedUrl: null,
      error: `Invalid media URL "${clean}".`,
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      normalizedUrl: null,
      error: `Unsupported media URL protocol "${parsed.protocol}". Only approved HTTPS media URLs or internal /uploads/ paths are permitted.`,
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  for (const blocked of BLOCKED_COMPETITOR_MEDIA_HOSTS) {
    if (host === blocked || host.endsWith(`.${blocked}`)) {
      return {
        valid: false,
        normalizedUrl: null,
        error: `Media host "${parsed.hostname}" is a restricted external marketplace domain. Upload authorized media via property25 Media Library first.`,
      };
    }
  }

  return { valid: true, normalizedUrl: parsed.toString(), error: null };
}

/**
 * Safe RFC-4180 CSV parser handling quoted commas, escaped quotes, and CRLF/LF newlines.
 */
export function parsePropertyImportCsv(csvText: string): {
  rows: RawPropertyImportRow[];
  parseError: string | null;
} {
  const byteSize = Buffer.byteLength(csvText, "utf8");
  if (byteSize > MAX_PROPERTY_IMPORT_BYTES) {
    return {
      rows: [],
      parseError: `Import file exceeds maximum limit of ${MAX_PROPERTY_IMPORT_BYTES / (1024 * 1024)} MB.`,
    };
  }

  const cleanText = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleanText) {
    return { rows: [], parseError: "CSV content is empty." };
  }

  const records: string[][] = [];
  let currentField = "";
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i]!;
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  if (inQuotes) {
    return { rows: [], parseError: "Malformed CSV: unterminated quoted field." };
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    records.push(currentRow);
  }

  if (records.length < 2) {
    return {
      rows: [],
      parseError: "CSV must include a header row and at least one property data row.",
    };
  }

  const rawHeaders = records[0]!;
  const mappedHeaders: Array<PropertyImportColumn | null> = rawHeaders.map((h) => {
    const norm = h.toLowerCase().replace(/[^a-z0-9]/g, "");
    return HEADER_ALIASES[norm] ?? null;
  });

  if (!mappedHeaders.includes("title") || !mappedHeaders.includes("city")) {
    return {
      rows: [],
      parseError:
        "CSV header row is missing required columns (at minimum externalSourceId, title, listingPurpose, category, propertyType, city, locality, price, area).",
    };
  }

  const dataRecords = records
    .slice(1)
    .filter((row) => row.some((cell) => cell.trim().length > 0));

  if (dataRecords.length > MAX_PROPERTY_IMPORT_ROWS) {
    return {
      rows: [],
      parseError: `Import contains ${dataRecords.length} rows, exceeding the safe maximum of ${MAX_PROPERTY_IMPORT_ROWS} rows per batch.`,
    };
  }

  const rows: RawPropertyImportRow[] = dataRecords.map((cells, idx) => {
    const rowObj: RawPropertyImportRow = { rowNumber: idx + 2 };
    mappedHeaders.forEach((col, colIdx) => {
      if (!col) return;
      const val = (cells[colIdx] ?? "").trim();
      if (val !== "") {
        (rowObj as unknown as Record<string, unknown>)[col] = val;
      }
    });
    return rowObj;
  });

  return { rows, parseError: null };
}

function parseOptionalNonNegInt(val: string | number | null | undefined): number | null {
  if (val === undefined || val === null || String(val).trim() === "") return null;
  const num = Number(String(val).trim());
  if (!Number.isInteger(num) || num < 0) return Number.NaN;
  return num;
}

function parsePositiveNumber(val: string | number | null | undefined): number {
  if (val === undefined || val === null || String(val).trim() === "") return Number.NaN;
  const cleaned = String(val).replace(/,/g, "").trim();
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : Number.NaN;
}

/**
 * Validates every imported property row against the active taxonomy, canonical India
 * city/locality directory, dynamic field requirements, media policy, formula-injection guard,
 * and duplicate detection rules. Produces ZERO database writes.
 */
export function validatePropertyImportRows(
  rows: readonly RawPropertyImportRow[],
  catalog: PropertyImportCatalogContext
): PropertyImportValidationReport {
  const validDrafts: ValidatedPropertyDraftPayload[] = [];
  const errors: PropertyImportRowError[] = [];
  const duplicateFlags: PropertyImportDuplicateFlag[] = [];

  const activeCategories = catalog.categories.filter((c) => c.status === "ACTIVE");
  const activeTypes = catalog.propertyTypes.filter((t) => t.status === "ACTIVE");
  const activeCities = catalog.cities.filter((c) => c.isActive);
  const activeLocalities = catalog.localities.filter((l) => l.isActive);
  const localityAliases = catalog.localityAliases ?? [];

  const existingExternalIds = new Map<string, { id: string; title: string }>();
  for (const prop of catalog.existingProperties) {
    if (prop.externalSourceId) {
      existingExternalIds.set(prop.externalSourceId.trim().toLowerCase(), {
        id: prop.id,
        title: prop.title,
      });
    }
  }
  const seenBatchExternalIds = new Set<string>();
  let invalidRowsCount = 0;

  for (const row of rows) {
    const rowErrors: PropertyImportRowError[] = [];
    const extId = String(row.externalSourceId ?? "").trim();
    const pushError = (
      field: string,
      code: string,
      error: string,
      suggestedCorrection: string
    ) => {
      rowErrors.push({
        rowNumber: row.rowNumber,
        externalSourceId: extId || `(row-${row.rowNumber})`,
        field,
        code,
        error,
        suggestedCorrection,
      });
    };

    // 1. Formula injection guard on all text cells (Phase 38)
    const textChecks: Array<[string, unknown]> = [
      ["externalSourceId", row.externalSourceId],
      ["title", row.title],
      ["privateAddress", row.privateAddress],
      ["description", row.description],
      ["sourceOrganization", row.sourceOrganization],
      ["publicationPermissionRef", row.publicationPermissionRef],
      ["city", row.city],
      ["locality", row.locality],
    ];
    for (const [field, val] of textChecks) {
      if (typeof val === "string" && containsFormulaInjection(val)) {
        pushError(
          field,
          "FORMULA_INJECTION_BLOCKED",
          `Field "${field}" starts with a disallowed spreadsheet formula character.`,
          "Remove leading =, +, -, @, or tab characters from plain-text fields."
        );
      }
    }

    // 2. Provenance & duplicate externalSourceId (Phases 25, 28, 29)
    if (!extId || extId.length < 2) {
      pushError(
        "externalSourceId",
        "MISSING_EXTERNAL_ID",
        "External Source Reference is required for idempotent onboarding.",
        "Supply a stable partner or source identifier (e.g. PARTNER-BLR-1042)."
      );
    } else {
      const extKey = extId.toLowerCase();
      const existingDup = existingExternalIds.get(extKey);
      if (existingDup) {
        duplicateFlags.push({
          rowNumber: row.rowNumber,
          externalSourceId: extId,
          title: String(row.title ?? ""),
          kind: "DUPLICATE_EXTERNAL_ID",
          matchedPropertyId: existingDup.id,
          matchedPropertyTitle: existingDup.title,
          message: `External source ID "${extId}" already exists as "${existingDup.title}" (${existingDup.id}); skipped idempotently.`,
        });
        pushError(
          "externalSourceId",
          "DUPLICATE_EXTERNAL_ID",
          `Duplicate externalSourceId "${extId}" already exists in the database.`,
          "Skip re-importing this listing or update the existing draft through Admin Property Editor."
        );
      } else if (seenBatchExternalIds.has(extKey)) {
        duplicateFlags.push({
          rowNumber: row.rowNumber,
          externalSourceId: extId,
          title: String(row.title ?? ""),
          kind: "DUPLICATE_EXTERNAL_ID",
          matchedPropertyId: null,
          matchedPropertyTitle: null,
          message: `Duplicate externalSourceId "${extId}" repeated within the same import batch.`,
        });
        pushError(
          "externalSourceId",
          "DUPLICATE_EXTERNAL_ID",
          `Duplicate externalSourceId "${extId}" appears multiple times in this file.`,
          "Keep only one row per unique externalSourceId."
        );
      }
      seenBatchExternalIds.add(extKey);
    }

    const sourceOrganization = normalizeDisplayName(String(row.sourceOrganization ?? ""));
    if (sourceOrganization.length < 2) {
      pushError(
        "sourceOrganization",
        "MISSING_SOURCE_PROVENANCE",
        "Source Organization is required for verified property provenance.",
        "Specify the verified developer, agency, or owner organization name."
      );
    }

    const publicationPermissionRef = normalizeDisplayName(
      String(row.publicationPermissionRef ?? "")
    );
    if (publicationPermissionRef.length < 2) {
      pushError(
        "publicationPermissionRef",
        "MISSING_PERMISSION_REF",
        "Publication Permission Reference is required before importing inventory.",
        "Provide the signed mandate, RERA authorization, or partner feed agreement reference."
      );
    }

    // 3. Title & Description
    const title = normalizeDisplayName(String(row.title ?? ""));
    if (title.length < 8 || title.length > 160) {
      pushError(
        "title",
        "INVALID_TITLE",
        "Property title must be between 8 and 160 characters.",
        "Enter a concise factual listing title (e.g. '3 BHK Apartment in Whitefield')."
      );
    }

    const description = normalizeDisplayName(String(row.description ?? ""));
    if (description.length < 20 || description.length > 5000) {
      pushError(
        "description",
        "INVALID_DESCRIPTION",
        "Property description must be between 20 and 5000 characters.",
        "Provide an accurate description covering layout, specifications, and locality."
      );
    }

    // 4. Listing Purpose, Category & Subtype (Phase 28)
    const rawPurpose = String(row.listingPurpose ?? "").trim().toUpperCase();
    const purpose = VALID_PURPOSES.has(rawPurpose as ListingPurposeCodeValue)
      ? (rawPurpose as ListingPurposeCodeValue)
      : null;
    if (!purpose) {
      pushError(
        "listingPurpose",
        "INVALID_PURPOSE",
        `Unsupported listing purpose "${row.listingPurpose ?? ""}".`,
        "Use one of: BUY, RENT, LEASE."
      );
    }

    const rawCat = String(row.category ?? "").trim().toLowerCase();
    const matchedCategory = activeCategories.find(
      (c) =>
        c.slug.toLowerCase() === rawCat ||
        c.code.toLowerCase() === rawCat ||
        c.name.toLowerCase() === rawCat
    );
    if (!matchedCategory) {
      pushError(
        "category",
        "INVALID_CATEGORY",
        `Unknown property category "${row.category ?? ""}".`,
        `Use an active category slug: ${activeCategories.map((c) => c.slug).join(", ")}.`
      );
    }

    const rawType = String(row.propertyType ?? "").trim().toLowerCase();
    const matchedType = activeTypes.find(
      (t) =>
        t.slug.toLowerCase() === rawType ||
        t.code.toLowerCase() === rawType ||
        t.name.toLowerCase() === rawType
    );
    if (!matchedType) {
      pushError(
        "propertyType",
        "INVALID_SUBTYPE",
        `Unknown property subtype "${row.propertyType ?? ""}".`,
        "Provide a valid property25 property type slug (e.g. apartment, villa, commercial-office, residential-plot)."
      );
    } else {
      if (matchedCategory && matchedType.categoryId !== matchedCategory.id) {
        pushError(
          "propertyType",
          "SUBTYPE_CATEGORY_MISMATCH",
          `Property subtype "${matchedType.name}" does not belong to category "${matchedCategory.name}".`,
          "Align propertyType with its parent category."
        );
      }
      if (purpose && !matchedType.allowedPurposes.includes(purpose)) {
        pushError(
          "listingPurpose",
          "PURPOSE_NOT_SUPPORTED_FOR_SUBTYPE",
          `Property subtype "${matchedType.name}" does not support listing purpose "${purpose}".`,
          `Use a supported purpose for ${matchedType.name}: ${matchedType.allowedPurposes.join(", ")}.`
        );
      }
    }

    // 5. Canonical City & Locality Resolution (Strict — unknown locality rejected!)
    const rawCity = String(row.city ?? "").trim();
    const normCity = normalizeLocationAliasText(rawCity);
    const rawState = String(row.state ?? "").trim();
    const normState = rawState ? normalizeLocationAliasText(rawState) : "";

    let cityCandidates = activeCities.filter(
      (c) =>
        c.id === rawCity ||
        c.slug.toLowerCase() === rawCity.toLowerCase() ||
        normalizeLocationAliasText(c.name) === normCity
    );
    if (cityCandidates.length > 1 && normState) {
      cityCandidates = cityCandidates.filter(
        (c) =>
          c.stateCode.toLowerCase() === rawState.toLowerCase() ||
          normalizeLocationAliasText(c.stateName) === normState
      );
    }

    const matchedCity = cityCandidates.length === 1 ? cityCandidates[0]! : null;
    if (!matchedCity) {
      pushError(
        "city",
        cityCandidates.length > 1 ? "AMBIGUOUS_CITY" : "UNKNOWN_CITY",
        cityCandidates.length > 1
          ? `City "${rawCity}" matches multiple active cities. Specify state to disambiguate.`
          : `City "${rawCity}" was not found in the active India location directory.`,
        "Provide a canonical city name or slug along with its State/UT."
      );
    }

    const rawLocality = String(row.locality ?? "").trim();
    let matchedLocality: PropertyImportCatalogContext["localities"][number] | null = null;
    if (matchedCity) {
      const cityLocs = activeLocalities.filter((l) => l.cityId === matchedCity.id);
      const normLocKey = normalizeLocalityMatchKey(rawLocality);
      const normAliasKey = normalizeLocationAliasText(rawLocality);

      matchedLocality =
        cityLocs.find(
          (l) =>
            l.id === rawLocality ||
            l.slug.toLowerCase() === rawLocality.toLowerCase() ||
            l.name.toLowerCase() === rawLocality.toLowerCase() ||
            (normLocKey.length >= 2 && normalizeLocalityMatchKey(l.name) === normLocKey)
        ) ?? null;

      if (!matchedLocality && normAliasKey.length >= 2) {
        const cityLocIds = new Set(cityLocs.map((l) => l.id));
        const aliasHit = localityAliases.find(
          (a) =>
            cityLocIds.has(a.localityId) &&
            (a.normalizedAlias === normAliasKey ||
              normalizeLocalityMatchKey(a.alias) === normLocKey)
        );
        if (aliasHit) {
          matchedLocality = cityLocs.find((l) => l.id === aliasHit.localityId) ?? null;
        }
      }

      if (!matchedLocality) {
        pushError(
          "locality",
          "UNKNOWN_LOCALITY",
          `Locality "${rawLocality}" was not found under active city "${matchedCity.name}".`,
          "Use an approved canonical locality in that city or enrich localities first before bulk importing."
        );
      }
    }

    // 6. Price, Area & Specifications
    const price = parsePositiveNumber(row.price);
    if (!Number.isFinite(price)) {
      pushError(
        "price",
        "INVALID_PRICE",
        `Invalid property price "${row.price ?? ""}".`,
        "Enter a positive numeric amount in INR without currency symbols (e.g. 12500000)."
      );
    }

    const rawFreq = String(row.priceFrequency ?? "").trim().toUpperCase();
    const defaultFreq: ValidatedPropertyDraftPayload["priceFrequency"] =
      purpose === "RENT" || purpose === "LEASE" ? "MONTHLY" : "ONE_TIME";
    const priceFrequency = rawFreq
      ? VALID_PRICE_FREQUENCIES.has(rawFreq)
        ? (rawFreq as ValidatedPropertyDraftPayload["priceFrequency"])
        : null
      : defaultFreq;
    if (!priceFrequency) {
      pushError(
        "priceFrequency",
        "INVALID_PRICE_FREQUENCY",
        `Unsupported priceFrequency "${row.priceFrequency}".`,
        "Use ONE_TIME, MONTHLY, YEARLY, or PER_SQFT."
      );
    }

    const area = parsePositiveNumber(row.area);
    if (!Number.isFinite(area)) {
      pushError(
        "area",
        "INVALID_AREA",
        `Invalid property area "${row.area ?? ""}".`,
        "Enter a positive numeric area in square feet (e.g. 1450)."
      );
    }

    const rawAreaType = String(row.areaType ?? "").trim().toUpperCase();
    const defaultAreaType =
      matchedCategory?.slug === "land-plots" ? "PLOT" : "CARPET";
    const areaType = rawAreaType
      ? VALID_AREA_TYPES.has(rawAreaType)
        ? rawAreaType
        : null
      : defaultAreaType;
    if (!areaType) {
      pushError(
        "areaType",
        "INVALID_AREA_TYPE",
        `Unsupported areaType "${row.areaType}".`,
        "Use CARPET, BUILT_UP, SUPER_BUILT_UP, or PLOT."
      );
    }

    const bedrooms = parseOptionalNonNegInt(row.bedrooms);
    if (bedrooms !== null && Number.isNaN(bedrooms)) {
      pushError(
        "bedrooms",
        "INVALID_BEDROOMS",
        `Invalid bedrooms/BHK value "${row.bedrooms}".`,
        "Provide a non-negative whole number (e.g. 2, 3, 4) or leave empty for plots/commercial."
      );
    }

    const bathrooms = parseOptionalNonNegInt(row.bathrooms);
    if (bathrooms !== null && Number.isNaN(bathrooms)) {
      pushError(
        "bathrooms",
        "INVALID_BATHROOMS",
        `Invalid bathrooms value "${row.bathrooms}".`,
        "Provide a non-negative whole number or leave empty."
      );
    }

    const rawFurnishing = String(row.furnishingStatus ?? "").trim().toUpperCase();
    const furnishingStatus = rawFurnishing
      ? VALID_FURNISHING.has(rawFurnishing)
        ? (rawFurnishing as ValidatedPropertyDraftPayload["furnishingStatus"])
        : "INVALID"
      : null;
    if (furnishingStatus === "INVALID") {
      pushError(
        "furnishingStatus",
        "INVALID_FURNISHING",
        `Invalid furnishingStatus "${row.furnishingStatus}".`,
        "Use UNFURNISHED, SEMI_FURNISHED, or FULLY_FURNISHED."
      );
    }

    const rawPossession = String(row.possessionStatus ?? "").trim().toUpperCase();
    const possessionStatus = rawPossession
      ? VALID_POSSESSION.has(rawPossession)
        ? (rawPossession as ValidatedPropertyDraftPayload["possessionStatus"])
        : "INVALID"
      : null;
    if (possessionStatus === "INVALID") {
      pushError(
        "possessionStatus",
        "INVALID_POSSESSION",
        `Invalid possessionStatus "${row.possessionStatus}".`,
        "Use READY_TO_MOVE, UNDER_CONSTRUCTION, or NEW_LAUNCH."
      );
    }

    // 7. Approved Media URLs Validation
    const rawMediaList = Array.isArray(row.approvedMediaUrls)
      ? row.approvedMediaUrls
      : typeof row.approvedMediaUrls === "string" && row.approvedMediaUrls.trim()
        ? row.approvedMediaUrls.split(/[|;]/).map((s) => s.trim()).filter(Boolean)
        : [];
    const approvedMediaUrls: string[] = [];
    for (const candidateUrl of rawMediaList) {
      const check = validateApprovedMediaUrl(candidateUrl);
      if (!check.valid) {
        pushError(
          "approvedMediaUrls",
          "UNSUPPORTED_MEDIA_URL",
          check.error ?? `Unsupported media URL "${candidateUrl}".`,
          "Use approved HTTPS cloud storage URLs or internal /uploads/ media references."
        );
      } else if (check.normalizedUrl) {
        approvedMediaUrls.push(check.normalizedUrl);
      }
    }

    // 8. Dynamic Fields Validation via existing Taxonomy Field Engine (Phase 28 & Phase 44 Test 7)
    let parsedDynamicInput: Record<string, unknown> = {};
    if (row.dynamicAttributesJson !== undefined && row.dynamicAttributesJson !== "") {
      if (typeof row.dynamicAttributesJson === "string") {
        try {
          const parsedObj = JSON.parse(row.dynamicAttributesJson);
          if (parsedObj && typeof parsedObj === "object" && !Array.isArray(parsedObj)) {
            parsedDynamicInput = parsedObj as Record<string, unknown>;
          } else {
            pushError(
              "dynamicAttributesJson",
              "INVALID_DYNAMIC_JSON",
              "dynamicAttributesJson must be a JSON object.",
              'Provide a valid JSON object (e.g. {"road_width_ft": 40}).'
            );
          }
        } catch {
          pushError(
            "dynamicAttributesJson",
            "INVALID_DYNAMIC_JSON",
            "dynamicAttributesJson contains malformed JSON.",
            "Ensure valid JSON object syntax with double-quoted keys."
          );
        }
      } else if (typeof row.dynamicAttributesJson === "object" && row.dynamicAttributesJson !== null) {
        parsedDynamicInput = { ...row.dynamicAttributesJson };
      }
    }

    const carpetAreaSqft = areaType === "CARPET" && Number.isFinite(area) ? area : null;
    const builtUpAreaSqft = areaType === "BUILT_UP" && Number.isFinite(area) ? area : null;
    const superBuiltUpAreaSqft =
      areaType === "SUPER_BUILT_UP" && Number.isFinite(area) ? area : null;
    const plotAreaSqft = areaType === "PLOT" && Number.isFinite(area) ? area : null;

    let sanitizedDynamicAttributes: Record<string, unknown> = { ...parsedDynamicInput };
    if (matchedType && purpose && matchedType.requiredFields && matchedType.requiredFields.length > 0) {
      // Hydrate standard core columns into dynamic field map just like posting-service.ts
      const hydrated: Record<string, unknown> = { ...parsedDynamicInput };
      const hydrateIfEmpty = (key: string, value: unknown) => {
        if ((hydrated[key] === undefined || hydrated[key] === null || hydrated[key] === "") && value !== null && value !== undefined) {
          hydrated[key] = value;
        }
      };
      if (bedrooms !== null && !Number.isNaN(bedrooms)) {
        hydrateIfEmpty("bedrooms", bedrooms);
        if (bedrooms === 1) hydrateIfEmpty("bhk_config", "1_BHK");
        else if (bedrooms === 2) hydrateIfEmpty("bhk_config", "2_BHK");
        else if (bedrooms === 3) hydrateIfEmpty("bhk_config", "3_BHK");
        else if (bedrooms === 4) hydrateIfEmpty("bhk_config", "4_BHK");
        else if (bedrooms >= 5) hydrateIfEmpty("bhk_config", "5_PLUS_BHK");
      }
      if (bathrooms !== null && !Number.isNaN(bathrooms)) hydrateIfEmpty("bathrooms", bathrooms);
      if (carpetAreaSqft) {
        hydrateIfEmpty("carpet_area", { value: carpetAreaSqft, unit: "SQFT" });
        hydrateIfEmpty("carpet_area_sqft", carpetAreaSqft);
      }
      if (builtUpAreaSqft) {
        hydrateIfEmpty("built_up_area", { value: builtUpAreaSqft, unit: "SQFT" });
        hydrateIfEmpty("built_up_area_sqft", builtUpAreaSqft);
      }
      if (superBuiltUpAreaSqft) {
        hydrateIfEmpty("super_built_up_area", { value: superBuiltUpAreaSqft, unit: "SQFT" });
      }
      if (plotAreaSqft) {
        hydrateIfEmpty("plot_area", { value: plotAreaSqft, unit: "SQFT" });
        hydrateIfEmpty("plot_area_sqft", plotAreaSqft);
      }
      if (furnishingStatus && furnishingStatus !== "INVALID") {
        hydrateIfEmpty("furnishing", furnishingStatus);
        hydrateIfEmpty("furnishing_status", furnishingStatus);
      }
      if (possessionStatus && possessionStatus !== "INVALID") {
        hydrateIfEmpty("possession_status", possessionStatus);
      }
      if (Number.isFinite(price)) {
        if (purpose === "BUY") hydrateIfEmpty("sale_price", price);
        else hydrateIfEmpty("monthly_rent", price);
      }

      const dynResult = validateDynamicFieldValues(
        matchedType.requiredFields as ResolvedPropertyField[],
        purpose,
        hydrated
      );
      if (!dynResult.valid) {
        for (const [fieldKey, msg] of Object.entries(dynResult.fieldErrors)) {
          pushError(
            `dynamicAttributes.${fieldKey}`,
            "MISSING_OR_INVALID_DYNAMIC_FIELD",
            msg,
            `Provide valid "${fieldKey}" in dynamicAttributesJson or corresponding column.`
          );
        }
      } else {
        sanitizedDynamicAttributes = dynResult.sanitizedValues;
      }
    }

    if (rowErrors.length > 0) {
      invalidRowsCount += 1;
      errors.push(...rowErrors);
      continue;
    }

    // 9. Similarity Duplicate Review Signal (Phase 29 — flags for review, NEVER auto-merges!)
    if (matchedCity && matchedLocality && matchedType && Number.isFinite(price)) {
      const similar = catalog.existingProperties.find((existing) => {
        const sameCity =
          existing.cityId === matchedCity.id ||
          (existing.city && existing.city.toLowerCase() === matchedCity.name.toLowerCase());
        const sameLocality =
          existing.localityId === matchedLocality!.id ||
          (existing.locality &&
            normalizeLocalityMatchKey(existing.locality) ===
              normalizeLocalityMatchKey(matchedLocality!.name));
        const sameType =
          !existing.propertyTypeSlug ||
          existing.propertyTypeSlug.toLowerCase() === matchedType.slug.toLowerCase();
        const priceDiffRatio =
          existing.price > 0 ? Math.abs(existing.price - price) / existing.price : 1;
        return Boolean(sameCity && sameLocality && sameType && priceDiffRatio <= 0.1);
      });

      if (similar) {
        duplicateFlags.push({
          rowNumber: row.rowNumber,
          externalSourceId: extId,
          title,
          kind: "SIMILAR_EXISTING_PROPERTY",
          matchedPropertyId: similar.id,
          matchedPropertyTitle: similar.title,
          message: `Potential match with existing listing "${similar.title}" (${similar.id}) in ${matchedLocality.name}, ${matchedCity.name} at similar price. Flagged for admin review (not auto-merged).`,
        });
      }
    }

    validDrafts.push({
      rowNumber: row.rowNumber,
      externalSourceId: extId,
      sourceOrganization,
      publicationPermissionRef,
      title,
      description,
      listingPurposeCode: purpose!,
      categoryDefinitionId: matchedCategory!.id,
      categorySlug: matchedCategory!.slug,
      propertyTypeDefinitionId: matchedType!.id,
      propertyTypeSlug: matchedType!.slug,
      cityId: matchedCity!.id,
      cityName: matchedCity!.name,
      localityId: matchedLocality!.id,
      localityName: matchedLocality!.name,
      privateAddress: row.privateAddress ? normalizeDisplayName(row.privateAddress) : null,
      price,
      priceFrequency: priceFrequency!,
      bedrooms: bedrooms ?? null,
      bathrooms: bathrooms ?? null,
      carpetAreaSqft,
      builtUpAreaSqft,
      superBuiltUpAreaSqft,
      plotAreaSqft,
      furnishingStatus:
        furnishingStatus && furnishingStatus !== "INVALID" ? furnishingStatus : null,
      possessionStatus:
        possessionStatus && possessionStatus !== "INVALID" ? possessionStatus : null,
      approvedMediaUrls,
      dynamicAttributes: sanitizedDynamicAttributes,
      targetStatus: "DRAFT",
    });
  }

  return {
    totalRows: rows.length,
    validRowsCount: validDrafts.length,
    invalidRowsCount,
    duplicateExternalIdCount: duplicateFlags.filter(
      (f) => f.kind === "DUPLICATE_EXTERNAL_ID"
    ).length,
    similarReviewFlagsCount: duplicateFlags.filter(
      (f) => f.kind === "SIMILAR_EXISTING_PROPERTY"
    ).length,
    validDrafts,
    errors,
    duplicateFlags,
  };
}
