import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import {
  INDIA_OFFICIAL_STATES_AND_UTS,
  parseIndiaLgdDataset,
} from "@/modules/locations/india-lgd-dataset";
import {
  cityInputSchema,
  districtInputSchema,
  publicCitySearchQuerySchema,
  publicDistrictSearchQuerySchema,
} from "@/validations/locations";
import { propertyPostingMutationSchema } from "@/validations/property-posting";
import {
  buildSearchQueryString,
  parseSearchUrlParams,
} from "@/validations/search";
import { CitySelector } from "@/components/navigation/city-selector";

describe("Pan-India Location Database — Official 28 States + 8 UTs & LGD 24Nov2026", () => {
  it("defines exactly 28 States and 8 Union Territories (36 total) with accurate administrative classification", () => {
    const states = INDIA_OFFICIAL_STATES_AND_UTS.filter((s) => s.type === "STATE");
    const uts = INDIA_OFFICIAL_STATES_AND_UTS.filter(
      (s) => s.type === "UNION_TERRITORY"
    );

    expect(states).toHaveLength(28);
    expect(uts).toHaveLength(8);
    expect(INDIA_OFFICIAL_STATES_AND_UTS).toHaveLength(36);

    const byCode = new Map(
      INDIA_OFFICIAL_STATES_AND_UTS.map((item) => [item.isoCode, item])
    );

    // Explicitly verify all 8 Union Territories are NEVER misclassified as States
    for (const utCode of ["AN", "CH", "DH", "DL", "JK", "LA", "LD", "PY"]) {
      expect(byCode.get(utCode)?.type).toBe("UNION_TERRITORY");
    }

    // Verify merged Dadra & Nagar Haveli and Daman & Diu is a single UT
    expect(byCode.get("DH")?.name).toBe(
      "Dadra and Nagar Haveli and Daman and Diu"
    );
    expect(byCode.get("LA")?.name).toBe("Ladakh");
    expect(byCode.get("JK")?.name).toBe("Jammu and Kashmir");
    expect(byCode.get("DL")?.name).toBe("Delhi");

    // Verify Delhi NCR is NOT treated as a state
    expect(
      INDIA_OFFICIAL_STATES_AND_UTS.some((s) => /ncr/i.test(s.name))
    ).toBe(false);

    // Unique ISO codes, slugs, and LGD codes
    expect(new Set(INDIA_OFFICIAL_STATES_AND_UTS.map((s) => s.isoCode)).size).toBe(36);
    expect(new Set(INDIA_OFFICIAL_STATES_AND_UTS.map((s) => s.slug)).size).toBe(36);
    expect(new Set(INDIA_OFFICIAL_STATES_AND_UTS.map((s) => s.lgdCode)).size).toBe(36);
  });

  it("parses authoritative LGD 24Nov2026 datasets with 790 districts, 5,050+ cities/towns, zero slug collisions, and clean homonym disambiguation", () => {
    const dataset = parseIndiaLgdDataset();

    expect(dataset.stats.statesCount).toBe(28);
    expect(dataset.stats.unionTerritoriesCount).toBe(8);
    expect(dataset.stats.totalStatesAndUts).toBe(36);
    expect(dataset.stats.districtsCount).toBe(790);
    expect(dataset.stats.citiesAndTownsCount).toBeGreaterThanOrEqual(5050);
    expect(dataset.stats.citiesWithPincodeCount).toBeGreaterThan(4900);
    expect(dataset.stats.lakshadweepCensusTownsCount).toBe(6);

    // Every single one of the 36 States & Union Territories has at least 1 settlement
    for (const row of dataset.stats.byState) {
      expect(row.districts).toBeGreaterThanOrEqual(1);
      expect(row.citiesAndTowns).toBeGreaterThanOrEqual(1);
    }

    // Zero duplicate slugs across all districts and all cities/towns
    const districtSlugs = new Set(dataset.districts.map((d) => d.slug));
    expect(districtSlugs.size).toBe(dataset.districts.length);
    const citySlugs = new Set(dataset.cities.map((c) => c.slug));
    expect(citySlugs.size).toBe(dataset.cities.length);

    // Homonym across different states: Hyderabad (Telangana) vs Hyderabad (Unnao, UP)
    const hyderabads = dataset.cities.filter(
      (c) => c.name.toLowerCase() === "hyderabad"
    );
    expect(hyderabads).toHaveLength(2);
    const hydTg = hyderabads.find((c) => c.stateIsoCode === "TG");
    const hydUp = hyderabads.find((c) => c.stateIsoCode === "UP");
    expect(hydTg?.slug).toBe("hyderabad");
    expect(hydUp?.slug).toBe("hyderabad-unnao-up");
    expect(hydUp?.districtName).toBe("Unnao");

    // Same-state different-district homonyms: Karjat (Raigad vs Ahilyanagar, MH)
    const karjats = dataset.cities.filter(
      (c) => c.stateIsoCode === "MH" && c.name.toLowerCase() === "karjat"
    );
    expect(karjats).toHaveLength(2);
    expect(new Set(karjats.map((c) => c.districtName))).toEqual(
      new Set(["Raigad", "Ahilyanagar"])
    );
    expect(new Set(karjats.map((c) => c.slug)).size).toBe(2);

    // Canonical reconciliation + official spelling/rename aliases
    const ahmedabad = dataset.cities.find((c) => c.slug === "ahmedabad");
    expect(ahmedabad?.lgdCode).toBe("251096");
    expect(ahmedabad?.aliases).toContain("Ahmadabad");

    const mumbai = dataset.cities.find((c) => c.slug === "mumbai");
    expect(mumbai?.lgdCode).toBe("251488");
    expect(mumbai?.aliases).toEqual(expect.arrayContaining(["Greater Mumbai", "Bombay"]));

    const chennai = dataset.cities.find((c) => c.slug === "chennai");
    expect(chennai?.lgdCode).toBe("252294");
    expect(chennai?.aliases).toEqual(expect.arrayContaining(["Madras", "Greater Chennai Corporation"]));

    const ayodhya = dataset.cities.find(
      (c) => c.stateIsoCode === "UP" && c.name === "Ayodhya"
    );
    expect(ayodhya?.lgdCode).toBe("249391");
    expect(ayodhya?.aliases).toContain("Faizabad");

    const prayagraj = dataset.cities.find(
      (c) => c.stateIsoCode === "UP" && c.name === "Prayagraj"
    );
    expect(prayagraj?.lgdCode).toBe("249369");
    expect(prayagraj?.aliases).toContain("Allahabad");

    // Lakshadweep Census Towns present and accurately tagged
    const kavaratti = dataset.cities.find(
      (c) => c.stateIsoCode === "LD" && c.name === "Kavaratti"
    );
    expect(kavaratti?.settlementType).toBe("CENSUS_TOWN");

    // Same-district LGD administrative upgrade deduplication logged cleanly (Itanagar MC supersedes TP)
    const itanagars = dataset.cities.filter(
      (c) => c.stateIsoCode === "AR" && c.name === "Itanagar"
    );
    expect(itanagars).toHaveLength(1);
    expect(itanagars[0]?.settlementType).toBe("MUNICIPAL_CORPORATION");
    expect(itanagars[0]?.alternateLgdCodes).toContain("249701");
    expect(dataset.mergedDuplicates.length).toBe(4);
  });

  it("validates district schemas, pan-India city filters, search state/district URLs, and controlled custom locality posting", () => {
    expect(
      districtInputSchema.safeParse({
        stateId: "cmwiug7wj01cxsck2s2fjlfea",
        name: "Ayodhya",
        slug: "ayodhya",
        lgdCode: "140",
      }).success
    ).toBe(true);

    expect(
      cityInputSchema.safeParse({
        stateId: "cmwiug7wj01cxsck2s2fjlfea",
        districtId: "cmwiug7wj01cxsck2s2fjlfeb",
        name: "Ayodhya",
        slug: "ayodhya",
        settlementType: "MUNICIPAL_CORPORATION",
        pincodes: ["224123"],
      }).success
    ).toBe(true);

    expect(
      publicCitySearchQuerySchema.parse({
        q: "Ayodhya",
        stateCode: "UP",
        page: "1",
        limit: "25",
      })
    ).toMatchObject({
      q: "Ayodhya",
      stateCode: "UP",
      page: 1,
      limit: 25,
    });

    expect(
      publicDistrictSearchQuerySchema.parse({ stateCode: "HP" })
    ).toMatchObject({ stateCode: "HP", limit: 100 });

    // Property posting supports newly imported Pan-India cities via customLocalityName
    const customLocDraft = propertyPostingMutationSchema.safeParse({
      mode: "DRAFT",
      listingPurposeCode: "BUY",
      propertyTypeDefinitionId: "cmwiug7wj01cxsck2s2fjlfea",
      cityId: "cmwiug7wj01cxsck2s2fjlfeb",
      localityId: null,
      customLocalityName: "Ram Path Extension",
      price: 8500000,
    });
    expect(customLocDraft.success).toBe(true);

    // Rejects when BOTH localityId and customLocalityName are missing
    const missingLocDraft = propertyPostingMutationSchema.safeParse({
      mode: "DRAFT",
      listingPurposeCode: "BUY",
      propertyTypeDefinitionId: "cmwiug7wj01cxsck2s2fjlfea",
      cityId: "cmwiug7wj01cxsck2s2fjlfeb",
      localityId: null,
      customLocalityName: "",
      price: 8500000,
    });
    expect(missingLocDraft.success).toBe(false);

    // Search URL builder/parser preserves state + district + city cleanly
    const qs = buildSearchQueryString({
      intent: "buy",
      state: "Uttar Pradesh",
      district: "Ayodhya",
      city: "Ayodhya",
    });
    expect(qs).toContain("state=Uttar+Pradesh");
    expect(qs).toContain("district=Ayodhya");
    expect(qs).toContain("city=Ayodhya");

    const parsed = parseSearchUrlParams({
      intent: "buy",
      state: "Uttar Pradesh",
      district: "Ayodhya",
      city: "Ayodhya",
    });
    expect(parsed.filters.state).toBe("Uttar Pradesh");
    expect(parsed.filters.district).toBe("Ayodhya");
    expect(parsed.filters.city).toBe("Ayodhya");
  });
});

