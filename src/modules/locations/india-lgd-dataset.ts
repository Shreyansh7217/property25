import fs from "node:fs";
import path from "node:path";
import type { SettlementType, StateType } from "@/lib/db/types";
import { normalizeLocationAliasText } from "@/validations/locations";

export const LGD_SOURCE_NAME = "LGD_INDIA_MINISTRY_OF_PANCHAYATI_RAJ";
export const LGD_SOURCE_VERSION = "24Nov2026";
export const LGD_SOURCE_URL =
  "https://github.com/ramSeraph/opendata/releases/tag/lgd-latest";

export interface OfficialStateConfig {
  lgdCode: string;
  isoCode: string;
  name: string;
  slug: string;
  type: StateType;
  displayOrder: number;
  aliases: string[];
}

/**
 * Authoritative 28 States + 8 Union Territories of India (36 total).
 * Aligned with Ministry of Home Affairs / LGD (24Nov2026) and ISO 3166-2:IN.
 */
export const INDIA_OFFICIAL_STATES_AND_UTS: readonly OfficialStateConfig[] = [
  // 28 States
  { lgdCode: "28", isoCode: "AP", name: "Andhra Pradesh", slug: "andhra-pradesh", type: "STATE", displayOrder: 10, aliases: ["AP"] },
  { lgdCode: "12", isoCode: "AR", name: "Arunachal Pradesh", slug: "arunachal-pradesh", type: "STATE", displayOrder: 11, aliases: ["Arunachal"] },
  { lgdCode: "18", isoCode: "AS", name: "Assam", slug: "assam", type: "STATE", displayOrder: 12, aliases: [] },
  { lgdCode: "10", isoCode: "BR", name: "Bihar", slug: "bihar", type: "STATE", displayOrder: 13, aliases: [] },
  { lgdCode: "22", isoCode: "CG", name: "Chhattisgarh", slug: "chhattisgarh", type: "STATE", displayOrder: 14, aliases: ["Chattisgarh"] },
  { lgdCode: "30", isoCode: "GA", name: "Goa", slug: "goa", type: "STATE", displayOrder: 15, aliases: [] },
  { lgdCode: "24", isoCode: "GJ", name: "Gujarat", slug: "gujarat", type: "STATE", displayOrder: 8, aliases: [] },
  { lgdCode: "6", isoCode: "HR", name: "Haryana", slug: "haryana", type: "STATE", displayOrder: 2, aliases: [] },
  { lgdCode: "2", isoCode: "HP", name: "Himachal Pradesh", slug: "himachal-pradesh", type: "STATE", displayOrder: 16, aliases: ["Himachal"] },
  { lgdCode: "20", isoCode: "JH", name: "Jharkhand", slug: "jharkhand", type: "STATE", displayOrder: 17, aliases: [] },
  { lgdCode: "29", isoCode: "KA", name: "Karnataka", slug: "karnataka", type: "STATE", displayOrder: 5, aliases: [] },
  { lgdCode: "32", isoCode: "KL", name: "Kerala", slug: "kerala", type: "STATE", displayOrder: 18, aliases: [] },
  { lgdCode: "23", isoCode: "MP", name: "Madhya Pradesh", slug: "madhya-pradesh", type: "STATE", displayOrder: 19, aliases: ["MP"] },
  { lgdCode: "27", isoCode: "MH", name: "Maharashtra", slug: "maharashtra", type: "STATE", displayOrder: 4, aliases: [] },
  { lgdCode: "14", isoCode: "MN", name: "Manipur", slug: "manipur", type: "STATE", displayOrder: 20, aliases: [] },
  { lgdCode: "17", isoCode: "ML", name: "Meghalaya", slug: "meghalaya", type: "STATE", displayOrder: 21, aliases: [] },
  { lgdCode: "15", isoCode: "MZ", name: "Mizoram", slug: "mizoram", type: "STATE", displayOrder: 22, aliases: [] },
  { lgdCode: "13", isoCode: "NL", name: "Nagaland", slug: "nagaland", type: "STATE", displayOrder: 23, aliases: [] },
  { lgdCode: "21", isoCode: "OD", name: "Odisha", slug: "odisha", type: "STATE", displayOrder: 24, aliases: ["Orissa"] },
  { lgdCode: "3", isoCode: "PB", name: "Punjab", slug: "punjab", type: "STATE", displayOrder: 25, aliases: [] },
  { lgdCode: "8", isoCode: "RJ", name: "Rajasthan", slug: "rajasthan", type: "STATE", displayOrder: 26, aliases: [] },
  { lgdCode: "11", isoCode: "SK", name: "Sikkim", slug: "sikkim", type: "STATE", displayOrder: 27, aliases: [] },
  { lgdCode: "33", isoCode: "TN", name: "Tamil Nadu", slug: "tamil-nadu", type: "STATE", displayOrder: 7, aliases: ["Tamilnadu"] },
  { lgdCode: "36", isoCode: "TG", name: "Telangana", slug: "telangana", type: "STATE", displayOrder: 6, aliases: [] },
  { lgdCode: "16", isoCode: "TR", name: "Tripura", slug: "tripura", type: "STATE", displayOrder: 28, aliases: [] },
  { lgdCode: "9", isoCode: "UP", name: "Uttar Pradesh", slug: "uttar-pradesh", type: "STATE", displayOrder: 3, aliases: ["UP"] },
  { lgdCode: "5", isoCode: "UK", name: "Uttarakhand", slug: "uttarakhand", type: "STATE", displayOrder: 29, aliases: ["Uttaranchal"] },
  { lgdCode: "19", isoCode: "WB", name: "West Bengal", slug: "west-bengal", type: "STATE", displayOrder: 30, aliases: ["Bengal"] },
  // 8 Union Territories
  { lgdCode: "35", isoCode: "AN", name: "Andaman and Nicobar Islands", slug: "andaman-and-nicobar-islands", type: "UNION_TERRITORY", displayOrder: 31, aliases: ["Andaman & Nicobar Islands", "Andaman And Nicobar Islands"] },
  { lgdCode: "4", isoCode: "CH", name: "Chandigarh", slug: "chandigarh", type: "UNION_TERRITORY", displayOrder: 32, aliases: [] },
  { lgdCode: "38", isoCode: "DH", name: "Dadra and Nagar Haveli and Daman and Diu", slug: "dadra-and-nagar-haveli-and-daman-and-diu", type: "UNION_TERRITORY", displayOrder: 33, aliases: ["DNHDD", "Dadra and Nagar Haveli", "Daman and Diu", "The Dadra And Nagar Haveli And Daman And Diu"] },
  { lgdCode: "7", isoCode: "DL", name: "Delhi", slug: "delhi", type: "UNION_TERRITORY", displayOrder: 1, aliases: ["NCT of Delhi", "National Capital Territory of Delhi", "New Delhi"] },
  { lgdCode: "1", isoCode: "JK", name: "Jammu and Kashmir", slug: "jammu-and-kashmir", type: "UNION_TERRITORY", displayOrder: 34, aliases: ["J&K", "Jammu & Kashmir", "Jammu And Kashmir"] },
  { lgdCode: "37", isoCode: "LA", name: "Ladakh", slug: "ladakh", type: "UNION_TERRITORY", displayOrder: 35, aliases: [] },
  { lgdCode: "31", isoCode: "LD", name: "Lakshadweep", slug: "lakshadweep", type: "UNION_TERRITORY", displayOrder: 36, aliases: [] },
  { lgdCode: "34", isoCode: "PY", name: "Puducherry", slug: "puducherry", type: "UNION_TERRITORY", displayOrder: 37, aliases: ["Pondicherry"] },
] as const;

