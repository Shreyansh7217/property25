import type { Prisma } from "@/lib/db/types";
import type { PgSharingValue } from "@/validations/search";

/** URL sharing value -> values listings store (posting form code first, then older imports). */
const STORED_SHARING: Record<Exclude<PgSharingValue, "COLIVING_SUITE">, readonly string[]> = {
  PRIVATE_ROOM: ["SINGLE", "PRIVATE_ROOM"],
  TWIN_SHARING: ["DOUBLE", "TWIN_SHARING"],
  TRIPLE_SHARING: ["TRIPLE", "TRIPLE_SHARING"],
};

const SHARING_KEYS = ["sharing_type", "pg_sharing"] as const;

/** Room-sharing filter. A co-living suite is a property type, not a stored sharing value. */
export function buildPgSharingWhere(values: readonly PgSharingValue[]): Prisma.PropertyWhereInput {
  return {
    OR: values.flatMap((value): Prisma.PropertyWhereInput[] =>
      value === "COLIVING_SUITE"
        ? [{ propertyTypeDefinition: { slug: "coliving-space" } }]
        : SHARING_KEYS.flatMap((key) =>
            STORED_SHARING[value].map((stored) => ({
              dynamicAttributes: { path: [key], equals: stored },
            })),
          ),
    ),
  };
}
