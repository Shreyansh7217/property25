import { illustrationUrl, resolveIllustrationKind } from "@/lib/property/listing-media";
import type { PropertySummary } from "@/types";
import type { TransactionTypeValue } from "@/validations/search";

export interface CompareTrayEntry {
  id: string;
  slug: string;
  title: string;
  price: number;
  transactionType: TransactionTypeValue;
  listingPurposeCode?: string | null;
  locality: string;
  city: string;
  coverImageUrl: string | null;
  propertyTypeLabel?: string | null;
  bedrooms?: number | null;
}

export function toCompareTrayEntry(
  input:
    | PropertySummary
    | {
        id: string;
        slug: string;
        title: string;
        price: number;
        transactionType: TransactionTypeValue;
        listingPurposeCode?: string | null;
        location: { locality: string; city: string };
        category?: PropertySummary["category"];
        propertyTypeName?: string | null;
        propertyType?: PropertySummary["propertyType"];
        bedrooms?: number | null;
      }
): CompareTrayEntry {
  return {
    id: input.id,
    slug: input.slug,
    title: input.title,
    price: input.price,
    transactionType: input.transactionType,
    listingPurposeCode: input.listingPurposeCode ?? null,
    locality: input.location.locality,
    city: input.location.city,
    // Kept in the browser across sign-outs, so it is always the drawing, never a private photo.
    coverImageUrl: illustrationUrl(resolveIllustrationKind(input)),
    propertyTypeLabel:
      input.propertyTypeName ??
      (input.propertyType
        ? input.propertyType.replaceAll("_", " ")
        : null),
    bedrooms: input.bedrooms ?? null,
  };
}
