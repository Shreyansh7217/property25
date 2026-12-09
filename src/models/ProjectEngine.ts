import mongoose, { Schema, type Model } from "mongoose";

/**
 * BE-04 Compatible MongoDB / Mongoose Models for Extended Project Engine Entities
 * (Phases 04, 05, 12, 14, 17–25, 46).
 *
 * Reuses existing MongoDB Atlas connection and Mongoose driver while keeping
 * existing `projects`, `organizations`, `towers`, and `units` collections 100% intact.
 */

export interface ProjectPhaseDoc {
  _id: string;
  id: string;
  projectId: string;
  phaseName: string;
  phaseNumber: number;
  phaseStatus: "PLANNED" | "ACTIVE" | "COMPLETED" | "ON_HOLD";
  isReraRegisteredSeparately: boolean;
  reraRegistrationNo: string | null;
  reraState: string | null;
  reraAuthority: string | null;
  reraVerificationStatus:
    | "NOT_CHECKED"
    | "VERIFIED"
    | "NEEDS_REVIEW"
    | "NOT_FOUND"
    | "NOT_APPLICABLE";
  reraPortalUrl: string | null;
  reraLastCheckedAt: Date | null;
  startDate: Date | null;
  possessionDate: Date | null;
  notes: string | null;
  displayOrder: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UnitConfigurationDoc {
  _id: string;
  id: string;
  projectId: string;
  phaseId: string | null;
  towerId: string | null;
  configurationLabel: string;
  propertyCategory: "RESIDENTIAL" | "COMMERCIAL" | "LAND_PLOTS" | "MIXED_USE" | "INDUSTRIAL";
  propertyType: string;
  bhkConfig: number | null;
  bathrooms: number | null;
  carpetAreaSqft: number | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  plotAreaSqft: number | null;
  areaUnit: "SQFT" | "SQMT" | "SQYD" | "ACRES";
  pricingMode: "EXACT" | "RANGE" | "STARTING_FROM" | "PRICE_ON_REQUEST";
  priceMin: number | null;
  priceMax: number | null;
  priceBasis: string | null;
  pricingSource: string | null;
  priceUpdatedAt: Date | null;
  floorPlanAssetId: string | null;
  floorPlanUrl: string | null;
  floorPlanLabel: string | null;
  availableUnitsCount: number | null;
  isPublished: boolean;
  displayOrder: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectMediaItemDoc {
  _id: string;
  id: string;
  projectId: string;
  phaseId: string | null;
  towerId: string | null;
  configurationId: string | null;
  assetId: string | null;
  url: string;
  title: string;
  caption: string | null;
  altText: string | null;
  mediaKind:
    | "GALLERY"
    | "FLOOR_PLAN"
    | "BROCHURE"
    | "MASTER_PLAN"
    | "RERA_DOCUMENT"
    | "CONSTRUCTION_PHOTO"
    | "VIDEO";
  galleryCategory:
    | "COVER"
    | "EXTERIOR"
    | "AMENITIES"
    | "INTERIORS"
    | "MASTER_PLAN"
    | "CONSTRUCTION_UPDATE"
    | "SAMPLE_UNIT"
    | "RENDERING"
    | null;
  mediaAuthenticity:
    | "ACTUAL_PHOTOGRAPH"
    | "ARCHITECTURAL_RENDERING"
    | "SANCTIONED_DRAWING"
    | "OFFICIAL_DOCUMENT";
  language: string | null;
  documentVersion: string | null;
  visibility: "PUBLIC_APPROVED" | "INTERNAL_PRIVATE";
  sourceAttribution: string | null;
  isPrimary: boolean;
  displayOrder: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectConstructionUpdateDoc {
  _id: string;
  id: string;
  projectId: string;
  phaseId: string | null;
  towerId: string | null;
  observationDate: Date;
  title: string;
  statusDescription: string;
  milestoneStage:
    | "LAND_CLEARING"
    | "EXCAVATION"
    | "FOUNDATION"
    | "SUPERSTRUCTURE"
    | "MEP_FINISHING"
    | "OC_APPLIED"
    | "READY_FOR_HANDOVER"
    | "OTHER";
  informationKind: "OBSERVED_SITE_FACT" | "PLANNED_SCHEDULE";
  mediaUrls: string[];
  mediaAssetIds: string[];
  source: string;
  submittedByUserId: string | null;
  publicationStatus: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const projectPhaseSchema = new Schema<ProjectPhaseDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    phaseName: { type: String, required: true },
    phaseNumber: { type: Number, default: 1 },
    phaseStatus: {
      type: String,
      enum: ["PLANNED", "ACTIVE", "COMPLETED", "ON_HOLD"],
      default: "PLANNED",
    },
    isReraRegisteredSeparately: { type: Boolean, default: false },
    reraRegistrationNo: { type: String, default: null },
    reraState: { type: String, default: null },
    reraAuthority: { type: String, default: null },
    reraVerificationStatus: {
      type: String,
      enum: ["NOT_CHECKED", "VERIFIED", "NEEDS_REVIEW", "NOT_FOUND", "NOT_APPLICABLE"],
      default: "NOT_CHECKED",
    },
    reraPortalUrl: { type: String, default: null },
    reraLastCheckedAt: { type: Date, default: null },
    startDate: { type: Date, default: null },
    possessionDate: { type: Date, default: null },
    notes: { type: String, default: null },
    displayOrder: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "project_phases", versionKey: false, id: false }
);
projectPhaseSchema.index({ projectId: 1, deletedAt: 1, displayOrder: 1 });
projectPhaseSchema.index(
  { projectId: 1, phaseName: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } }
);

const unitConfigurationSchema = new Schema<UnitConfigurationDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    phaseId: { type: String, default: null },
    towerId: { type: String, default: null },
    configurationLabel: { type: String, required: true },
    propertyCategory: {
      type: String,
      enum: ["RESIDENTIAL", "COMMERCIAL", "LAND_PLOTS", "MIXED_USE", "INDUSTRIAL"],
      default: "RESIDENTIAL",
    },
    propertyType: { type: String, required: true },
    bhkConfig: { type: Number, default: null },
    bathrooms: { type: Number, default: null },
    carpetAreaSqft: { type: Number, default: null },
    builtUpAreaSqft: { type: Number, default: null },
    superBuiltUpAreaSqft: { type: Number, default: null },
    plotAreaSqft: { type: Number, default: null },
    areaUnit: {
      type: String,
      enum: ["SQFT", "SQMT", "SQYD", "ACRES"],
      default: "SQFT",
    },
    pricingMode: {
      type: String,
      enum: ["EXACT", "RANGE", "STARTING_FROM", "PRICE_ON_REQUEST"],
      default: "PRICE_ON_REQUEST",
    },
    priceMin: { type: Number, default: null },
    priceMax: { type: Number, default: null },
    priceBasis: { type: String, default: null },
    pricingSource: { type: String, default: null },
    priceUpdatedAt: { type: Date, default: null },
    floorPlanAssetId: { type: String, default: null },
    floorPlanUrl: { type: String, default: null },
    floorPlanLabel: { type: String, default: null },
    availableUnitsCount: { type: Number, default: null },
    isPublished: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "project_unit_configurations", versionKey: false, id: false }
);
unitConfigurationSchema.index({ projectId: 1, deletedAt: 1, displayOrder: 1 });
unitConfigurationSchema.index({ projectId: 1, towerId: 1 });
unitConfigurationSchema.index({ projectId: 1, phaseId: 1 });

