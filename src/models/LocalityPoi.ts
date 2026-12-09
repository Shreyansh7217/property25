import mongoose, { Schema, type Model } from "mongoose";

/**
 * BE-05 Phase 28 — Verified Locality Points of Interest (`locality_pois`)
 *
 * Stores strictly provider-sourced, license-compliant nearby transit & public facility metadata
 * (Metro stations, railway stations, schools, hospitals, parks, supermarkets) with mandatory
 * source attribution, observation timestamp, and provider retention TTL expiry.
 *
 * Never stores fabricated stations, unverified ratings, or open-now claims.
 */
export interface LocalityPoiDoc {
  _id: string;
  id: string;
  localityId: string | null;
  citySlug: string | null;
  providerId: string;
  providerPlaceId: string;
  name: string;
  category: "TRANSIT" | "SCHOOL" | "HOSPITAL" | "SHOPPING_PARK";
  subCategory: string;
  addressLabel: string;
  latitude: number;
  longitude: number;
  locationPoint: {
    type: "Point";
    coordinates: [number, number]; // [lng, lat]
  };
  transitSystem: string | null;
  transitLine: string | null;
  operationalStatus: "OPERATIONAL" | "UNDER_CONSTRUCTION" | "ANNOUNCED" | null;
  sourceAttribution: string;
  licenseRetentionPolicy: string;
  observedAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const localityPoiSchema = new Schema<LocalityPoiDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    localityId: { type: String, default: null, index: true },
    citySlug: { type: String, default: null, index: true },
    providerId: { type: String, required: true },
    providerPlaceId: { type: String, required: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["TRANSIT", "SCHOOL", "HOSPITAL", "SHOPPING_PARK"],
      required: true,
    },
    subCategory: { type: String, required: true },
    addressLabel: { type: String, default: "" },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    locationPoint: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true },
    },
    transitSystem: { type: String, default: null },
    transitLine: { type: String, default: null },
    operationalStatus: {
      type: String,
      enum: ["OPERATIONAL", "UNDER_CONSTRUCTION", "ANNOUNCED", null],
      default: null,
    },
    sourceAttribution: { type: String, required: true },
    licenseRetentionPolicy: { type: String, required: true },
    observedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: true },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "locality_pois", versionKey: false, id: false }
);

localityPoiSchema.index({ locationPoint: "2dsphere" });
localityPoiSchema.index({ localityId: 1, category: 1, expiresAt: 1 });
localityPoiSchema.index(
  { providerId: 1, providerPlaceId: 1 },
  { unique: true }
);

export const LocalityPoiModel: Model<LocalityPoiDoc> =
  (mongoose.models.LocalityPoi as Model<LocalityPoiDoc> | undefined) ??
  mongoose.model<LocalityPoiDoc>(
    "LocalityPoi",
    localityPoiSchema,
    "locality_pois"
  );
