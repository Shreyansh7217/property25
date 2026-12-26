import { connectToMongoDB } from "@/lib/db/mongodb";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { SettlementType, StateType } from "@/lib/db/types";
import {
  CityModel,
  DistrictModel,
  LocalityModel,
  LocationAliasModel,
  LocationImportRunModel,
  LocationModel,
  SearchRegionCityModel,
  SearchRegionModel,
  StateModel,
  SubLocalityModel,
} from "@/models/Location";
import { ProjectModel } from "@/models/Property";
import { OrganizationModel } from "@/models/Enquiry";
import { SocietyModel } from "@/models/Society";
import { isSocietyEngineRolloutEnabled } from "@/lib/societies/rollout-gate";
import {
  LGD_SOURCE_NAME,
  LGD_SOURCE_URL,
  LGD_SOURCE_VERSION,
  SETTLEMENT_TYPE_LABELS,
} from "@/modules/locations/india-lgd-dataset";
import { normalizeLocalityMatchKey } from "@/lib/locations/normalization";
import { normalizeLocationAliasText } from "@/validations/locations";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import type { DatabaseConnectionStatus, LocationSuggestionItem } from "@/types";

export interface PublicStateDto {
  id: string;
  code: string;
  lgdCode: string | null;
  name: string;
  slug: string;
  type: StateType;
  districtCount: number;
  cityCount: number;
  aliases: string[];
}

export interface PublicDistrictDto {
  id: string;
  stateId: string;
  stateName: string;
  stateCode: string;
  stateType: StateType;
  name: string;
  slug: string;
  lgdCode: string | null;
  cityCount: number;
}

export interface PanIndiaCityDto {
  id: string;
  kind: "CITY" | "SEARCH_REGION";
  name: string;
  slug: string;
  stateId: string | null;
  stateName: string | null;
  stateCode: string | null;
  stateType: StateType | null;
  districtId: string | null;
  districtName: string | null;
  countryCode: string;
  administrativeDistrict: string | null;
  settlementType: SettlementType | null;
  settlementTypeLabel: string | null;
  lgdCode: string | null;
  pincodes: string[];
  description: string | null;
  isPopular: boolean;
  aliases: string[];
  matchedAlias: string | null;
  memberCities?: Array<{ id: string; name: string; slug: string; stateName: string }>;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function computeRankScore(
  canonicalName: string,
  aliases: string[],
  normalizedQuery: string,
  isPopular: boolean
): number {
  if (!normalizedQuery) return isPopular ? 60 : 10;
  const norm = normalizeLocationAliasText(canonicalName);
  let score = 20;
  if (norm === normalizedQuery) score = 120;
  else if (aliases.some((a) => normalizeLocationAliasText(a) === normalizedQuery)) score = 110;
  else if (norm.startsWith(normalizedQuery)) score = 90;
  else if (aliases.some((a) => normalizeLocationAliasText(a).startsWith(normalizedQuery))) score = 80;
  else if (norm.includes(normalizedQuery)) score = 55;
  if (isPopular) score += 12;
  return score;
}

/**
 * Lists all active Indian States (28) and Union Territories (8) with live district & city/town counts.
 */
export async function listStatesAndUts(options?: {
  type?: StateType;
  q?: string;
}): Promise<{
  items: PublicStateDto[];
  statesCount: number;
  unionTerritoriesCount: number;
  totalCount: number;
  dbStatus: DatabaseConnectionStatus;
}> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      statesCount: 0,
      unionTerritoriesCount: 0,
      totalCount: 0,
      dbStatus: "unconfigured",
    };
  }

  try {
    await connectToMongoDB();
    const filter: Record<string, unknown> = { isActive: true };
    if (options?.type) filter.type = options.type;
    const rawQ = options?.q?.trim();
    const normQ = rawQ ? normalizeLocationAliasText(rawQ) : "";

    let aliasStateIds: string[] = [];
    if (normQ) {
      const aliasMatches = await LocationAliasModel.find({
        isActive: true,
        targetType: "STATE",
        normalizedAlias: { $regex: escapeRegex(normQ) },
      })
        .select("stateId targetId")
        .lean();
      aliasStateIds = aliasMatches
        .map((a) => String(a.stateId ?? a.targetId ?? ""))
        .filter(Boolean);
    }

    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), "i");
      const normRx = normQ ? new RegExp(escapeRegex(normQ)) : rx;
      filter.$or = [
        { name: rx },
        { code: rx },
        { normalizedName: normRx },
        ...(aliasStateIds.length > 0 ? [{ id: { $in: aliasStateIds } }] : []),
      ];
    }

    const [states, distAgg, cityAgg, aliases] = await Promise.all([
      StateModel.find(filter).sort({ name: 1 }).lean(),
      DistrictModel.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: "$stateId", count: { $sum: 1 } } },
      ]),
      CityModel.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: "$stateId", count: { $sum: 1 } } },
      ]),
      LocationAliasModel.find({ isActive: true, targetType: "STATE" })
        .select("stateId targetId alias")
        .lean(),
    ]);

    const distCountMap = new Map(distAgg.map((r) => [String(r._id), Number(r.count)]));
    const cityCountMap = new Map(cityAgg.map((r) => [String(r._id), Number(r.count)]));
    const aliasMap = new Map<string, string[]>();
    for (const a of aliases) {
      const sid = String(a.stateId ?? a.targetId ?? "");
      if (!sid) continue;
      const arr = aliasMap.get(sid) ?? [];
      arr.push(String(a.alias));
      aliasMap.set(sid, arr);
    }

    const items: PublicStateDto[] = states.map((s) => ({
      id: String(s.id),
      code: String(s.code),
      lgdCode: s.lgdCode ? String(s.lgdCode) : null,
      name: String(s.name),
      slug: String(s.slug),
      type: s.type === "UNION_TERRITORY" ? "UNION_TERRITORY" : "STATE",
      districtCount: distCountMap.get(String(s.id)) ?? 0,
      cityCount: cityCountMap.get(String(s.id)) ?? 0,
      aliases: aliasMap.get(String(s.id)) ?? [],
    }));

    return {
      items,
      statesCount: items.filter((s) => s.type === "STATE").length,
      unionTerritoriesCount: items.filter((s) => s.type === "UNION_TERRITORY").length,
      totalCount: items.length,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      statesCount: 0,
      unionTerritoriesCount: 0,
      totalCount: 0,
      dbStatus: "unreachable",
    };
  }
}