const projectMediaItemSchema = new Schema<ProjectMediaItemDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    phaseId: { type: String, default: null },
    towerId: { type: String, default: null },
    configurationId: { type: String, default: null },
    assetId: { type: String, default: null },
    url: { type: String, required: true },
    title: { type: String, required: true },
    caption: { type: String, default: null },
    altText: { type: String, default: null },
    mediaKind: {
      type: String,
      enum: [
        "GALLERY",
        "FLOOR_PLAN",
        "BROCHURE",
        "MASTER_PLAN",
        "RERA_DOCUMENT",
        "CONSTRUCTION_PHOTO",
        "VIDEO",
      ],
      required: true,
    },
    galleryCategory: {
      type: String,
      enum: [
        "COVER",
        "EXTERIOR",
        "AMENITIES",
        "INTERIORS",
        "MASTER_PLAN",
        "CONSTRUCTION_UPDATE",
        "SAMPLE_UNIT",
        "RENDERING",
        null,
      ],
      default: null,
    },
    mediaAuthenticity: {
      type: String,
      enum: [
        "ACTUAL_PHOTOGRAPH",
        "ARCHITECTURAL_RENDERING",
        "SANCTIONED_DRAWING",
        "OFFICIAL_DOCUMENT",
      ],
      default: "ACTUAL_PHOTOGRAPH",
    },
    language: { type: String, default: "English" },
    documentVersion: { type: String, default: null },
    visibility: {
      type: String,
      enum: ["PUBLIC_APPROVED", "INTERNAL_PRIVATE"],
      default: "INTERNAL_PRIVATE",
    },
    sourceAttribution: { type: String, default: null },
    isPrimary: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "project_media_items", versionKey: false, id: false }
);
projectMediaItemSchema.index({
  projectId: 1,
  mediaKind: 1,
  visibility: 1,
  displayOrder: 1,
});
projectMediaItemSchema.index({ configurationId: 1 });

