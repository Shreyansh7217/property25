import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { DiscoveryDatasetResult, ProjectSummary } from "@/types";
import type {
  PossessionStatusValue,
  PropertyTypeValue,
  SortOptionValue,
} from "@/validations/search";
import type { Prisma } from "@/lib/db/types";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";

const PUBLIC_PROJECT_INCLUDE = {
  organization: {
    select: {
      name: true,
      slug: true,
      status: true,
    },
  },
  location: {
    select: {
      id: true,
      slug: true,
      city: true,
      state: true,
      locality: true,
      subLocality: true,
      pincode: true,
    },
  },
  units: {
    select: {
      bhkConfig: true,
    },
  },
  properties: {
    where: { status: "ACTIVE", deletedAt: null },
    select: {
      bedrooms: true,
    },
  },
} satisfies Prisma.ProjectInclude;

type PublicProjectRow = Prisma.ProjectGetPayload<{
  include: typeof PUBLIC_PROJECT_INCLUDE;
}>;

function mapProjectToSummary(row: PublicProjectRow): ProjectSummary {
  const location = row.location ?? {
    id: `project-loc-${row.id}`,
    slug: row.slug,
    city: "India",
    state: "India",
    locality: "Published Corridor",
    subLocality: null,
    pincode: null,
  };

  const bhkSet = new Set<number>();
  if (Array.isArray(row.units)) {
    for (const u of row.units) {
      if (typeof u.bhkConfig === "number" && u.bhkConfig > 0) {
        bhkSet.add(u.bhkConfig);
      }
    }
  }
  if (Array.isArray(row.properties)) {
    for (const p of row.properties) {
      if (typeof p.bedrooms === "number" && p.bedrooms > 0) {
        bhkSet.add(p.bedrooms);
      }
    }
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    builderName: row.organization?.name ?? "Verified Developer",
    builderSlug: row.organization?.slug ?? null,
    reraRegistrationNo: row.reraRegistrationNo,
    possessionStatus: row.possessionStatus,
    possessionDate: row.possessionDate
      ? new Date(row.possessionDate).toISOString()
      : null,
    launchDate: row.launchDate
      ? new Date(row.launchDate).toISOString()
      : null,
    updatedAt: row.updatedAt
      ? new Date(row.updatedAt).toISOString()
      : null,
    priceRangeMin:
      row.priceRangeMin !== null && row.priceRangeMin !== undefined
        ? Number(row.priceRangeMin)
        : null,
    priceRangeMax:
      row.priceRangeMax !== null && row.priceRangeMax !== undefined
        ? Number(row.priceRangeMax)
        : null,
    totalTowers: row.totalTowers,
    totalUnits: row.totalUnits,
    totalAreaAcres:
      row.totalAreaAcres !== null && row.totalAreaAcres !== undefined
        ? Number(row.totalAreaAcres)
        : null,
    description: row.description ?? null,
    coverImageUrl: row.coverImageUrl,
    status: row.status,
    isVerified: row.isVerified,
    isFeatured: row.isFeatured,
    bhkConfigs: Array.from(bhkSet).sort((a, b) => a - b),
    location: {
      id: location.id,
      slug: location.slug,
      city: location.city,
      state: location.state,
      locality: location.locality,
      subLocality: location.subLocality,
      pincode: location.pincode,
    },
  };
}

export async function getFeaturedResidentialProjects(
  limit = 4
): Promise<DiscoveryDatasetResult<ProjectSummary>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const where = buildPublicActiveProjectWhere();

    const [rows, totalCount] = await Promise.all([
      prisma.project.findMany({
        where,
        include: PUBLIC_PROJECT_INCLUDE,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: limit,
      }),
      prisma.project.count({ where }),
    ]);

    return {
      items: rows.map(mapProjectToSummary),
      totalCount,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "Project directory is temporarily unavailable.",
    };
  }
}

export interface SearchProjectsInput {
  city?: string;
  state?: string;
  localityQuery?: string;
  developer?: string;
  reraOnly?: boolean;
  possessionStatus?: PossessionStatusValue;
  propertyTypes?: PropertyTypeValue[];
  bedrooms?: number[];
  minBudget?: number;
  maxBudget?: number;
  sortBy?: SortOptionValue;
  page?: number;
  pageSize?: number;
}

/**
 * Creates the public project filter used by both the homepage feed and results.
 * Builder projects are visible only while published and attached to a verified
 * builder organization. Location text also searches project and builder names.
 */