/**
 * Lists active districts for a selected State/UT (or filtered by search query).
 */
export async function listDistrictsByState(options: {
  stateId?: string;
  stateCode?: string;
  stateSlug?: string;
  q?: string;
  limit?: number;
}): Promise<{
  items: PublicDistrictDto[];
  totalCount: number;
  dbStatus: DatabaseConnectionStatus;
}> {
  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, dbStatus: "unconfigured" };
  }

  try {
    await connectToMongoDB();
    let resolvedStateId = options.stateId?.trim();
    if (!resolvedStateId && (options.stateCode || options.stateSlug)) {
      const st = await StateModel.findOne({
        isActive: true,
        ...(options.stateCode
          ? { code: options.stateCode.trim().toUpperCase() }
          : { slug: options.stateSlug!.trim().toLowerCase() }),
      })
        .select("id")
        .lean();
      if (!st) return { items: [], totalCount: 0, dbStatus: "connected" };
      resolvedStateId = String(st.id);
    }

    const filter: Record<string, unknown> = { isActive: true };
    if (resolvedStateId) filter.stateId = resolvedStateId;

    const rawQ = options.q?.trim();
    if (rawQ) {
      const normQ = normalizeLocationAliasText(rawQ);
      filter.$or = [
        { name: new RegExp(escapeRegex(rawQ), "i") },
        ...(normQ ? [{ normalizedName: new RegExp(escapeRegex(normQ)) }] : []),
      ];
    }

    const limit = Math.min(Math.max(options.limit ?? 100, 1), 150);
    const [districts, totalCount] = await Promise.all([
      DistrictModel.find(filter).sort({ name: 1 }).limit(limit).lean(),
      DistrictModel.countDocuments(filter),
    ]);

    if (districts.length === 0) {
      return { items: [], totalCount: 0, dbStatus: "connected" };
    }

    const stateIds = Array.from(new Set(districts.map((d) => String(d.stateId))));
    const districtIds = districts.map((d) => String(d.id));

    const [states, cityAgg] = await Promise.all([
      StateModel.find({ id: { $in: stateIds } })
        .select("id name code type")
        .lean(),
      CityModel.aggregate([
        { $match: { isActive: true, districtId: { $in: districtIds } } },
        { $group: { _id: "$districtId", count: { $sum: 1 } } },
      ]),
    ]);

    const stateById = new Map(states.map((s) => [String(s.id), s]));
    const cityCountMap = new Map(cityAgg.map((r) => [String(r._id), Number(r.count)]));

    const items: PublicDistrictDto[] = districts.map((d) => {
      const st = stateById.get(String(d.stateId));
      return {
        id: String(d.id),
        stateId: String(d.stateId),
        stateName: st ? String(st.name) : "",
        stateCode: st ? String(st.code) : "",
        stateType: st?.type === "UNION_TERRITORY" ? "UNION_TERRITORY" : "STATE",
        name: String(d.name),
        slug: String(d.slug),
        lgdCode: d.lgdCode ? String(d.lgdCode) : null,
        cityCount: cityCountMap.get(String(d.id)) ?? 0,
      };
    });

    return {
      items,
      totalCount,
      dbStatus: "connected",
    };
  } catch {
    return { items: [], totalCount: 0, dbStatus: "unreachable" };
  }
}

/**
 * Fast, MongoDB-indexed Pan-India city/town search supporting:
 * - State/UT filtering (`stateId` or `stateCode`)
 * - District filtering (`districtId`)
 * - Settlement type filtering (`settlementType`)
 * - Exact / prefix / substring / PIN code / alias search across all 5,055+ cities & towns
 * - Paginated results so all 5,000+ cities are never dumped into a single browser dropdown.
 */