const projectConstructionUpdateSchema = new Schema<ProjectConstructionUpdateDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    phaseId: { type: String, default: null },
    towerId: { type: String, default: null },
    observationDate: { type: Date, required: true },
    title: { type: String, required: true },
    statusDescription: { type: String, required: true },
    milestoneStage: {
      type: String,
      enum: [
        "LAND_CLEARING",
        "EXCAVATION",
        "FOUNDATION",
        "SUPERSTRUCTURE",
        "MEP_FINISHING",
        "OC_APPLIED",
        "READY_FOR_HANDOVER",
        "OTHER",
      ],
      default: "OTHER",
    },
    informationKind: {
      type: String,
      enum: ["OBSERVED_SITE_FACT", "PLANNED_SCHEDULE"],
      default: "OBSERVED_SITE_FACT",
    },
    mediaUrls: { type: [String], default: [] },
    mediaAssetIds: { type: [String], default: [] },
    source: { type: String, required: true },
    submittedByUserId: { type: String, default: null },
    publicationStatus: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
    deletedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "project_construction_updates", versionKey: false, id: false }
);
projectConstructionUpdateSchema.index({
  projectId: 1,
  publicationStatus: 1,
  observationDate: -1,
});

export const ProjectPhaseModel: Model<ProjectPhaseDoc> =
  (mongoose.models.ProjectPhase as Model<ProjectPhaseDoc> | undefined) ??
  mongoose.model<ProjectPhaseDoc>(
    "ProjectPhase",
    projectPhaseSchema,
    "project_phases"
  );

export const UnitConfigurationModel: Model<UnitConfigurationDoc> =
  (mongoose.models.UnitConfiguration as Model<UnitConfigurationDoc> | undefined) ??
  mongoose.model<UnitConfigurationDoc>(
    "UnitConfiguration",
    unitConfigurationSchema,
    "project_unit_configurations"
  );

export const ProjectMediaItemModel: Model<ProjectMediaItemDoc> =
  (mongoose.models.ProjectMediaItem as Model<ProjectMediaItemDoc> | undefined) ??
  mongoose.model<ProjectMediaItemDoc>(
    "ProjectMediaItem",
    projectMediaItemSchema,
    "project_media_items"
  );

export const ProjectConstructionUpdateModel: Model<ProjectConstructionUpdateDoc> =
  (mongoose.models.ProjectConstructionUpdate as Model<ProjectConstructionUpdateDoc> | undefined) ??
  mongoose.model<ProjectConstructionUpdateDoc>(
    "ProjectConstructionUpdate",
    projectConstructionUpdateSchema,
    "project_construction_updates"
  );