export function buildPublicActiveProjectWhere(
  input: SearchProjectsInput = {}
): Prisma.ProjectWhereInput {
  const conditions: Prisma.ProjectWhereInput[] = [
    { status: { in: ["ACTIVE", "UPCOMING"] } },
    { deletedAt: null },
    { organization: { status: "VERIFIED", deletedAt: null } },
  ];

  if (input.city) {
    conditions.push({
      location: { city: { equals: input.city, mode: "insensitive" } },
    });
  }

  if (input.state) {
    conditions.push({
      location: { state: { equals: input.state, mode: "insensitive" } },
    });
  }

  if (input.developer) {
    conditions.push({
      OR: [
        { organization: { slug: { equals: input.developer, mode: "insensitive" } } },
        { organization: { name: { contains: input.developer, mode: "insensitive" } } },
      ],
    });
  }

  if (input.reraOnly) {
    conditions.push({
      reraRegistrationNo: { not: null },
    });
  }

  if (input.localityQuery) {
    conditions.push({
      OR: [
        { name: { contains: input.localityQuery, mode: "insensitive" } },
        {
          organization: {
            name: { contains: input.localityQuery, mode: "insensitive" },
          },
        },
        {
          location: {
            locality: { contains: input.localityQuery, mode: "insensitive" },
          },
        },
        {
          location: {
            subLocality: {
              contains: input.localityQuery,
              mode: "insensitive",
            },
          },
        },
        {
          location: {
            city: { contains: input.localityQuery, mode: "insensitive" },
          },
        },
      ],
    });
  }

  if (input.possessionStatus) {
    conditions.push({ possessionStatus: input.possessionStatus });
  }

  const hasBudget = input.minBudget !== undefined || input.maxBudget !== undefined;
  const hasPropertyType = Boolean(input.propertyTypes?.length);
  const hasBedrooms = Boolean(input.bedrooms?.length);

  if (hasBudget || hasPropertyType || hasBedrooms) {
    const projectPriceRange: Prisma.ProjectWhereInput = {
      ...(input.maxBudget !== undefined
        ? { priceRangeMin: { lte: input.maxBudget } }
        : {}),
      ...(input.minBudget !== undefined
        ? { priceRangeMax: { gte: input.minBudget } }
        : {}),
    };
    const propertyCriteria: Prisma.PropertyWhereInput = {
      ...(input.propertyTypes?.length
        ? { propertyType: { in: input.propertyTypes } }
        : {}),
      ...(input.bedrooms?.length
        ? { bedrooms: { in: input.bedrooms } }
        : {}),
      ...(hasBudget
        ? {
            price: {
              ...(input.minBudget !== undefined
                ? { gte: input.minBudget }
                : {}),
              ...(input.maxBudget !== undefined
                ? { lte: input.maxBudget }
                : {}),
            },
          }
        : {}),
    };
    const matchingInventory: Prisma.ProjectWhereInput[] = [
      {
        properties: {
          some: buildPublicActivePropertyWhere(propertyCriteria),
        },
      },
    ];

    if (hasBudget && !hasPropertyType && !hasBedrooms) {
      matchingInventory.push(projectPriceRange);
    }

    if (!hasPropertyType) {
      matchingInventory.push({
        units: {
          some: {
            availabilityStatus: "AVAILABLE",
            ...(input.bedrooms?.length
              ? { bhkConfig: { in: input.bedrooms } }
              : {}),
            ...(hasBudget
              ? {
                  basePrice: {
                    ...(input.minBudget !== undefined
                      ? { gte: input.minBudget }
                      : {}),
                    ...(input.maxBudget !== undefined
                      ? { lte: input.maxBudget }
                      : {}),
                  },
                }
              : {}),
          },
        },
      });
    }

    conditions.push({ OR: matchingInventory });
  }

  return { AND: conditions };
}

export async function searchActiveProjects(
  input: SearchProjectsInput
): Promise<DiscoveryDatasetResult<ProjectSummary>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const where = buildPublicActiveProjectWhere(input);
    const orderBy: Prisma.ProjectOrderByWithRelationInput[] =
      input.sortBy === "PRICE_ASC"
        ? [{ priceRangeMin: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }]
        : input.sortBy === "PRICE_DESC"
          ? [{ priceRangeMin: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }]
          : input.sortBy === "NEWEST"
            ? [{ createdAt: "desc" }]
            : [{ isFeatured: "desc" }, { createdAt: "desc" }];
    const pageSize = input.pageSize ?? 12;
    const page = input.page ?? 1;

    const [rows, totalCount] = await Promise.all([
      prisma.project.findMany({
        where,
        include: PUBLIC_PROJECT_INCLUDE,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.project.count({ where }),
    ]);

    return {
      items: rows.map(mapProjectToSummary),
      totalCount,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "Project directory is temporarily unavailable.",
    };
  }
}