export async function searchPanIndiaCities(options?: {
  q?: string;
  stateId?: string;
  stateCode?: string;
  districtId?: string;
  settlementType?: SettlementType;
  popularOnly?: boolean;
  includeRegions?: boolean;
  page?: number;
  limit?: number;
}): Promise<{
  items: PanIndiaCityDto[];
  totalCount: number;
  page: number;
  limit: number;
  hasMore: boolean;
  dbStatus: DatabaseConnectionStatus;
}> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.min(Math.max(options?.limit ?? 15, 1), 50);

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      page,
      limit,
      hasMore: false,
      dbStatus: "unconfigured",
    };
  }

  try {
    await connectToMongoDB();

    let resolvedStateId = options?.stateId?.trim();
    if (!resolvedStateId && options?.stateCode) {
      const st = await StateModel.findOne({
        isActive: true,
        code: options.stateCode.trim().toUpperCase(),
      })
        .select("id")
        .lean();
      if (!st) {
        return { items: [], totalCount: 0, page, limit, hasMore: false, dbStatus: "connected" };
      }
      resolvedStateId = String(st.id);
    }

    const rawQ = options?.q?.trim() ?? "";
    const normQ = normalizeLocationAliasText(rawQ);
    const isPincodeQuery = /^\d{4,6}$/.test(rawQ);

    // Resolve alias matches directly against indexed normalizedAlias
    const aliasMatchedCityIds: string[] = [];
    const aliasMatchedRegionIds: string[] = [];
    if (normQ) {
      const aliasDocs = await LocationAliasModel.find({
        isActive: true,
        targetType: { $in: ["CITY", "SEARCH_REGION"] },
        normalizedAlias: { $regex: `^${escapeRegex(normQ)}` },
      })
        .select("targetType targetId cityId searchRegionId")
        .limit(40)
        .lean();

      if (aliasDocs.length === 0 && normQ.length >= 3) {
        const containsAliases = await LocationAliasModel.find({
          isActive: true,
          targetType: { $in: ["CITY", "SEARCH_REGION"] },
          normalizedAlias: { $regex: escapeRegex(normQ) },
        })
          .select("targetType targetId cityId searchRegionId")
          .limit(30)
          .lean();
        aliasDocs.push(...containsAliases);
      }

      for (const a of aliasDocs) {
        if (a.targetType === "CITY") aliasMatchedCityIds.push(String(a.cityId ?? a.targetId));
        if (a.targetType === "SEARCH_REGION") {
          aliasMatchedRegionIds.push(String(a.searchRegionId ?? a.targetId));
        }
      }
    }

    const cityFilter: Record<string, unknown> = { isActive: true };
    if (resolvedStateId) cityFilter.stateId = resolvedStateId;
    if (options?.districtId) cityFilter.districtId = options.districtId;
    if (options?.settlementType) cityFilter.settlementType = options.settlementType;
    if (options?.popularOnly) cityFilter.isPopular = true;

    if (rawQ) {
      const prefixNormRx = normQ ? new RegExp(`^${escapeRegex(normQ)}`) : null;
      const containsNormRx = normQ ? new RegExp(escapeRegex(normQ)) : null;
      const containsRawRx = new RegExp(escapeRegex(rawQ), "i");
      const orClauses: Record<string, unknown>[] = [
        { normalizedName: containsNormRx ?? containsRawRx },
        { name: containsRawRx },
        { slug: new RegExp(escapeRegex(rawQ.toLowerCase()), "i") },
        { administrativeDistrict: containsRawRx },
      ];
      if (prefixNormRx) orClauses.unshift({ normalizedName: prefixNormRx });
      if (isPincodeQuery) {
        orClauses.push({ pincodes: { $regex: `^${escapeRegex(rawQ)}` } });
      }
      if (aliasMatchedCityIds.length > 0) {
        orClauses.push({ id: { $in: aliasMatchedCityIds } });
      }
      cityFilter.$or = orClauses;
    }

    // Fetch a slightly wider ranked pool when searching so exact/prefix matches outrank substring matches
    const fetchLimit = rawQ ? Math.min(limit * 3, 90) : limit;
    const skip = rawQ ? 0 : (page - 1) * limit;

    const includeRegions =
      options?.includeRegions !== false &&
      !resolvedStateId &&
      !options?.districtId &&
      !options?.settlementType &&
      page === 1;

    const regionFilter: Record<string, unknown> = { isActive: true };
    if (options?.popularOnly) regionFilter.isPopular = true;
    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), "i");
      regionFilter.$or = [
        { name: rx },
        { slug: rx },
        ...(aliasMatchedRegionIds.length > 0 ? [{ id: { $in: aliasMatchedRegionIds } }] : []),
      ];
    }

    const [cityDocs, totalCityCount, regionDocs] = await Promise.all([
      CityModel.find(cityFilter)
        .sort({ isPopular: -1, displayOrder: 1, name: 1 })
        .skip(skip)
        .limit(fetchLimit)
        .lean(),
      CityModel.countDocuments(cityFilter),
      includeRegions
        ? SearchRegionModel.find(regionFilter)
            .sort({ displayOrder: 1, name: 1 })
            .limit(5)
            .lean()
        : Promise.resolve([]),
    ]);

    const stateIds = Array.from(new Set(cityDocs.map((c) => String(c.stateId))));
    const districtIds = Array.from(
      new Set(cityDocs.map((c) => (c.districtId ? String(c.districtId) : "")).filter(Boolean))
    );
    const cityIds = cityDocs.map((c) => String(c.id));
    const regionIds = regionDocs.map((r) => String(r.id));

    const [states, districts, aliases, regionCityLinks] = await Promise.all([
      stateIds.length > 0
        ? StateModel.find({ id: { $in: stateIds } })
            .select("id name code type")
            .lean()
        : Promise.resolve([]),
      districtIds.length > 0
        ? DistrictModel.find({ id: { $in: districtIds } })
            .select("id name")
            .lean()
        : Promise.resolve([]),
      cityIds.length > 0 || regionIds.length > 0
        ? LocationAliasModel.find({
            isActive: true,
            $or: [
              ...(cityIds.length > 0 ? [{ cityId: { $in: cityIds } }] : []),
              ...(regionIds.length > 0 ? [{ searchRegionId: { $in: regionIds } }] : []),
            ],
          })
            .select("targetType targetId cityId searchRegionId alias normalizedAlias")
            .lean()
        : Promise.resolve([]),
      regionIds.length > 0
        ? SearchRegionCityModel.find({ regionId: { $in: regionIds } })
            .sort({ displayOrder: 1 })
            .lean()
        : Promise.resolve([]),
    ]);

    // Resolve member cities for regions if any
    let regionMemberCityMap = new Map<string, { id: string; name: string; slug: string; stateName: string }>();
    if (regionCityLinks.length > 0) {
      const mCityIds = Array.from(new Set(regionCityLinks.map((l) => String(l.cityId))));
      const mCities = await CityModel.find({ id: { $in: mCityIds }, isActive: true })
        .select("id name slug stateId")
        .lean();
      const mStateIds = Array.from(new Set(mCities.map((c) => String(c.stateId))));
      const mStates = await StateModel.find({ id: { $in: mStateIds } })
        .select("id name")
        .lean();
      const mStateById = new Map(mStates.map((s) => [String(s.id), String(s.name)]));
      regionMemberCityMap = new Map(
        mCities.map((c) => [
          String(c.id),
          {
            id: String(c.id),
            name: String(c.name),
            slug: String(c.slug),
            stateName: mStateById.get(String(c.stateId)) ?? "",
          },
        ])
      );
    }

    const stateById = new Map(states.map((s) => [String(s.id), s]));
    const districtById = new Map(districts.map((d) => [String(d.id), String(d.name)]));

    const cityAliasMap = new Map<string, Array<{ alias: string; normalizedAlias: string }>>();
    const regionAliasMap = new Map<string, Array<{ alias: string; normalizedAlias: string }>>();
    for (const a of aliases) {
      if (a.cityId) {
        const list = cityAliasMap.get(String(a.cityId)) ?? [];
        list.push({ alias: String(a.alias), normalizedAlias: String(a.normalizedAlias) });
        cityAliasMap.set(String(a.cityId), list);
      }
      if (a.searchRegionId) {
        const list = regionAliasMap.get(String(a.searchRegionId)) ?? [];
        list.push({ alias: String(a.alias), normalizedAlias: String(a.normalizedAlias) });
        regionAliasMap.set(String(a.searchRegionId), list);
      }
    }

    const scoredRegions: Array<{ item: PanIndiaCityDto; score: number }> = regionDocs.map((r) => {
      const rAliases = regionAliasMap.get(String(r.id)) ?? [];
      const aliasStrings = rAliases.map((a) => a.alias);
      const matchedAlias =
        normQ && !normalizeLocationAliasText(String(r.name)).includes(normQ)
          ? rAliases.find((a) => a.normalizedAlias.includes(normQ))?.alias ?? null
          : null;
      const memberCities = regionCityLinks
        .filter((l) => String(l.regionId) === String(r.id))
        .map((l) => regionMemberCityMap.get(String(l.cityId)))
        .filter((m): m is { id: string; name: string; slug: string; stateName: string } => Boolean(m));

      return {
        item: {
          id: String(r.id),
          kind: "SEARCH_REGION",
          name: String(r.name),
          slug: String(r.slug),
          stateId: null,
          stateName: null,
          stateCode: null,
          stateType: null,
          districtId: null,
          districtName: null,
          countryCode: "IN",
          administrativeDistrict: null,
          settlementType: null,
          settlementTypeLabel: null,
          lgdCode: null,
          pincodes: [],
          description: r.description ? String(r.description) : null,
          isPopular: Boolean(r.isPopular),
          aliases: aliasStrings,
          matchedAlias,
          memberCities,
        },
        score: computeRankScore(String(r.name), aliasStrings, normQ, Boolean(r.isPopular)) + 8,
      };
    });

    const scoredCities: Array<{ item: PanIndiaCityDto; score: number }> = cityDocs.map((c) => {
      const st = stateById.get(String(c.stateId));
      const dName = c.districtId
        ? districtById.get(String(c.districtId)) ?? (c.administrativeDistrict ? String(c.administrativeDistrict) : null)
        : c.administrativeDistrict
          ? String(c.administrativeDistrict)
          : null;
      const cAliases = cityAliasMap.get(String(c.id)) ?? [];
      const aliasStrings = cAliases.map((a) => a.alias);
      const matchedAlias =
        normQ && !normalizeLocationAliasText(String(c.name)).includes(normQ)
          ? cAliases.find((a) => a.normalizedAlias.includes(normQ))?.alias ?? null
          : null;
      const sType = (c.settlementType as SettlementType | null | undefined) ?? null;

      return {
        item: {
          id: String(c.id),
          kind: "CITY",
          name: String(c.name),
          slug: String(c.slug),
          stateId: String(c.stateId),
          stateName: st ? String(st.name) : null,
          stateCode: st ? String(st.code) : null,
          stateType: st?.type === "UNION_TERRITORY" ? "UNION_TERRITORY" : st ? "STATE" : null,
          districtId: c.districtId ? String(c.districtId) : null,
          districtName: dName,
          countryCode: "IN",
          administrativeDistrict: dName,
          settlementType: sType,
          settlementTypeLabel: sType ? SETTLEMENT_TYPE_LABELS[sType] : null,
          lgdCode: c.lgdCode ? String(c.lgdCode) : null,
          pincodes: Array.isArray(c.pincodes) ? c.pincodes.map(String) : [],
          description: null,
          isPopular: Boolean(c.isPopular),
          aliases: aliasStrings,
          matchedAlias,
        },
        score:
          computeRankScore(String(c.name), aliasStrings, normQ, Boolean(c.isPopular)) +
          (sType === "MUNICIPAL_CORPORATION" || sType === "METROPOLITAN_CITY" ? 5 : 0),
      };
    });

    const combined = rawQ
      ? [...scoredRegions, ...scoredCities]
          .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
          .slice((page - 1) * limit, page * limit)
          .map((e) => e.item)
      : [...scoredRegions.map((e) => e.item), ...scoredCities.map((e) => e.item)].slice(0, limit);

    const totalCount = totalCityCount + (includeRegions ? regionDocs.length : 0);

    return {
      items: combined,
      totalCount,
      page,
      limit,
      hasMore: page * limit < totalCount,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      page,
      limit,
      hasMore: false,
      dbStatus: "unreachable",
    };
  }
}

