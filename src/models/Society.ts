import mongoose, { Schema, type Model } from "mongoose";
import {
  SOCIETY_COMMUNITY_TYPES,
  SOCIETY_PUBLICATION_STATUSES,
  type SocietyCommunityType,
  type SocietyPublicationStatus,
} from "@/lib/societies/constants";

export {
  SOCIETY_COMMUNITY_TYPES,
  SOCIETY_PUBLICATION_STATUSES,
  type SocietyCommunityType,
  type SocietyPublicationStatus,
};

/**
 * property25 — Housing Society / Residential Community Model (`societies`)
 * (BE-06 Phases 04–18).
 *
 * Distinct from builder Projects and Organizations:
 * - Supports Residential Apartment Societies, Housing Cooperatives, Gated Communities,
 *   Residential Complexes, Villa Communities, and Mixed-Use Communities.
 * - Optional associations to canonical Location hierarchy, Project, and originating Developer.
 * - Privacy-safe by design: zero resident lists, zero private resident contacts, zero fabricated ratings.
 */

export interface SocietyAmenityEntry {
  code: string;
  label: string;
  category: string;
  status: "OPERATIONAL" | "PROPOSED";
  sourceAttribution: string;
  approvedForPublic: boolean;
}

export interface SocietyGalleryEntry {
  id: string;
  assetId: string | null;
  url: string;
  altText: string;
  caption: string | null;
  mediaKind: "COVER" | "EXTERIOR" | "COMMON_AREA" | "AMENITY";
  sourceAttribution: string | null;
  displayOrder: number;
}

export interface SocietyDoc {
  _id: string;
  id: string;
  name: string;
  normalizedName: string;
  slug: string;
  previousSlugs: string[];
  alternateNames: string[];
  communityType: SocietyCommunityType;
  legalRegistrationClaimStatus: "NOT_VERIFIED" | "DOCUMENTED_BY_SOURCE";
  description: string;
  stateId: string | null;
  districtId: string | null;
  cityId: string | null;
  localityId: string | null;
  subLocalityId: string | null;
  locationId: string | null;
  stateName: string;
  cityName: string;
  citySlug: string;
  localityName: string;
  localitySlug: string;
  subLocalityName: string | null;
  pincode: string | null;
  publicAddressContext: string | null;
  latitude: number | null;
  longitude: number | null;
  locationPoint?: {
    type: "Point";
    coordinates: [number, number]; // Strictly [lng, lat]
  };
  projectId: string | null;
  developerId: string | null;
  developerRelationshipNote: string | null;
  buildingsCount: number | null;
  coverImageUrl: string | null;
  coverAssetId: string | null;
  galleryItems: SocietyGalleryEntry[];
  amenities: SocietyAmenityEntry[];
  publicOfficeNote: string | null;
  status: SocietyPublicationStatus;
  isVerified: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceName: string | null;
  sourceReference: string | null;
  version: number;
  publishedAt: Date | null;
  deletedAt: Date | null;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const societyAmenitySchema = new Schema<SocietyAmenityEntry>(
  {
    code: { type: String, required: true },
    label: { type: String, required: true },
    category: { type: String, default: "COMMUNITY" },
    status: {
      type: String,
      enum: ["OPERATIONAL", "PROPOSED"],
      default: "OPERATIONAL",
    },
    sourceAttribution: { type: String, required: true },
    approvedForPublic: { type: Boolean, default: false },
  },
  { _id: false }
);

const societyGallerySchema = new Schema<SocietyGalleryEntry>(
  {
    id: { type: String, required: true },
    assetId: { type: String, default: null },
    url: { type: String, required: true },
    altText: { type: String, required: true },
    caption: { type: String, default: null },
    mediaKind: {
      type: String,
      enum: ["COVER", "EXTERIOR", "COMMON_AREA", "AMENITY"],
      default: "EXTERIOR",
    },
    sourceAttribution: { type: String, default: null },
    displayOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const societySchema = new Schema<SocietyDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    name: { type: String, required: true },
    normalizedName: { type: String, required: true, index: true },
    slug: { type: String, required: true, unique: true },
    previousSlugs: { type: [String], default: [] },
    alternateNames: { type: [String], default: [] },
    communityType: {
      type: String,
      enum: [...SOCIETY_COMMUNITY_TYPES],
      default: "RESIDENTIAL_APARTMENT_SOCIETY",
    },
    legalRegistrationClaimStatus: {
      type: String,
      enum: ["NOT_VERIFIED", "DOCUMENTED_BY_SOURCE"],
      default: "NOT_VERIFIED",
    },
    description: { type: String, default: "" },
    stateId: { type: String, default: null },
    districtId: { type: String, default: null },
    cityId: { type: String, default: null, index: true },
    localityId: { type: String, default: null, index: true },
    subLocalityId: { type: String, default: null },
    locationId: { type: String, default: null },
    stateName: { type: String, required: true },
    cityName: { type: String, required: true },
    citySlug: { type: String, required: true, index: true },
    localityName: { type: String, required: true },
    localitySlug: { type: String, required: true, index: true },
    subLocalityName: { type: String, default: null },
    pincode: { type: String, default: null },
    publicAddressContext: { type: String, default: null },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    locationPoint: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
      },
    },
    projectId: { type: String, default: null, index: true },
    developerId: { type: String, default: null, index: true },
    developerRelationshipNote: { type: String, default: null },
    buildingsCount: { type: Number, default: null },
    coverImageUrl: { type: String, default: null },
    coverAssetId: { type: String, default: null },
    galleryItems: { type: [societyGallerySchema], default: [] },
    amenities: { type: [societyAmenitySchema], default: [] },
    publicOfficeNote: { type: String, default: null },
    status: {
      type: String,
      enum: [...SOCIETY_PUBLICATION_STATUSES],
      default: "DRAFT",
    },
    isVerified: { type: Boolean, default: false },
    seoTitle: { type: String, default: null },
    seoDescription: { type: String, default: null },
    sourceName: { type: String, default: null },
    sourceReference: { type: String, default: null },
    version: { type: Number, default: 1 },
    publishedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    createdById: { type: String, default: null },
    updatedById: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "societies", versionKey: false, id: false }
);

societySchema.index({ status: 1, deletedAt: 1, citySlug: 1, localitySlug: 1 });
societySchema.index({ normalizedName: 1, citySlug: 1, localitySlug: 1, deletedAt: 1 });
societySchema.index({ previousSlugs: 1 });
societySchema.index({ locationPoint: "2dsphere" }, { sparse: true });

export const SocietyModel: Model<SocietyDoc> =
  (mongoose.models.Society as Model<SocietyDoc> | undefined) ??
  mongoose.model<SocietyDoc>("Society", societySchema, "societies");