export const LGD_ULB_TYPE_TO_SETTLEMENT: Record<
  string,
  { type: SettlementType; label: string; rank: number }
> = {
  "4": { type: "MUNICIPAL_CORPORATION", label: "Municipal Corporation", rank: 100 },
  "21": { type: "NCT_MUNICIPAL_COUNCIL", label: "NCT Municipal Council", rank: 95 },
  "5": { type: "MUNICIPALITY", label: "Municipality", rank: 80 },
  "24": { type: "CITY_MUNICIPAL_COUNCIL", label: "City Municipal Council", rank: 75 },
  "25": { type: "TOWN_MUNICIPAL_COUNCIL", label: "Town Municipal Council", rank: 70 },
  "6": { type: "NOTIFIED_AREA_COUNCIL", label: "Notified Area Council", rank: 60 },
  "7": { type: "TOWN_PANCHAYAT", label: "Town / Nagar Panchayat", rank: 50 },
};

export const SETTLEMENT_TYPE_LABELS: Record<SettlementType, string> = {
  MUNICIPAL_CORPORATION: "Municipal Corporation",
  MUNICIPALITY: "Municipality",
  NOTIFIED_AREA_COUNCIL: "Notified Area Council",
  TOWN_PANCHAYAT: "Town / Nagar Panchayat",
  NCT_MUNICIPAL_COUNCIL: "NCT Municipal Council",
  CITY_MUNICIPAL_COUNCIL: "City Municipal Council",
  TOWN_MUNICIPAL_COUNCIL: "Town Municipal Council",
  CENSUS_TOWN: "Census Town",
  INDUSTRIAL_TOWNSHIP: "Industrial Township",
  METROPOLITAN_CITY: "Metropolitan City",
  TOWN: "Town",
};

/**
 * Lakshadweep has 0 statutory ULBs in LGD; Census of India 2011 designates these
 * 6 LGD sub-district island settlements as official Census Towns.
 */
export const LAKSHADWEEP_OFFICIAL_CENSUS_TOWNS = new Set([
  "Kavaratti",
  "Agatti",
  "Amini",
  "Andrott",
  "Kalpeni",
  "Minicoy",
]);

/**
 * Reconciles existing canonical Indian marketplace cities with their exact LGD ULB codes
 * so zero existing property / locality / region references are broken or duplicated.
 */
export const CANONICAL_LGD_CITY_RECONCILIATION: Record<
  string,
  {
    canonicalName: string;
    canonicalSlug: string;
    displayOrder: number;
    isPopular: boolean;
    extraAliases?: string[];
  }