/** Projects the public project pages would show: the builder must still be verified. */
async function findPublicProjectIds(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const projects = await ProjectModel.find({ id: { $in: ids } }).select("id organizationId").lean();
  const builders = await OrganizationModel.find({
    id: { $in: projects.map((p) => String(p.organizationId)) },
    status: "VERIFIED",
    deletedAt: null,
  })
    .select("id")
    .lean();
  const verified = new Set(builders.map((b) => String(b.id)));
  return new Set(
    projects.filter((p) => verified.has(String(p.organizationId))).map((p) => String(p.id))
  );
}

/** Named entries with a public page of their own. Each query mirrors that page's visibility rule. */
async function findDirectoryEntries(rawQ: string): Promise<LocationSuggestionItem[]> {
  const rx = new RegExp(escapeRegex(rawQ), "i");
  // Reference codes always carry a hyphen, which keeps "Sector 54" out of the listing lookup.
  const looksLikeReference = /^[a-z0-9]{2,}-[a-z0-9-]*$/i.test(rawQ) && /\d/.test(rawQ);

  const [builders, societies, listings] = await Promise.all([
    OrganizationModel.find({
      type: "BUILDER_DEVELOPER",
      status: "VERIFIED",
      deletedAt: null,
      name: rx,
    })
      .select("id name slug")
      .sort({ name: 1 })
      .limit(3)
      .lean(),
    isSocietyEngineRolloutEnabled()
      ? SocietyModel.find({
          status: "ACTIVE",
          deletedAt: null,
          $or: [{ name: rx }, { alternateNames: rx }],
        })
          .select("id name slug cityName stateName localityName")
          .sort({ name: 1 })
          .limit(3)
          .lean()
      : Promise.resolve([]),
    looksLikeReference
      ? prisma.property.findMany({
          where: buildPublicActivePropertyWhere({
            referenceCode: { startsWith: rawQ, mode: "insensitive" },
          }),
          select: {
            id: true,
            slug: true,
            title: true,
            referenceCode: true,
            location: { select: { city: true, state: true } },
          },
          orderBy: [{ referenceCode: "asc" }],
          take: 3,
        })
      : Promise.resolve([]),
  ]);

  return [
    ...societies.map((s): LocationSuggestionItem => ({
      id: String(s.id),
      city: String(s.cityName),
      state: String(s.stateName),
      locality: String(s.name),
      subLocality: s.localityName ? String(s.localityName) : null,
      source: "database",
      kind: "SOCIETY",
      slug: String(s.slug),
      href: `/societies/${encodeURIComponent(String(s.slug))}`,
    })),
    ...builders.map((b): LocationSuggestionItem => ({
      id: String(b.id),
      city: "",
      state: "",
      locality: String(b.name),
      source: "database",
      kind: "BUILDER",
      slug: String(b.slug),
      href: `/developers/${encodeURIComponent(String(b.slug))}`,
    })),
    ...listings.map((p): LocationSuggestionItem => ({
      id: String(p.id),
      city: String(p.location.city),
      state: String(p.location.state),
      locality: String(p.referenceCode),
      subLocality: String(p.title),
      source: "database",
      kind: "PROPERTY",
      slug: String(p.slug),
      href: `/property/${encodeURIComponent(String(p.slug))}`,
    })),
  ];
}

