import type { PropertyMediaSummary, PropertySummary } from "@/types";

/**
 * Listing photos are only served to signed-in people with a mobile number on file
 * (`/api/property-media/[id]`). Everyone else sees a drawing of the property type, which can
 * never be mistaken for a photograph of the listed home.
 */
export type PropertyMediaAccess = "full" | "phone" | "login";

export type IllustrationKind =
  | "apartment"
  | "house"
  | "builder-floor"
  | "plot"
  | "office"
  | "retail"
  | "warehouse"
  | "coliving";

type AssetIdentity = Partial<
  Pick<PropertySummary, "transactionType" | "category" | "propertyType" | "propertyTypeName" | "categoryName">
>;

const KIND_BY_PROPERTY_TYPE: Record<string, IllustrationKind> = {
  APARTMENT: "apartment",
  PENTHOUSE: "apartment",
  STUDIO: "apartment",
  INDEPENDENT_HOUSE: "house",
  VILLA: "house",
  FARMHOUSE: "house",
  BUILDER_FLOOR: "builder-floor",
  RESIDENTIAL_PLOT: "plot",
  COMMERCIAL_OFFICE: "office",
  CO_WORKING: "office",
  RETAIL_SHOP: "retail",
  WAREHOUSE: "warehouse",
  PG_ACCOMMODATION: "coliving",
};

const LABEL_BY_KIND: Record<IllustrationKind, string> = {
  apartment: "apartment building",
  house: "independent house",
  "builder-floor": "builder floor building",
  plot: "plot of land",
  office: "office building",
  retail: "shop",
  warehouse: "warehouse",
  coliving: "shared room",
};

export function resolveIllustrationKind(asset: AssetIdentity): IllustrationKind {
  // The recorded type name is more specific than the legacy enum it was mapped onto.
  const name = `${asset.propertyTypeName ?? ""}`.toLowerCase();
  if (/plot|land|farm ?land|agricultur/.test(name)) return "plot";
  if (/warehouse|godown|industrial|factory|shed|cold storage|logistic/.test(name)) return "warehouse";
  if (/shop|showroom|retail|food court|kiosk/.test(name)) return "retail";
  if (/office|cowork|co-work|business cent|desk|cabin|meeting/.test(name)) return "office";
  if (/\bpg\b|co-?living|hostel|sharing/.test(name)) return "coliving";
  if (/villa|house|bungalow|farmhouse|row house/.test(name)) return "house";
  if (/builder floor/.test(name)) return "builder-floor";
  if (asset.category === "PLOT_LAND" || asset.transactionType === "PLOT") return "plot";
  if (asset.category === "PG_COLIVING" || asset.transactionType === "PG") return "coliving";
  const byType = asset.propertyType ? KIND_BY_PROPERTY_TYPE[asset.propertyType] : undefined;
  if (byType) return byType;
  return asset.category === "COMMERCIAL" || asset.transactionType === "COMMERCIAL" ? "office" : "apartment";
}

export function illustrationUrl(kind: IllustrationKind): string {
  return `/images/illustrations/${kind}.webp`;
}

export function illustrationAlt(kind: IllustrationKind): string {
  return `Illustration of ${/^[aeiou]/.test(LABEL_BY_KIND[kind]) ? "an" : "a"} ${LABEL_BY_KIND[kind]}, not a photo of this listing`;
}

/** Widths the photo route will resize to; anything else is refused there. */
export const CARD_PHOTO_WIDTHS = [480, 800] as const;

export function protectedPhotoUrl(mediaId: string, width?: (typeof CARD_PHOTO_WIDTHS)[number]): string {
  const base = `/api/property-media/${encodeURIComponent(mediaId)}`;
  return width ? `${base}?w=${width}` : base;
}

export interface CardMediaState {
  /** Photographs this viewer may load. */
  photos: PropertyMediaSummary[];
  /** Photos on file that this viewer cannot load yet. */
  lockedCount: number;
}

export function resolveCardMedia(
  media: readonly PropertyMediaSummary[],
  access: PropertyMediaAccess
): CardMediaState {
  const protectedItems = media.filter((item) => item.isIllustration);
  if (protectedItems.length === 0) return { photos: [...media], lockedCount: 0 };
  if (access !== "full") return { photos: [], lockedCount: protectedItems.length };
  return { photos: protectedItems, lockedCount: 0 };
}
