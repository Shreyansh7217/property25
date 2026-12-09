import mongoose, { Schema, type Document, type Model } from "mongoose";

/**
 * property25 — BE-11 Market Intelligence, Historical Price Snapshots &
 * Periodic Locality Aggregation MongoDB Models (Phases 04, 05, 06, 22, 38, 39).
 *
 * Strictly separates data categories so asking prices are NEVER confused with
 * verified closed registry transactions or modeled estimates.
 */

export type PricingDataCategory =
  | "LISTING_ASKING_PRICE"
  | "RENTAL_ASKING_PRICE"
  | "VERIFIED_TRANSACTION_PRICE"
  | "APPROVED_VALUATION_DATA"
  | "MODELED_ESTIMATE";

export type PricingSourceType =
  | "FIRST_PARTY_LISTING"
  | "AUTHORIZED_PARTNER_FEED"
  | "LICENSED_COMMERCIAL_DATA"
  | "OFFICIAL_PUBLIC_RECORD"
  | "APPROVED_APPRAISAL";

export type PricingVerificationStatus =
  | "OBSERVED_LISTING"
  | "UNVERIFIED_IMPORT"
  | "VERIFIED_RECORD"
  | "FLAGGED_REVIEW";

export type SnapshotEventType =
  | "FIRST_PUBLISHED"
  | "ASKING_PRICE_UPDATED"
  | "RENTAL_PRICE_UPDATED"
  | "LISTING_WITHDRAWN"
  | "LISTING_REPUBLISHED"
  | "AVAILABILITY_CHANGED"
  | "SCHEDULED_OBSERVATION"
  | "AUTHORIZED_IMPORT";

export type NormalizedListingPurpose = "SALE" | "RENT" | "LEASE" | "PG";

export type NormalizedAreaBasis =
  | "CARPET"
  | "BUILT_UP"
  | "SUPER_BUILT_UP"
  | "PLOT";

export type NormalizedPriceUnit =
  | "TOTAL_SALE_INR"
  | "MONTHLY_RENT_INR"
  | "ANNUAL_RENT_INR";

export interface PricingProvenanceSubdoc {
  sourceType: PricingSourceType;
  sourceName: string;
  sourceReference: string;
  originalRecordRef: string;
  observationDate: Date;
  acquiredAt: Date;
  verificationStatus: PricingVerificationStatus;
  dataQualityFlags: string[];
  licenseUsageRights: string;
  attributionText: string;
}

export interface PropertyPriceSnapshotDoc extends Document {
  snapshotId: string;
  dedupKey: string;
  propertyId: string;
  propertySlug: string | null;
  organizationId: string | null;
  observationTimestamp: Date;
  observationMonth: string; // YYYY-MM (UTC)
  eventType: SnapshotEventType;
  dataCategory: PricingDataCategory;
  askingPriceInr: number;
  priceUnit: NormalizedPriceUnit;
  normalizedSalePriceInr: number | null;
  normalizedMonthlyRentInr: number | null;
  listingPurpose: NormalizedListingPurpose;
  propertyCategory: string;
  propertyType: string;
  areaBasis: NormalizedAreaBasis | null;
  rawAreaValue: number | null;
  rawAreaUnit: string | null;
  normalizedAreaSqft: number | null;
  pricePerSqftInr: number | null;
  monthlyRentPerSqftInr: number | null;
  bedrooms: number | null;
  cityName: string;
  citySlug: string;
  localityName: string;
  localitySlug: string;
  canonicalCityId: string | null;
  canonicalLocalityId: string | null;
  latitude: number | null;
  longitude: number | null;
  publicationStatus: string;
  snapshotVersion: number;
  isFlaggedOutlier: boolean;
  outlierFlags: string[];
  provenance: PricingProvenanceSubdoc;
  createdAt: Date;
}