> = {
  "248576": { canonicalName: "Gurugram", canonicalSlug: "gurugram", displayOrder: 2, isPopular: true, extraAliases: ["Gurgaon"] },
  "301210": { canonicalName: "Noida", canonicalSlug: "noida", displayOrder: 3, isPopular: true, extraAliases: ["New Okhla Industrial Development Authority"] },
  "248988": { canonicalName: "Ghaziabad", canonicalSlug: "ghaziabad", displayOrder: 5, isPopular: true },
  "248585": { canonicalName: "Faridabad", canonicalSlug: "faridabad", displayOrder: 6, isPopular: true },
  "251488": { canonicalName: "Mumbai", canonicalSlug: "mumbai", displayOrder: 7, isPopular: true, extraAliases: ["Greater Mumbai", "Bombay", "Brihanmumbai"] },
  "251530": { canonicalName: "Pune", canonicalSlug: "pune", displayOrder: 8, isPopular: true, extraAliases: ["Poona"] },
  "251664": { canonicalName: "Hyderabad", canonicalSlug: "hyderabad", displayOrder: 10, isPopular: true, extraAliases: ["Greater Hyderabad"] },
  "252294": { canonicalName: "Chennai", canonicalSlug: "chennai", displayOrder: 11, isPopular: true, extraAliases: ["Greater Chennai", "Greater Chennai Corporation", "Madras"] },
  "251096": { canonicalName: "Ahmedabad", canonicalSlug: "ahmedabad", displayOrder: 12, isPopular: true, extraAliases: ["Ahmadabad"] },
};

/**
 * Preserved canonical metro / industrial township umbrellas whose LGD statutory entries
 * are either split into municipal zones (Delhi, Bengaluru GBA 2025/2026) or managed by
 * a statutory industrial development authority (Greater Noida).
 */
export const CANONICAL_UMBRELLA_CITIES: ReadonlyArray<{
  name: string;
  slug: string;
  stateIsoCode: string;
  districtName: string;
  settlementType: SettlementType;
  displayOrder: number;
  isPopular: boolean;
  aliases: string[];
}> = [
  {
    name: "Delhi",
    slug: "delhi",
    stateIsoCode: "DL",
    districtName: "New Delhi",
    settlementType: "METROPOLITAN_CITY",
    displayOrder: 1,
    isPopular: true,
    aliases: ["New Delhi", "NCT of Delhi"],
  },
  {
    name: "Greater Noida",
    slug: "greater-noida",
    stateIsoCode: "UP",
    districtName: "Gautam Buddha Nagar",
    settlementType: "INDUSTRIAL_TOWNSHIP",
    displayOrder: 4,
    isPopular: true,
    aliases: ["Gr Noida", "Noida Extension"],
  },
  {
    name: "Bengaluru",
    slug: "bengaluru",
    stateIsoCode: "KA",
    districtName: "Bengaluru Urban",
    settlementType: "METROPOLITAN_CITY",
    displayOrder: 9,
    isPopular: true,
    aliases: ["Bangalore", "Bengaluru Urban"],
  },
];

/**
 * Major Tier-1/Tier-2/State Capital cities surfaced in default Popular Cities ranking
 * (ordered cleanly after the original 12 seeded marketplace metros).
 */
export const NATIONAL_POPULAR_CITY_LGD_ORDER: Record<string, number> = {
  "250299": 13, // Kolkata
  "303088": 14, // Jaipur
  "249234": 15, // Lucknow
  "251231": 16, // Surat
  "250901": 17, // Indore
  "276386": 18, // Chandigarh
  "252220": 19, // Kochi
  "250946": 20, // Bhopal
  "249650": 21, // Patna
  "250520": 22, // Bhubaneswar
  "249854": 23, // Guwahati
  "252260": 24, // Thiruvananthapuram
  "251472": 25, // Navi Mumbai
  "251719": 26, // Visakhapatnam
  "248430": 27, // Dehradun
  "250413": 28, // Ranchi
  "250653": 29, // Raipur
  "249531": 30, // Varanasi
  "249391": 31, // Ayodhya
  "249369": 32, // Prayagraj
  "248248": 33, // Shimla
  "248177": 34, // Leh
  "253098": 35, // Port Blair
};

/**
 * Curated historical, official-rename, and alternate-spelling aliases for Indian cities.
 * Matched against canonical imported cities by LGD code so aliases never attach to the wrong homonym!
 */
export const CURATED_CITY_ALIASES_BY_LGD: Record<string, string[]> = {
  "249391": ["Faizabad"], // Ayodhya, UP
  "249369": ["Allahabad"], // Prayagraj, UP
  "250299": ["Calcutta"], // Kolkata, WB
  "252220": ["Cochin"], // Kochi, KL
  "252260": ["Trivandrum"], // Thiruvananthapuram, KL
  "249531": ["Benaras", "Banaras", "Kashi"], // Varanasi, UP
  "251719": ["Vizag", "Waltair"], // Visakhapatnam, AP
  "249854": ["Gauhati"], // Guwahati, AS
  "248248": ["Simla"], // Shimla, HP
  "253098": ["Sri Vijaya Puram"], // Port Blair, AN
  "251242": ["Baroda"], // Vadodara, GJ (fallback matched by name too below)
};