/**
 * Fast, indexed Pan-India autocomplete across Regions, Cities/Towns (all 5,055+),
 * Districts (790), States/UTs (36), Localities, Sub-localities, and Aliases.
 */
export async function searchPanIndiaAutocomplete(
  query = "",
  options?: {
    city?: string;
    stateId?: string;
    limit?: number;
    /** Also suggest verified builders, public societies and exact property references. */
    includeDirectory?: boolean;
  }
): Promise<{
  items: LocationSuggestionItem[];
  totalCount: number;
  dbStatus: DatabaseConnectionStatus;
}> {
  const limit = Math.min(Math.max(options?.limit ?? 8, 1), 20);
  const rawQ = query.trim();
  const normQ = normalizeLocationAliasText(rawQ);
  const scopedCity =
    options?.city && options.city !== "ALL_INDIA" ? options.city.trim() : undefined;

  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, dbStatus: "unconfigured" };
  }

  try {
    await connectToMongoDB();

    // If scoped to a specific city/region, resolve city IDs first for locality search
    let scopedCityIds: string[] | undefined;
    if (scopedCity) {
      const slugCand = scopedCity.toLowerCase();
      const normCity = normalizeLocationAliasText(scopedCity);
      const region = await SearchRegionModel.findOne({
        isActive: true,
        $or: [
          { slug: slugCand },
          { code: scopedCity.toUpperCase() },
          { name: new RegExp(`^${escapeRegex(scopedCity)}$`, "i") },
        ],
      })
        .select("id")
        .lean();

      if (region) {
        const links = await SearchRegionCityModel.find({ regionId: String(region.id) })
          .select("cityId")
          .lean();
        scopedCityIds = links.map((l) => String(l.cityId));
      } else {
        let cityDoc = await CityModel.findOne({
          isActive: true,
          $or: [
            { id: scopedCity },
            { slug: slugCand },
            ...(normCity ? [{ normalizedName: normCity }] : []),
            { name: new RegExp(`^${escapeRegex(scopedCity)}$`, "i") },
          ],
        })
          .sort({ isPopular: -1, displayOrder: 1 })
          .select("id")
          .lean();

        if (!cityDoc && normCity) {
          const alias = await LocationAliasModel.findOne({
            isActive: true,
            targetType: "CITY",
            normalizedAlias: normCity,
          })
            .select("cityId targetId")
            .lean();
          if (alias) {
            cityDoc = await CityModel.findOne({
              id: String(alias.cityId ?? alias.targetId),
              isActive: true,
            })
              .select("id")
              .lean();
          }
        }
        scopedCityIds = cityDoc ? [String(cityDoc.id)] : [];
      }
    }

    const normLocalityQ = rawQ ? normalizeLocalityMatchKey(rawQ) : "";
    let aliasLocalityIds: string[] = [];
    const matchedLocalityAliasMap = new Map<string, string>();
    if (normQ.length >= 2 && !(scopedCityIds && scopedCityIds.length === 0)) {
      const locAliases = await LocationAliasModel.find({
        isActive: true,
        targetType: "LOCALITY",
        normalizedAlias: { $regex: escapeRegex(normQ) },
      })
        .select("localityId targetId alias")
        .limit(25)
        .lean();
      for (const a of locAliases) {
        const lid = String(a.localityId ?? a.targetId ?? "");
        if (!lid) continue;
        aliasLocalityIds.push(lid);
        if (!matchedLocalityAliasMap.has(lid)) {
          matchedLocalityAliasMap.set(lid, String(a.alias));
        }
      }
      aliasLocalityIds = Array.from(new Set(aliasLocalityIds));
    }

    const localityFilter: Record<string, unknown> = { isActive: true };
    if (scopedCityIds) {
      localityFilter.cityId = { $in: scopedCityIds };
    }
    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), "i");
      const normRx = normLocalityQ ? new RegExp(escapeRegex(normLocalityQ), "i") : null;
      localityFilter.$or = [
        { name: rx },
        ...(normRx && normLocalityQ !== rawQ.toLowerCase() ? [{ name: normRx }, { normalizedName: normRx }] : []),
        { pincode: rx },
        { pincodes: rx },
        { district: rx },
        ...(aliasLocalityIds.length > 0 ? [{ id: { $in: aliasLocalityIds } }] : []),
      ];
    }

    const [citySearchRes, localityDocs, matchingDistricts, matchingStates, matchingProjects] = await Promise.all([
      rawQ.length >= 2 || (!scopedCity && rawQ.length > 0)
        ? searchPanIndiaCities({
            q: rawQ,
            stateId: options?.stateId,
            includeRegions: true,
            limit: Math.min(limit, scopedCity ? 4 : 6),
          })
        : Promise.resolve({
            items: [] as PanIndiaCityDto[],
            totalCount: 0,
            page: 1,
            limit,
            hasMore: false,
            dbStatus: "connected" as DatabaseConnectionStatus,
          }),
      scopedCityIds && scopedCityIds.length === 0
        ? Promise.resolve([])
        : LocalityModel.find(localityFilter)
            .sort({ isPopular: -1, displayOrder: 1, name: 1 })
            .limit(limit)
            .lean(),
      !scopedCity && rawQ.length >= 2
        ? DistrictModel.find({
            isActive: true,
            ...(options?.stateId ? { stateId: options.stateId } : {}),
            $or: [
              { normalizedName: new RegExp(`^${escapeRegex(normQ)}`) },
              { name: new RegExp(escapeRegex(rawQ), "i") },
            ],
          })
            .sort({ name: 1 })
            .limit(3)
            .lean()
        : Promise.resolve([]),
      !scopedCity && rawQ.length >= 2
        ? StateModel.find({
            isActive: true,
            $or: [
              { normalizedName: new RegExp(`^${escapeRegex(normQ)}`) },
              { name: new RegExp(escapeRegex(rawQ), "i") },
            ],
          })
            .sort({ displayOrder: 1, name: 1 })
            .limit(2)
            .lean()
        : Promise.resolve([]),
      rawQ.length >= 2
        ? ProjectModel.find({
            status: { $in: ["ACTIVE", "UPCOMING"] },
            deletedAt: null,
            name: new RegExp(escapeRegex(rawQ), "i"),
          })
            .select("id name slug locationId")
            .sort({ isFeatured: -1, name: 1 })
            .limit(3)
            .lean()
        : Promise.resolve([]),
    ]);

    // Hydrate locality parents & project locations
    const locCityIds = Array.from(new Set(localityDocs.map((l) => String(l.cityId))));
    const locIds = localityDocs.map((l) => String(l.id));
    const distStateIds = Array.from(new Set(matchingDistricts.map((d) => String(d.stateId))));
    const projectLocationIds = Array.from(
      new Set(
        matchingProjects
          .map((p) => (p.locationId ? String(p.locationId) : ""))
          .filter(Boolean)
      )
    );

    const [locCities, subLocalities, distStates, projectLocations] = await Promise.all([
      locCityIds.length > 0
        ? CityModel.find({ id: { $in: locCityIds }, isActive: true })
            .select("id name slug stateId")
            .lean()
        : Promise.resolve([]),
      rawQ && locIds.length > 0
        ? SubLocalityModel.find({
            isActive: true,
            localityId: { $in: locIds },
            name: new RegExp(escapeRegex(rawQ), "i"),
          })
            .limit(3)
            .lean()
        : Promise.resolve([]),
      distStateIds.length > 0
        ? StateModel.find({ id: { $in: distStateIds } })
            .select("id name type")
            .lean()
        : Promise.resolve([]),
      projectLocationIds.length > 0
        ? LocationModel.find({ id: { $in: projectLocationIds } })
            .select("id city state locality pincode")
            .lean()
        : Promise.resolve([]),
    ]);

    const locStateIds = Array.from(new Set(locCities.map((c) => String(c.stateId))));
    const locStates =
      locStateIds.length > 0
        ? await StateModel.find({ id: { $in: locStateIds } })
            .select("id name")
            .lean()
        : [];
    const locStateById = new Map(locStates.map((s) => [String(s.id), String(s.name)]));
    const locCityById = new Map(locCities.map((c) => [String(c.id), c]));
    const distStateById = new Map(distStates.map((s) => [String(s.id), s]));
    const projLocById = new Map(projectLocations.map((l) => [String(l.id), l]));

    const suggestions: LocationSuggestionItem[] = [];
    const seenKeys = new Set<string>();

    // Helper emitters so scopedCity puts matching localities first, while All-India puts Cities/Regions first
    const emitCities = () => {
      for (const c of citySearchRes.items) {
        const key = `${c.kind}:${c.id}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const contextSub =
          c.kind === "SEARCH_REGION"
            ? "Metropolitan Region"
            : c.districtName
              ? `${c.districtName} District`
              : c.settlementTypeLabel ?? "City";

        suggestions.push({
          id: c.id,
          city: c.name,
          state: c.stateName ?? "India",
          locality: c.name,
          subLocality: contextSub,
          district: c.districtName,
          pincode: c.pincodes[0] ?? null,
          source: "database",
          kind: c.kind,
          slug: c.slug,
          matchedAlias: c.matchedAlias,
        });
      }
    };

    const emitLocalities = () => {
      for (const loc of localityDocs) {
        const c = locCityById.get(String(loc.cityId));
        if (!c) continue;
        const key = `LOCALITY:${String(loc.id)}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        const locIdStr = String(loc.id);
        const aliasHit =
          rawQ && !String(loc.name).toLowerCase().includes(rawQ.toLowerCase())
            ? matchedLocalityAliasMap.get(locIdStr) ?? null
            : null;
        suggestions.push({
          id: locIdStr,
          city: String(c.name),
          state: locStateById.get(String(c.stateId)) ?? "India",
          locality: String(loc.name),
          subLocality: null,
          district: loc.district ? String(loc.district) : null,
          pincode: loc.pincode ? String(loc.pincode) : null,
          source: "database",
          kind: "LOCALITY",
          slug: String(loc.slug),
          matchedAlias: aliasHit,
        });
      }

      for (const sub of subLocalities) {
        const parentLoc = localityDocs.find((l) => String(l.id) === String(sub.localityId));
        if (!parentLoc) continue;
        const c = locCityById.get(String(parentLoc.cityId));
        if (!c) continue;
        const key = `SUB_LOCALITY:${String(sub.id)}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        suggestions.push({
          id: String(sub.id),
          city: String(c.name),
          state: locStateById.get(String(c.stateId)) ?? "India",
          locality: String(parentLoc.name),
          subLocality: String(sub.name),
          pincode: sub.pincode ? String(sub.pincode) : parentLoc.pincode ? String(parentLoc.pincode) : null,
          source: "database",
          kind: "SUB_LOCALITY",
          slug: String(sub.slug),
          matchedAlias: null,
        });
      }
    };

    if (scopedCity) {
      emitLocalities();
      emitCities();
    } else {
      emitCities();
      emitLocalities();
    }

    // 3. Matching Published Projects
    for (const proj of matchingProjects) {
      const pLoc = proj.locationId ? projLocById.get(String(proj.locationId)) : null;
      const key = `PROJECT:${String(proj.id)}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      suggestions.push({
        id: String(proj.id),
        city: pLoc ? String(pLoc.city) : "India",
        state: pLoc ? String(pLoc.state) : "India",
        locality: String(proj.name),
        subLocality: pLoc ? String(pLoc.locality) : "Published Project",
        pincode: pLoc?.pincode ? String(pLoc.pincode) : null,
        source: "database",
        kind: "PROJECT",
        slug: String(proj.slug),
        matchedAlias: null,
      });
    }

    // 4. Matching Districts (skip if an identically named city in that state is already shown)
    for (const d of matchingDistricts) {
      const st = distStateById.get(String(d.stateId));
      const alreadyShownCity = suggestions.some(
        (s) =>
          s.kind === "CITY" &&
          s.city.toLowerCase() === String(d.name).toLowerCase() &&
          s.state.toLowerCase() === String(st?.name ?? "").toLowerCase()
      );
      if (alreadyShownCity) continue;
      suggestions.push({
        id: String(d.id),
        city: String(d.name),
        state: st ? String(st.name) : "India",
        locality: `${String(d.name)} District`,
        subLocality: st?.type === "UNION_TERRITORY" ? "Union Territory District" : "District",
        district: String(d.name),
        pincode: null,
        source: "database",
        kind: "DISTRICT",
        slug: String(d.slug),
        matchedAlias: null,
      });
    }

    // 5. Matching States / UTs
    for (const st of matchingStates) {
      suggestions.push({
        id: String(st.id),
        city: "",
        state: String(st.name),
        locality: String(st.name),
        subLocality: st.type === "UNION_TERRITORY" ? "Union Territory" : "State",
        pincode: null,
        source: "database",
        kind: "STATE",
        slug: String(st.slug),
        matchedAlias: null,
      });
    }

    if (options?.includeDirectory && rawQ.length >= 2) {
      const [entries, publicProjectIds] = await Promise.all([
        findDirectoryEntries(rawQ),
        findPublicProjectIds(matchingProjects.map((p) => String(p.id))),
      ]);
      const places = suggestions.filter((s) => s.kind !== "PROJECT");
      // Builders and projects are few; hold their places so a long locality list cannot hide them.
      const named = [
        ...suggestions.filter((s) => s.kind === "PROJECT" && publicProjectIds.has(s.id)),
        ...entries,
      ];
      const items = [...places.slice(0, Math.max(limit - named.length, 0)), ...named].slice(0, limit);
      return { items, totalCount: items.length, dbStatus: "connected" };
    }

    const sliced = suggestions.slice(0, limit);
    return {
      items: sliced,
      totalCount: sliced.length,
      dbStatus: "connected",
    };
  } catch {
    return { items: [], totalCount: 0, dbStatus: "unreachable" };
  }
}