export interface LocalityMarketSnapshotDoc extends Document {
  snapshotId: string;
  citySlug: string;
  cityName: string;
  localitySlug: string;
  localityName: string;
  canonicalLocalityId: string | null;
  propertyCategory: string;
  listingPurpose: NormalizedListingPurpose;
  areaBasis: NormalizedAreaBasis;
  dataCategory: PricingDataCategory;
  periodKey: string; // YYYY-MM
  periodStart: Date;
  periodEnd: Date;
  observationCount: number;
  uniquePropertyCount: number;
  excludedOutlierCount: number;
  medianPricePerSqftInr: number | null;
  p25PricePerSqftInr: number | null;
  p75PricePerSqftInr: number | null;
  minPricePerSqftInr: number | null;
  maxPricePerSqftInr: number | null;
  medianAskingPriceInr: number | null;
  medianMonthlyRentInr: number | null;
  dataQualityStatus:
    | "SUFFICIENT_SAMPLE"
    | "LIMITED_SAMPLE"
    | "INSUFFICIENT_VERIFIED_DATA";
  sourceComposition: Array<{
    sourceType: PricingSourceType;
    count: number;
  }>;
  generatedAt: Date;
  aggregationVersion: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketIntelligenceJobRunDoc extends Document {
  runId: string;
  jobType:
    | "PROPERTY_SNAPSHOT_SWEEP"
    | "LOCALITY_AGGREGATION"
    | "HISTORICAL_BACKFILL"
    | "AUTHORIZED_MARKET_IMPORT";
  mode: "DRY_RUN" | "APPLY";
  status: "RUNNING" | "COMPLETED" | "FAILED";
  checkpointCursor: string | null;
  processedCount: number;
  insertedCount: number;
  skippedDuplicateCount: number;
  flaggedQualityCount: number;
  durationMs: number;
  triggeredBy: string;
  summary: Record<string, unknown>;
  errorSummary: string | null;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProvenanceSchema = new Schema<PricingProvenanceSubdoc>(
  {
    sourceType: {
      type: String,
      enum: [
        "FIRST_PARTY_LISTING",
        "AUTHORIZED_PARTNER_FEED",
        "LICENSED_COMMERCIAL_DATA",
        "OFFICIAL_PUBLIC_RECORD",
        "APPROVED_APPRAISAL",
      ],
      required: true,
    },
    sourceName: { type: String, required: true, trim: true },
    sourceReference: { type: String, required: true, trim: true },
    originalRecordRef: { type: String, required: true, trim: true },
    observationDate: { type: Date, required: true },
    acquiredAt: { type: Date, required: true },
    verificationStatus: {
      type: String,
      enum: [
        "OBSERVED_LISTING",
        "UNVERIFIED_IMPORT",
        "VERIFIED_RECORD",
        "FLAGGED_REVIEW",
      ],
      required: true,
    },
    dataQualityFlags: { type: [String], default: [] },
    licenseUsageRights: { type: String, required: true, trim: true },
    attributionText: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const PropertyPriceSnapshotSchema = new Schema<PropertyPriceSnapshotDoc>(
  {
    snapshotId: { type: String, required: true, unique: true, index: true },
    dedupKey: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, required: true, index: true },
    propertySlug: { type: String, default: null },
    organizationId: { type: String, default: null, index: true },
    observationTimestamp: { type: Date, required: true, index: true },
    observationMonth: { type: String, required: true, index: true },
    eventType: {
      type: String,
      enum: [
        "FIRST_PUBLISHED",
        "ASKING_PRICE_UPDATED",
        "RENTAL_PRICE_UPDATED",
        "LISTING_WITHDRAWN",
        "LISTING_REPUBLISHED",
        "AVAILABILITY_CHANGED",
        "SCHEDULED_OBSERVATION",
        "AUTHORIZED_IMPORT",
      ],
      required: true,
    },
    dataCategory: {
      type: String,
      enum: [
        "LISTING_ASKING_PRICE",
        "RENTAL_ASKING_PRICE",
        "VERIFIED_TRANSACTION_PRICE",
        "APPROVED_VALUATION_DATA",
        "MODELED_ESTIMATE",
      ],
      required: true,
      index: true,
    },
    askingPriceInr: { type: Number, required: true },
    priceUnit: {
      type: String,
      enum: ["TOTAL_SALE_INR", "MONTHLY_RENT_INR", "ANNUAL_RENT_INR"],
      required: true,
    },
    normalizedSalePriceInr: { type: Number, default: null },
    normalizedMonthlyRentInr: { type: Number, default: null },
    listingPurpose: {
      type: String,
      enum: ["SALE", "RENT", "LEASE", "PG"],
      required: true,
      index: true,
    },
    propertyCategory: { type: String, required: true, index: true },
    propertyType: { type: String, required: true, index: true },
    areaBasis: {
      type: String,
      enum: ["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT", null],
      default: null,
    },
    rawAreaValue: { type: Number, default: null },
    rawAreaUnit: { type: String, default: null },
    normalizedAreaSqft: { type: Number, default: null },
    pricePerSqftInr: { type: Number, default: null },
    monthlyRentPerSqftInr: { type: Number, default: null },
    bedrooms: { type: Number, default: null },
    cityName: { type: String, required: true, trim: true },
    citySlug: { type: String, required: true, trim: true, index: true },
    localityName: { type: String, required: true, trim: true },
    localitySlug: { type: String, required: true, trim: true, index: true },
    canonicalCityId: { type: String, default: null },
    canonicalLocalityId: { type: String, default: null, index: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    publicationStatus: { type: String, required: true, index: true },
    snapshotVersion: { type: Number, required: true, default: 1 },
    isFlaggedOutlier: { type: Boolean, required: true, default: false, index: true },
    outlierFlags: { type: [String], default: [] },
    provenance: { type: ProvenanceSchema, required: true },
  },
  {
    collection: "property_price_snapshots",
    timestamps: { createdAt: true, updatedAt: false }, // Append-only history
  }
);

PropertyPriceSnapshotSchema.index({
  citySlug: 1,
  localitySlug: 1,
  propertyCategory: 1,
  listingPurpose: 1,
  observationTimestamp: -1,
});
PropertyPriceSnapshotSchema.index({
  propertyId: 1,
  observationTimestamp: -1,
});
PropertyPriceSnapshotSchema.index({
  observationMonth: 1,
  dataCategory: 1,
  isFlaggedOutlier: 1,
});

const LocalityMarketSnapshotSchema = new Schema<LocalityMarketSnapshotDoc>(
  {
    snapshotId: { type: String, required: true, unique: true, index: true },
    citySlug: { type: String, required: true, trim: true, index: true },
    cityName: { type: String, required: true, trim: true },
    localitySlug: { type: String, required: true, trim: true, index: true },
    localityName: { type: String, required: true, trim: true },
    canonicalLocalityId: { type: String, default: null, index: true },
    propertyCategory: { type: String, required: true, index: true },
    listingPurpose: {
      type: String,
      enum: ["SALE", "RENT", "LEASE", "PG"],
      required: true,
      index: true,
    },
    areaBasis: {
      type: String,
      enum: ["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT"],
      required: true,
    },
    dataCategory: {
      type: String,
      enum: [
        "LISTING_ASKING_PRICE",
        "RENTAL_ASKING_PRICE",
        "VERIFIED_TRANSACTION_PRICE",
        "APPROVED_VALUATION_DATA",
        "MODELED_ESTIMATE",
      ],
      required: true,
    },
    periodKey: { type: String, required: true, index: true },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    observationCount: { type: Number, required: true, default: 0 },
    uniquePropertyCount: { type: Number, required: true, default: 0 },
    excludedOutlierCount: { type: Number, required: true, default: 0 },
    medianPricePerSqftInr: { type: Number, default: null },
    p25PricePerSqftInr: { type: Number, default: null },
    p75PricePerSqftInr: { type: Number, default: null },
    minPricePerSqftInr: { type: Number, default: null },
    maxPricePerSqftInr: { type: Number, default: null },
    medianAskingPriceInr: { type: Number, default: null },
    medianMonthlyRentInr: { type: Number, default: null },
    dataQualityStatus: {
      type: String,
      enum: [
        "SUFFICIENT_SAMPLE",
        "LIMITED_SAMPLE",
        "INSUFFICIENT_VERIFIED_DATA",
      ],
      required: true,
    },
    sourceComposition: {
      type: [
        new Schema(
          {
            sourceType: { type: String, required: true },
            count: { type: Number, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    generatedAt: { type: Date, required: true },
    aggregationVersion: { type: String, required: true, default: "LSF_LOC_AGG_V1" },
  },
  {
    collection: "locality_market_snapshots",
    timestamps: true,
  }
);

LocalityMarketSnapshotSchema.index(
  {
    citySlug: 1,
    localitySlug: 1,
    propertyCategory: 1,
    listingPurpose: 1,
    areaBasis: 1,
    dataCategory: 1,
    periodKey: 1,
  },
  { unique: true }
);

const MarketIntelligenceJobRunSchema = new Schema<MarketIntelligenceJobRunDoc>(
  {
    runId: { type: String, required: true, unique: true, index: true },
    jobType: {
      type: String,
      enum: [
        "PROPERTY_SNAPSHOT_SWEEP",
        "LOCALITY_AGGREGATION",
        "HISTORICAL_BACKFILL",
        "AUTHORIZED_MARKET_IMPORT",
      ],
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ["DRY_RUN", "APPLY"],
      required: true,
    },
    status: {
      type: String,
      enum: ["RUNNING", "COMPLETED", "FAILED"],
      required: true,
      index: true,
    },
    checkpointCursor: { type: String, default: null },
    processedCount: { type: Number, required: true, default: 0 },
    insertedCount: { type: Number, required: true, default: 0 },
    skippedDuplicateCount: { type: Number, required: true, default: 0 },
    flaggedQualityCount: { type: Number, required: true, default: 0 },
    durationMs: { type: Number, required: true, default: 0 },
    triggeredBy: { type: String, required: true },
    summary: { type: Schema.Types.Mixed, default: {} },
    errorSummary: { type: String, default: null },
    startedAt: { type: Date, required: true },
    completedAt: { type: Date, default: null },
  },
  {
    collection: "market_intelligence_job_runs",
    timestamps: true,
  }
);

export const PropertyPriceSnapshotModel: Model<PropertyPriceSnapshotDoc> =
  (mongoose.models.PropertyPriceSnapshot as Model<PropertyPriceSnapshotDoc>) ||
  mongoose.model<PropertyPriceSnapshotDoc>(
    "PropertyPriceSnapshot",
    PropertyPriceSnapshotSchema
  );

export const LocalityMarketSnapshotModel: Model<LocalityMarketSnapshotDoc> =
  (mongoose.models.LocalityMarketSnapshot as Model<LocalityMarketSnapshotDoc>) ||
  mongoose.model<LocalityMarketSnapshotDoc>(
    "LocalityMarketSnapshot",
    LocalityMarketSnapshotSchema
  );

export const MarketIntelligenceJobRunModel: Model<MarketIntelligenceJobRunDoc> =
  (mongoose.models.MarketIntelligenceJobRun as Model<MarketIntelligenceJobRunDoc>) ||
  mongoose.model<MarketIntelligenceJobRunDoc>(
    "MarketIntelligenceJobRun",
    MarketIntelligenceJobRunSchema
  );
