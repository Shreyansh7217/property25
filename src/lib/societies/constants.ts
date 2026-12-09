/**
 * Browser-safe Housing Society domain constants & union types (zero mongoose imports).
 */
export const SOCIETY_COMMUNITY_TYPES = [
  "RESIDENTIAL_APARTMENT_SOCIETY",
  "HOUSING_COOPERATIVE",
  "GATED_COMMUNITY",
  "RESIDENTIAL_COMPLEX",
  "VILLA_COMMUNITY",
  "MIXED_USE_COMMUNITY",
] as const;

export type SocietyCommunityType = (typeof SOCIETY_COMMUNITY_TYPES)[number];

export const SOCIETY_PUBLICATION_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "ARCHIVED",
] as const;

export type SocietyPublicationStatus =
  (typeof SOCIETY_PUBLICATION_STATUSES)[number];