export const CURATED_CITY_ALIASES_BY_STATE_AND_NAME: ReadonlyArray<{
  stateIsoCode: string;
  cityName: string;
  aliases: string[];
}> = [
  { stateIsoCode: "GJ", cityName: "Vadodara", aliases: ["Baroda"] },
  { stateIsoCode: "MH", cityName: "Chhatrapati Sambhajinagar", aliases: ["Aurangabad"] },
  { stateIsoCode: "MH", cityName: "Aurangabad", aliases: ["Chhatrapati Sambhajinagar"] },
  { stateIsoCode: "MH", cityName: "Dharashiv", aliases: ["Osmanabad"] },
  { stateIsoCode: "MH", cityName: "Osmanabad", aliases: ["Dharashiv"] },
  { stateIsoCode: "MP", cityName: "Narmadapuram", aliases: ["Hoshangabad"] },
  { stateIsoCode: "MP", cityName: "Hoshangabad", aliases: ["Narmadapuram"] },
  { stateIsoCode: "KA", cityName: "Mysuru", aliases: ["Mysore"] },
  { stateIsoCode: "KA", cityName: "Mangaluru", aliases: ["Mangalore"] },
  { stateIsoCode: "KA", cityName: "Belagavi", aliases: ["Belgaum"] },
  { stateIsoCode: "KA", cityName: "Hubballi-Dharwad", aliases: ["Hubli", "Hubballi", "Dharwad"] },
  { stateIsoCode: "KA", cityName: "Shivamogga", aliases: ["Shimoga"] },
  { stateIsoCode: "KA", cityName: "Kalaburagi", aliases: ["Gulbarga"] },
  { stateIsoCode: "KA", cityName: "Vijayapura", aliases: ["Bijapur"] },
  { stateIsoCode: "PY", cityName: "Puducherry", aliases: ["Pondicherry"] },
  { stateIsoCode: "PY", cityName: "Pondicherry", aliases: ["Puducherry"] },
  { stateIsoCode: "TN", cityName: "Udhagamandalam", aliases: ["Ooty", "Ootacamund"] },
  { stateIsoCode: "TN", cityName: "Tiruchirappalli", aliases: ["Trichy"] },
  { stateIsoCode: "UP", cityName: "Kanpur", aliases: ["Cawnpore"] },
  { stateIsoCode: "PB", cityName: "Jalandhar", aliases: ["Jullundur"] },
  { stateIsoCode: "GA", cityName: "Panaji", aliases: ["Panjim"] },
  { stateIsoCode: "OD", cityName: "Bhubaneswar", aliases: ["Bhubaneshwar"] },
  { stateIsoCode: "UP", cityName: "Ayodhya", aliases: ["Faizabad"] },
  { stateIsoCode: "UP", cityName: "Prayagraj", aliases: ["Allahabad"] },
];

export interface ParsedStateRecord {
  lgdCode: string;
  isoCode: string;
  census2011Code: string | null;
  name: string;
  slug: string;
  normalizedName: string;
  type: StateType;
  displayOrder: number;
  aliases: string[];
}

export interface ParsedDistrictRecord {
  lgdCode: string;
  census2011Code: string | null;
  stateLgdCode: string;
  stateIsoCode: string;
  name: string;
  slug: string;
  normalizedName: string;
  displayOrder: number;
}

export interface ParsedCityRecord {
  lgdCode: string | null;
  alternateLgdCodes: string[];
  census2011Code: string | null;
  stateLgdCode: string;
  stateIsoCode: string;
  districtLgdCode: string | null;
  districtName: string | null;
  coveredDistrictNames: string[];
  name: string;
  slug: string;
  normalizedName: string;
  settlementType: SettlementType;
  pincodes: string[];
  isPopular: boolean;
  displayOrder: number;
  sourceName: string;
  sourceVersion: string;
  aliases: string[];
}

export interface MergedDuplicateFlag {
  stateIsoCode: string;
  districtName: string | null;
  keptName: string;
  keptLgdCode: string;
  keptSettlementType: SettlementType;
  mergedLgdCode: string;
  mergedRawName: string;
  mergedSettlementType: SettlementType;
  reason: string;
}

export interface ParsedIndiaLgdDataset {
  sourceName: string;
  sourceVersion: string;
  sourceUrl: string;
  states: ParsedStateRecord[];
  districts: ParsedDistrictRecord[];
  cities: ParsedCityRecord[];
  mergedDuplicates: MergedDuplicateFlag[];
  stats: {
    statesCount: number;
    unionTerritoriesCount: number;
    totalStatesAndUts: number;
    districtsCount: number;
    citiesAndTownsCount: number;
    citiesWithDistrictCount: number;
    citiesWithPincodeCount: number;
    lakshadweepCensusTownsCount: number;
    mergedDuplicatesCount: number;
    byState: Array<{
      isoCode: string;
      lgdCode: string;
      name: string;
      type: StateType;
      districts: number;
      citiesAndTowns: number;
    }>;
  };
}

export function slugifyLocation(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function cleanDisplayName(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s+\(/g, " (");
}

export function parseCsvFile(filePath: string): Array<Record<string, string>> {
  const text = fs.readFileSync(filePath, "utf8");
  const lines = text.split(/\r?\n/).filter((line) => line.length > 0);
  if (lines.length === 0) return [];

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]!;
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };

  const headers = parseLine(lines[0]!).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = parseLine(line);
    const row: Record<string, string> = {};
    for (let i = 0; i < headers.length; i += 1) {
      row[headers[i]!] = (cols[i] ?? "").trim();
    }
    return row;
  });
}

function cleanCensusCode(raw: string | undefined): string | null {
  const val = (raw ?? "").trim();
  if (!val || val === "0" || val === "00" || val === "000" || val === "NA") {
    return null;
  }
  return val;
}

