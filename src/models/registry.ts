import mongoose, { Schema, type Model } from "mongoose";
import {
  SCHEMA_ENUMS,
  SCHEMA_MODELS,
  type FieldMeta,
  type ModelMeta,
} from "@/lib/db/schema-metadata";

export type GenericMongoDoc = Record<string, unknown> & {
  _id: string;
  id: string;
};

const GEOJSON_POINT_MODELS = new Set([
  "Property",
  "Project",
  "Location",
  "City",
  "Locality",
  "SubLocality",
]);

function toCollectionName(modelName: string): string {
  // Convert PascalCase model name to snake_case collection name (e.g. PlatformFeatureFlag -> platform_feature_flags)
  const snake = modelName
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase();
  if (snake.endsWith("y") && !snake.endsWith("ey") && !snake.endsWith("ay")) {
    return `${snake.slice(0, -1)}ies`;
  }
  if (snake.endsWith("s") || snake.endsWith("x") || snake.endsWith("ch")) {
    return `${snake}`;
  }
  return `${snake}s`;
}

function mapFieldToMongooseDefinition(field: FieldMeta): Record<string, unknown> {
  let baseSchemaType: unknown = Schema.Types.Mixed;

  if (field.type === "String" || field.isEnum) {
    baseSchemaType = String;
  } else if (
    field.type === "Int" ||
    field.type === "Float" ||
    field.type === "Decimal"
  ) {
    baseSchemaType = Number;
  } else if (field.type === "Boolean") {
    baseSchemaType = Boolean;
  } else if (field.type === "DateTime") {
    baseSchemaType = Date;
  } else if (field.type === "Json") {
    baseSchemaType = Schema.Types.Mixed;
  }

  if (field.isList) {
    return {
      type: [baseSchemaType],
      default: field.defaultKind === "literal" ? field.defaultVal : [],
    };
  }

  const def: Record<string, unknown> = {
    type: baseSchemaType,
  };

  if (field.isEnum && SCHEMA_ENUMS[field.type as keyof typeof SCHEMA_ENUMS]) {
    const enumValues = [
      ...SCHEMA_ENUMS[field.type as keyof typeof SCHEMA_ENUMS],
    ];
    if (field.isOptional) {
      def.enum = [...enumValues, null];
    } else {
      def.enum = enumValues;
    }
  }

  if (field.defaultKind === "now") {
    def.default = () => new Date();
  } else if (
    field.defaultKind === "literal" &&
    field.defaultVal !== undefined
  ) {
    def.default = field.defaultVal;
  } else if (field.isOptional) {
    def.default = null;
  }

  return def;
}