describe("Pan-India CitySelector UI — States/UTs Filter & Disambiguated Remote Search", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/locations/states")) {
        return new Response(
          JSON.stringify({
            items: [
              { id: "st-up", code: "UP", name: "Uttar Pradesh", slug: "uttar-pradesh", type: "STATE", districtCount: 75, cityCount: 771 },
              { id: "st-ld", code: "LD", name: "Lakshadweep", slug: "lakshadweep", type: "UNION_TERRITORY", districtCount: 1, cityCount: 6 },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.startsWith("/api/locations/cities")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "city-hyd-tg",
                kind: "CITY",
                name: "Hyderabad",
                slug: "hyderabad",
                stateName: "Telangana",
                stateCode: "TG",
                stateType: "STATE",
                districtName: "Hyderabad",
                settlementTypeLabel: "Municipal Corporation",
                isPopular: true,
                aliases: [],
                matchedAlias: null,
              },
              {
                id: "city-hyd-up",
                kind: "CITY",
                name: "Hyderabad",
                slug: "hyderabad-unnao-up",
                stateName: "Uttar Pradesh",
                stateCode: "UP",
                stateType: "STATE",
                districtName: "Unnao",
                settlementTypeLabel: "Town / Nagar Panchayat",
                isPopular: false,
                aliases: [],
                matchedAlias: null,
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    }) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("loads States & UTs filter and disambiguates same-name Indian cities with district & state context", async () => {
    const onSelect = vi.fn();
    render(
      <CitySelector
        selectedCity="ALL_INDIA"
        onSelectCity={onSelect}
        initialCities={[
          {
            id: "city-ggn",
            kind: "CITY",
            name: "Gurugram",
            slug: "gurugram",
            stateName: "Haryana",
            isPopular: true,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("combobox", { name: "Global City Selector" }));

    await waitFor(() => {
      expect(
        screen.getByLabelText("Filter cities by State or Union Territory")
      ).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText("Search supported cities");
    fireEvent.change(searchInput, { target: { value: "Hyderabad" } });

    await waitFor(() => {
      expect(screen.getByText(/Unnao Dist\., Uttar Pradesh/i)).toBeInTheDocument();
      expect(screen.getByText("Telangana")).toBeInTheDocument();
    });
  });
});