export function parseIndiaLgdDataset(
  extractedDir = path.resolve(process.cwd(), "data/india-lgd/extracted")
): ParsedIndiaLgdDataset {
  const statesRows = parseCsvFile(path.join(extractedDir, `states.${LGD_SOURCE_VERSION}.csv`));
  const districtRows = parseCsvFile(path.join(extractedDir, `districts.${LGD_SOURCE_VERSION}.csv`));
  const ulbRows = parseCsvFile(path.join(extractedDir, `urban_local_bodies.${LGD_SOURCE_VERSION}.csv`));
  const coverageRows = parseCsvFile(path.join(extractedDir, `statewise_ulbs_coverage.${LGD_SOURCE_VERSION}.csv`));
  const pincodeRows = parseCsvFile(path.join(extractedDir, `pincode_urban.${LGD_SOURCE_VERSION}.csv`));
  const subdistrictRows = parseCsvFile(path.join(extractedDir, `subdistricts.${LGD_SOURCE_VERSION}.csv`));

  // 1. Validate & build all 36 States + UTs
  const stateConfigByLgd = new Map(
    INDIA_OFFICIAL_STATES_AND_UTS.map((cfg) => [cfg.lgdCode, cfg])
  );
  const stateConfigByIso = new Map(
    INDIA_OFFICIAL_STATES_AND_UTS.map((cfg) => [cfg.isoCode, cfg])
  );

  const states: ParsedStateRecord[] = [];
  for (const row of statesRows) {
    const lgdCode = row["State Code"]!;
    const cfg = stateConfigByLgd.get(lgdCode);
    if (!cfg) {
      throw new Error(`Unexpected LGD State Code "${lgdCode}" (${row["State Name (In English)"]})`);
    }
    const rawCsvType: StateType = row["State or UT"] === "U" ? "UNION_TERRITORY" : "STATE";
    if (rawCsvType !== cfg.type) {
      throw new Error(
        `State/UT type mismatch for ${cfg.name} (LGD ${lgdCode}): CSV=${rawCsvType}, expected=${cfg.type}`
      );
    }
    const aliases = new Set<string>(cfg.aliases);
    const rawEnglish = cleanDisplayName(row["State Name (In English)"] ?? "");
    if (rawEnglish && normalizeLocationAliasText(rawEnglish) !== normalizeLocationAliasText(cfg.name)) {
      aliases.add(rawEnglish);
    }
    states.push({
      lgdCode,
      isoCode: cfg.isoCode,
      census2011Code: cleanCensusCode(row["Census 2011 Code"]),
      name: cfg.name,
      slug: cfg.slug,
      normalizedName: normalizeLocationAliasText(cfg.name),
      type: cfg.type,
      displayOrder: cfg.displayOrder,
      aliases: Array.from(aliases),
    });
  }

  states.sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));

  const statesCount = states.filter((s) => s.type === "STATE").length;
  const unionTerritoriesCount = states.filter((s) => s.type === "UNION_TERRITORY").length;
  if (statesCount !== 28 || unionTerritoriesCount !== 8) {
    throw new Error(
      `Invalid State/UT count: expected 28 States and 8 UTs, got ${statesCount} States and ${unionTerritoriesCount} UTs.`
    );
  }

  // 2. Build all 790 official Districts with collision-free slugs
  const districtBaseSlugCount = new Map<string, number>();
  for (const row of districtRows) {
    const name = cleanDisplayName(row["District Name(In English)"] ?? "");
    const base = slugifyLocation(name);
    districtBaseSlugCount.set(base, (districtBaseSlugCount.get(base) ?? 0) + 1);
  }

  const usedDistrictSlugs = new Set<string>();
  const districts: ParsedDistrictRecord[] = [];
  const districtByLgd = new Map<string, ParsedDistrictRecord>();
  const districtByStateAndNormName = new Map<string, ParsedDistrictRecord>();

  for (let i = 0; i < districtRows.length; i += 1) {
    const row = districtRows[i]!;
    const stateLgdCode = row["State Code"]!;
    const stateCfg = stateConfigByLgd.get(stateLgdCode);
    if (!stateCfg) {
      throw new Error(`District "${row["District Name(In English)"]}" references unknown State Code "${stateLgdCode}"`);
    }
    const lgdCode = row["District Code"]!;
    const name = cleanDisplayName(row["District Name(In English)"] ?? "");
    const baseSlug = slugifyLocation(name);
    let slug =
      (districtBaseSlugCount.get(baseSlug) ?? 0) > 1
        ? `${baseSlug}-${stateCfg.isoCode.toLowerCase()}`
        : baseSlug;
    if (usedDistrictSlugs.has(slug)) {
      slug = `${slug}-${lgdCode}`;
    }
    usedDistrictSlugs.add(slug);

    const record: ParsedDistrictRecord = {
      lgdCode,
      census2011Code: cleanCensusCode(row["Census 2011 Code"]),
      stateLgdCode,
      stateIsoCode: stateCfg.isoCode,
      name,
      slug,
      normalizedName: normalizeLocationAliasText(name),
      displayOrder: i + 1,
    };
    districts.push(record);
    districtByLgd.set(lgdCode, record);
    districtByStateAndNormName.set(`${stateCfg.isoCode}::${record.normalizedName}`, record);
  }

  // 3. Build ULB -> Districts map (from statewise_ulbs_coverage) & ULB -> PIN codes map (from pincode_urban)
  const ulbDistrictCodes = new Map<string, Set<string>>();
  for (const row of coverageRows) {
    const ulbCode = row["Local Body Code"];
    const distCode = row["District Code"];
    if (!ulbCode || !distCode) continue;
    let set = ulbDistrictCodes.get(ulbCode);
    if (!set) {
      set = new Set<string>();
      ulbDistrictCodes.set(ulbCode, set);
    }
    set.add(distCode);
  }

  const ulbPincodes = new Map<string, Set<string>>();
  for (const row of pincodeRows) {
    const ulbCode = row["Localbody Code"];
    const pin = (row["Pincode"] ?? "").trim();
    if (!ulbCode || !/^[1-9][0-9]{5}$/.test(pin)) continue;
    let set = ulbPincodes.get(ulbCode);
    if (!set) {
      set = new Set<string>();
      ulbPincodes.set(ulbCode, set);
    }
    set.add(pin);
  }

  // 4. Parse all 5,050 ULBs, deduplicate genuine same-state+same-district+same-name LGD administrative upgrades
  interface RawCityCandidate {
    lgdCode: string;
    alternateLgdCodes: string[];
    census2011Code: string | null;
    stateLgdCode: string;
    stateIsoCode: string;
    districtLgdCode: string | null;
    districtName: string | null;
    coveredDistrictNames: string[];
    name: string;
    rawName: string;
    normalizedName: string;
    settlementType: SettlementType;
    typeRank: number;
    pincodes: Set<string>;
    isPopular: boolean;
    displayOrder: number;
    canonicalSlug?: string;
    aliases: Set<string>;
  }

  const dedupeKeyMap = new Map<string, RawCityCandidate>();
  const mergedDuplicates: MergedDuplicateFlag[] = [];
  const rawCandidates: RawCityCandidate[] = [];

  for (const row of ulbRows) {
    const lgdCode = row["Local Body Code"]!;
    const stateLgdCode = row["State Code"]!;
    const stateCfg = stateConfigByLgd.get(stateLgdCode);
    if (!stateCfg) {
      throw new Error(`ULB "${row["Local Body Name (In English)"]}" references unknown State Code "${stateLgdCode}"`);
    }

    const rawName = cleanDisplayName(row["Local Body Name (In English)"] ?? "");
    const recon = CANONICAL_LGD_CITY_RECONCILIATION[lgdCode];
    const displayName = recon ? recon.canonicalName : rawName;
    const normalizedName = normalizeLocationAliasText(displayName);
    const typeInfo = LGD_ULB_TYPE_TO_SETTLEMENT[row["Localbody Type Code"] ?? ""] ?? {
      type: "TOWN" as SettlementType,
      label: "Town",
      rank: 40,
    };

    // Resolve primary district cleanly
    const distCodes = Array.from(ulbDistrictCodes.get(lgdCode) ?? []);
    const matchedDistricts = distCodes
      .map((code) => districtByLgd.get(code))
      .filter((d): d is ParsedDistrictRecord => Boolean(d));
    let primaryDistrict: ParsedDistrictRecord | null = null;
    if (matchedDistricts.length === 1) {
      primaryDistrict = matchedDistricts[0]!;
    } else if (matchedDistricts.length > 1) {
      // Prefer district whose name matches the city name (e.g. Hyderabad District for Hyderabad ULB)
      primaryDistrict =
        matchedDistricts.find(
          (d) =>
            d.normalizedName === normalizedName ||
            d.normalizedName === normalizeLocationAliasText(rawName)
        ) ??
        matchedDistricts.sort((a, b) => a.name.localeCompare(b.name))[0]!;
    }

    const pins = new Set<string>(ulbPincodes.get(lgdCode) ?? []);
    const aliases = new Set<string>(recon?.extraAliases ?? []);
    if (recon && normalizeLocationAliasText(rawName) !== normalizedName) {
      aliases.add(rawName);
    }
    const curatedByLgd = CURATED_CITY_ALIASES_BY_LGD[lgdCode];
    if (curatedByLgd) {
      for (const a of curatedByLgd) aliases.add(a);
    }

    const popularOrder = recon?.displayOrder ?? NATIONAL_POPULAR_CITY_LGD_ORDER[lgdCode];

    const candidate: RawCityCandidate = {
      lgdCode,
      alternateLgdCodes: [],
      census2011Code: cleanCensusCode(row["Census 2011 Code"]),
      stateLgdCode,
      stateIsoCode: stateCfg.isoCode,
      districtLgdCode: primaryDistrict?.lgdCode ?? null,
      districtName: primaryDistrict?.name ?? null,
      coveredDistrictNames: matchedDistricts.map((d) => d.name),
      name: displayName,
      rawName,
      normalizedName,
      settlementType: typeInfo.type,
      typeRank: typeInfo.rank,
      pincodes: pins,
      isPopular: Boolean(popularOrder),
      displayOrder: popularOrder ?? 1000,
      canonicalSlug: recon?.canonicalSlug,
      aliases,
    };

    // Deduplicate ONLY exact same (state + district + normalizedName) LGD administrative upgrade duplicates
    const dedupeKey = primaryDistrict
      ? `${stateCfg.isoCode}::${primaryDistrict.lgdCode}::${normalizedName}`
      : `${stateCfg.isoCode}::NO_DIST::${lgdCode}`;

    const existing = dedupeKeyMap.get(dedupeKey);
    if (!existing) {
      dedupeKeyMap.set(dedupeKey, candidate);
      rawCandidates.push(candidate);
    } else {
      // Decide which ULB record takes precedence (higher municipal tier > has census code > lower LGD code)
      const candidateWins =
        candidate.typeRank > existing.typeRank ||
        (candidate.typeRank === existing.typeRank &&
          Boolean(candidate.census2011Code) &&
          !existing.census2011Code);

      const winner = candidateWins ? candidate : existing;
      const loser = candidateWins ? existing : candidate;

      winner.alternateLgdCodes.push(loser.lgdCode, ...loser.alternateLgdCodes);
      if (!winner.census2011Code && loser.census2011Code) {
        winner.census2011Code = loser.census2011Code;
      }
      for (const p of loser.pincodes) winner.pincodes.add(p);
      for (const a of loser.aliases) winner.aliases.add(a);
      if (loser.isPopular && !winner.isPopular) {
        winner.isPopular = true;
        winner.displayOrder = loser.displayOrder;
      }

      if (candidateWins) {
        dedupeKeyMap.set(dedupeKey, winner);
        const idx = rawCandidates.indexOf(existing);
        if (idx >= 0) rawCandidates[idx] = winner;
      }

      mergedDuplicates.push({
        stateIsoCode: stateCfg.isoCode,
        districtName: winner.districtName,
        keptName: winner.name,
        keptLgdCode: winner.lgdCode,
        keptSettlementType: winner.settlementType,
        mergedLgdCode: loser.lgdCode,
        mergedRawName: loser.rawName,
        mergedSettlementType: loser.settlementType,
        reason: "Same state, district, and normalized name in LGD ULB dataset (administrative upgrade / duplicate ULB code)",
      });
    }
  }

  // 5. Append Lakshadweep's 6 official Census 2011 Census Towns verified from LGD subdistricts.24Nov2026.csv
  let lakshadweepCensusTownsCount = 0;
  const lakshadweepDistrict = districts.find((d) => d.stateIsoCode === "LD") ?? null;
  for (const row of subdistrictRows) {
    if (row["State Code"] !== "31") continue;
    const subName = cleanDisplayName(row["Sub-district Name"] ?? "");
    if (!LAKSHADWEEP_OFFICIAL_CENSUS_TOWNS.has(subName)) continue;
    lakshadweepCensusTownsCount += 1;
    rawCandidates.push({
      lgdCode: `LD-SUB-${row["Sub-district Code"]}`,
      alternateLgdCodes: [],
      census2011Code: cleanCensusCode(row["Census 2011 Code"]),
      stateLgdCode: "31",
      stateIsoCode: "LD",
      districtLgdCode: lakshadweepDistrict?.lgdCode ?? null,
      districtName: lakshadweepDistrict?.name ?? "Lakshadweep",
      coveredDistrictNames: lakshadweepDistrict ? [lakshadweepDistrict.name] : ["Lakshadweep"],
      name: subName,
      rawName: subName,
      normalizedName: normalizeLocationAliasText(subName),
      settlementType: "CENSUS_TOWN",
      typeRank: 45,
      pincodes: new Set<string>(subName === "Kavaratti" ? ["682555"] : []),
      isPopular: subName === "Kavaratti",
      displayOrder: subName === "Kavaratti" ? 36 : 1000,
      aliases: new Set<string>(),
    });
  }

  // 6. Attach curated aliases matched by (stateIsoCode, cityName)
  for (const rule of CURATED_CITY_ALIASES_BY_STATE_AND_NAME) {
    const normTarget = normalizeLocationAliasText(rule.cityName);
    const matching = rawCandidates.filter(
      (c) => c.stateIsoCode === rule.stateIsoCode && c.normalizedName === normTarget
    );
    if (matching.length === 1) {
      for (const alias of rule.aliases) {
        if (normalizeLocationAliasText(alias) !== matching[0]!.normalizedName) {
          matching[0]!.aliases.add(alias);
        }
      }
    } else if (matching.length > 1) {
      // If homonym exists within same state (e.g. Vijayapura district HQ vs Vijayapura town in Bengaluru Rural), prefer higher tier
      const best = [...matching].sort((a, b) => b.typeRank - a.typeRank)[0]!;
      for (const alias of rule.aliases) {
        if (normalizeLocationAliasText(alias) !== best.normalizedName) {
          best.aliases.add(alias);
        }
      }
    }
  }

  // 7. Build final deterministic slug assignment across all cities + canonical umbrellas
  const baseSlugCounts = new Map<string, number>();
  for (const u of CANONICAL_UMBRELLA_CITIES) {
    const base = slugifyLocation(u.slug);
    baseSlugCounts.set(base, (baseSlugCounts.get(base) ?? 0) + 1);
  }
  for (const c of rawCandidates) {
    const base = c.canonicalSlug ?? slugifyLocation(c.name);
    baseSlugCounts.set(base, (baseSlugCounts.get(base) ?? 0) + 1);
  }

  const usedCitySlugs = new Set<string>();
  const cities: ParsedCityRecord[] = [];

  // First emit canonical umbrella cities so their slugs (delhi, greater-noida, bengaluru) are reserved cleanly
  for (const u of CANONICAL_UMBRELLA_CITIES) {
    const stateCfg = stateConfigByIso.get(u.stateIsoCode)!;
    const dist = districtByStateAndNormName.get(
      `${u.stateIsoCode}::${normalizeLocationAliasText(u.districtName)}`
    );
    usedCitySlugs.add(u.slug);
    cities.push({
      lgdCode: null,
      alternateLgdCodes: [],
      census2011Code: null,
      stateLgdCode: stateCfg.lgdCode,
      stateIsoCode: stateCfg.isoCode,
      districtLgdCode: dist?.lgdCode ?? null,
      districtName: dist?.name ?? u.districtName,
      coveredDistrictNames: dist ? [dist.name] : [u.districtName],
      name: u.name,
      slug: u.slug,
      normalizedName: normalizeLocationAliasText(u.name),
      settlementType: u.settlementType,
      pincodes: [],
      isPopular: u.isPopular,
      displayOrder: u.displayOrder,
      sourceName: "CANONICAL_INDIA_METRO_UMBRELLA",
      sourceVersion: LGD_SOURCE_VERSION,
      aliases: [...u.aliases],
    });
  }

  // Sort candidates so canonical/popular cities claim clean slugs first (e.g., Hyderabad Telangana claims `hyderabad`, while Hyderabad Unnao UP gets `hyderabad-unnao-up`)
  const sortedCandidates = [...rawCandidates].sort((a, b) => {
    if (Boolean(a.canonicalSlug) !== Boolean(b.canonicalSlug)) {
      return a.canonicalSlug ? -1 : 1;
    }
    if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
    if (b.typeRank !== a.typeRank) return b.typeRank - a.typeRank;
    return a.name.localeCompare(b.name) || a.stateIsoCode.localeCompare(b.stateIsoCode);
  });

  for (const c of sortedCandidates) {
    const baseSlug = c.canonicalSlug ?? slugifyLocation(c.name);
    let slug = baseSlug;

    if (c.canonicalSlug && !usedCitySlugs.has(c.canonicalSlug)) {
      slug = c.canonicalSlug;
    } else if ((baseSlugCounts.get(baseSlug) ?? 0) > 1 || usedCitySlugs.has(baseSlug)) {
      const distSlug = c.districtName ? slugifyLocation(c.districtName) : "";
      const stateSlugPart = c.stateIsoCode.toLowerCase();
      if (distSlug && distSlug !== baseSlug) {
        slug = `${baseSlug}-${distSlug}-${stateSlugPart}`;
      } else {
        slug = `${baseSlug}-${stateSlugPart}`;
      }
      if (usedCitySlugs.has(slug)) {
        slug = `${slug}-${c.lgdCode}`;
      }
    }
    if (usedCitySlugs.has(slug)) {
      slug = `${baseSlug}-${c.lgdCode}`;
    }
    usedCitySlugs.add(slug);

    cities.push({
      lgdCode: c.lgdCode,
      alternateLgdCodes: Array.from(new Set(c.alternateLgdCodes)),
      census2011Code: c.census2011Code,
      stateLgdCode: c.stateLgdCode,
      stateIsoCode: c.stateIsoCode,
      districtLgdCode: c.districtLgdCode,
      districtName: c.districtName,
      coveredDistrictNames: c.coveredDistrictNames,
      name: c.name,
      slug,
      normalizedName: c.normalizedName,
      settlementType: c.settlementType,
      pincodes: Array.from(c.pincodes).sort(),
      isPopular: c.isPopular,
      displayOrder: c.displayOrder,
      sourceName:
        c.settlementType === "CENSUS_TOWN"
          ? "LGD_SUBDISTRICT_2026_CENSUS_2011"
          : LGD_SOURCE_NAME,
      sourceVersion: LGD_SOURCE_VERSION,
      aliases: Array.from(c.aliases),
    });
  }

  // Final deterministic sort
  cities.sort((a, b) => {
    if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
    return a.name.localeCompare(b.name) || a.stateIsoCode.localeCompare(b.stateIsoCode);
  });

  // Compute state-wise stats
  const distCountByState = new Map<string, number>();
  for (const d of districts) {
    distCountByState.set(d.stateIsoCode, (distCountByState.get(d.stateIsoCode) ?? 0) + 1);
  }
  const cityCountByState = new Map<string, number>();
  for (const c of cities) {
    cityCountByState.set(c.stateIsoCode, (cityCountByState.get(c.stateIsoCode) ?? 0) + 1);
  }

  const byState = states
    .map((s) => ({
      isoCode: s.isoCode,
      lgdCode: s.lgdCode,
      name: s.name,
      type: s.type,
      districts: distCountByState.get(s.isoCode) ?? 0,
      citiesAndTowns: cityCountByState.get(s.isoCode) ?? 0,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    sourceName: LGD_SOURCE_NAME,
    sourceVersion: LGD_SOURCE_VERSION,
    sourceUrl: LGD_SOURCE_URL,
    states,
    districts,
    cities,
    mergedDuplicates,
    stats: {
      statesCount,
      unionTerritoriesCount,
      totalStatesAndUts: states.length,
      districtsCount: districts.length,
      citiesAndTownsCount: cities.length,
      citiesWithDistrictCount: cities.filter((c) => Boolean(c.districtLgdCode)).length,
      citiesWithPincodeCount: cities.filter((c) => c.pincodes.length > 0).length,
      lakshadweepCensusTownsCount,
      mergedDuplicatesCount: mergedDuplicates.length,
      byState,
    },
  };
}