/**
 * Returns authoritative Pan-India dataset coverage & import audit history for Super Admin.
 */
export async function getLocationImportSummaryAndHistory(limit = 10) {
  if (!isDatabaseConfigured()) {
    return {
      coverage: {
        states: 0,
        unionTerritories: 0,
        districts: 0,
        citiesAndTowns: 0,
        localities: 0,
        aliases: 0,
        sourceName: LGD_SOURCE_NAME,
        sourceVersion: LGD_SOURCE_VERSION,
        sourceUrl: LGD_SOURCE_URL,
      },
      runs: [],
    };
  }

  await connectToMongoDB();
  const [states, unionTerritories, districts, citiesAndTowns, localities, aliases, runs] =
    await Promise.all([
      StateModel.countDocuments({ isActive: true, type: "STATE" }),
      StateModel.countDocuments({ isActive: true, type: "UNION_TERRITORY" }),
      DistrictModel.countDocuments({ isActive: true }),
      CityModel.countDocuments({ isActive: true }),
      LocalityModel.countDocuments({ isActive: true }),
      LocationAliasModel.countDocuments({ isActive: true }),
      LocationImportRunModel.find({}).sort({ startedAt: -1 }).limit(limit).lean(),
    ]);

  return {
    coverage: {
      states,
      unionTerritories,
      districts,
      citiesAndTowns,
      localities,
      aliases,
      sourceName: LGD_SOURCE_NAME,
      sourceVersion: LGD_SOURCE_VERSION,
      sourceUrl: LGD_SOURCE_URL,
    },
    runs: runs.map((r) => ({
      id: String(r.id),
      datasetName: String(r.datasetName),
      sourceUrl: String(r.sourceUrl),
      sourceVersion: String(r.sourceVersion),
      mode: String(r.mode),
      status: String(r.status),
      statesCount: Number(r.statesCount ?? 0),
      unionTerritoriesCount: Number(r.unionTerritoriesCount ?? 0),
      districtsCount: Number(r.districtsCount ?? 0),
      citiesCount: Number(r.citiesCount ?? 0),
      aliasesCount: Number(r.aliasesCount ?? 0),
      insertedCount: Number(r.insertedCount ?? 0),
      updatedCount: Number(r.updatedCount ?? 0),
      preservedCount: Number(r.preservedCount ?? 0),
      mergedDuplicatesCount: Number(r.mergedDuplicatesCount ?? 0),
      errorCount: Number(r.errorCount ?? 0),
      summaryJson: r.summaryJson ?? null,
      startedAt: r.startedAt ? new Date(r.startedAt as string | Date).toISOString() : null,
      completedAt: r.completedAt ? new Date(r.completedAt as string | Date).toISOString() : null,
    })),
  };
}
