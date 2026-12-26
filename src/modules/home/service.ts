import { createPublicCachedLoader, PUBLIC_CACHE_TAGS } from "@/lib/cache/public-cache";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  summariseInventory,
  type InventoryRow,
  type InventorySummary,
} from "@/lib/home/homepage-inventory";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";

const EMPTY: InventorySummary = { total: 0, byCity: {}, byType: {}, localities: [] };

/** Active listing counts for the homepage, shared by its category, city and locality sections. */
export const getHomepageInventorySummary = createPublicCachedLoader(
  async (): Promise<InventorySummary> => {
    if (!isDatabaseConfigured()) return EMPTY;
    try {
      const rows = await prisma.property.findMany({
        where: buildPublicActivePropertyWhere(),
        select: {
          category: true,
          price: true,
          carpetAreaSqft: true,
          transactionType: true,
          listingPurposeCode: true,
          location: { select: { city: true, locality: true } },
          propertyTypeDefinition: { select: { slug: true } },
        },
      });
      return summariseInventory(
        rows.map((row): InventoryRow => {
          const purpose = row.listingPurposeCode ?? (row.transactionType === "BUY" ? "BUY" : null);
          return {
            city: row.location?.city ?? null,
            locality: row.location?.locality ?? null,
            price: row.price === null ? null : Number(row.price),
            carpetAreaSqft: row.carpetAreaSqft === null ? null : Number(row.carpetAreaSqft),
            purpose: purpose as InventoryRow["purpose"],
            typeSlug: row.propertyTypeDefinition?.slug ?? null,
            category: row.category ?? null,
          };
        }),
      );
    } catch {
      return EMPTY;
    }
  },
  ["homepage-inventory-summary"],
  { revalidateSeconds: 60, tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES] },
);