function buildMongooseSchemaForModel(meta: ModelMeta): Schema<GenericMongoDoc> {
  const schemaFields: Record<string, unknown> = {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
  };

  for (const field of Object.values(meta.fields)) {
    if (field.isModelRelation) continue;
    if (field.name === "id") continue;
    schemaFields[field.name] = mapFieldToMongooseDefinition(field);
  }

  if (GEOJSON_POINT_MODELS.has(meta.name)) {
    schemaFields.locationPoint = {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
      },
    };
  }

  const schema = new Schema<GenericMongoDoc>(schemaFields as never, {
    collection: toCollectionName(meta.name),
    strict: false,
    minimize: false,
    versionKey: false,
    id: false,
  });

  // Apply unique and compound indexes from schema metadata
  const registeredIndexKeys = new Set<string>();

  for (const uniqueCols of meta.uniques) {
    const validCols = uniqueCols.filter(
      (c) => meta.fields[c] && !meta.fields[c].isModelRelation
    );
    if (validCols.length === 0) continue;
    const spec: Record<string, 1> = {};
    const partialFilter: Record<string, Record<string, unknown>> = {};
    let hasOptionalCol = false;
    for (const col of validCols) {
      spec[col] = 1;
      const field = meta.fields[col];
      if (field?.isOptional) {
        hasOptionalCol = true;
        if (field.type === "String" || field.isEnum) {
          partialFilter[col] = { $type: "string" };
        } else if (
          field.type === "Int" ||
          field.type === "Float" ||
          field.type === "Decimal"
        ) {
          partialFilter[col] = { $type: "number" };
        } else if (field.type === "DateTime") {
          partialFilter[col] = { $type: "date" };
        } else {
          partialFilter[col] = { $exists: true };
        }
      }
    }
    const keySig = JSON.stringify(spec);
    if (!registeredIndexKeys.has(keySig)) {
      registeredIndexKeys.add(keySig);
      if (hasOptionalCol && Object.keys(partialFilter).length > 0) {
        schema.index(spec, {
          unique: true,
          partialFilterExpression: partialFilter,
        });
      } else {
        schema.index(spec, { unique: true, sparse: true });
      }
    }
  }

  for (const idxCols of meta.indexes) {
    const validCols = idxCols.filter(
      (c) => meta.fields[c] && !meta.fields[c].isModelRelation
    );
    if (validCols.length === 0) continue;
    const spec: Record<string, 1> = {};
    for (const col of validCols) spec[col] = 1;
    const keySig = JSON.stringify(spec);
    if (!registeredIndexKeys.has(keySig)) {
      registeredIndexKeys.add(keySig);
      schema.index(spec);
    }
  }

  // Geospatial 2dsphere index for coordinate-bearing models (Phase 10)
  if (GEOJSON_POINT_MODELS.has(meta.name)) {
    schema.index({ locationPoint: "2dsphere" }, { sparse: true });
  }

  // Additional high-frequency search, dashboard & governance compound indexes (Phase 9, 15 & 49)
  if (meta.name === "Property") {
    schema.index({
      status: 1,
      deletedAt: 1,
      transactionType: 1,
      category: 1,
      price: 1,
    });
    schema.index({
      status: 1,
      deletedAt: 1,
      isFeatured: -1,
      publishedAt: -1,
    });
    schema.index({ ownerId: 1, status: 1, deletedAt: 1, updatedAt: -1 });
    schema.index({ organizationId: 1, status: 1, deletedAt: 1, updatedAt: -1 });
    schema.index({ locationId: 1, status: 1, deletedAt: 1 });
  } else if (meta.name === "Enquiry") {
    schema.index({ propertyId: 1, createdAt: -1 });
    schema.index({ status: 1, createdAt: -1 });
  } else if (meta.name === "Lead") {
    schema.index({ assignedToId: 1, status: 1, createdAt: -1 });
    schema.index({ organizationId: 1, status: 1, createdAt: -1 });
  } else if (meta.name === "AuditLog") {
    schema.index({ createdAt: -1 });
    schema.index({ entityType: 1, entityId: 1, createdAt: -1 });
  }

  return schema;
}

const modelCache = new Map<string, Model<GenericMongoDoc>>();

export function getMongooseModel(modelName: string): Model<GenericMongoDoc> {
  const existing = modelCache.get(modelName);
  if (existing) return existing;

  const meta = SCHEMA_MODELS[modelName];
  if (!meta) {
    throw new Error(`Unknown BhumiSetu Mongoose model "${modelName}".`);
  }

  const compiled =
    (mongoose.models[modelName] as Model<GenericMongoDoc> | undefined) ??
    mongoose.model<GenericMongoDoc>(
      modelName,
      buildMongooseSchemaForModel(meta),
      toCollectionName(meta.name)
    );

  modelCache.set(modelName, compiled);
  return compiled;
}

export function getAllMongooseModels(): Record<string, Model<GenericMongoDoc>> {
  const all: Record<string, Model<GenericMongoDoc>> = {};
  for (const modelName of Object.keys(SCHEMA_MODELS)) {
    all[modelName] = getMongooseModel(modelName);
  }
  return all;
}

/**
 * Helper to compute a valid GeoJSON Point ([longitude, latitude]) when numeric
 * latitude and longitude are present and within valid WGS84 bounds.
 */
export function buildGeoJsonPoint(
  longitude: unknown,
  latitude: unknown
): { type: "Point"; coordinates: [number, number] } | undefined {
  const lng = typeof longitude === "number" ? longitude : Number(longitude);
  const lat = typeof latitude === "number" ? latitude : Number(latitude);
  if (
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    longitude === null ||
    latitude === null ||
    longitude === undefined ||
    latitude === undefined
  ) {
    return undefined;
  }
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
    return undefined;
  }
  return {
    type: "Point",
    coordinates: [lng, lat],
  };
}
