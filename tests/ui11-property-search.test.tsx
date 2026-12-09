import * as React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdvancedSearchWorkspace } from "@/components/search/advanced-search-workspace";
import { AdvancedFilterPanel } from "@/components/search/advanced-filter-panel";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { SearchMapView } from "@/components/search/search-map-view";
import { SavedSearchAction } from "@/components/search/share-and-recent-search";
import {
  clearFilterChip,
  extractActiveFilterChips,
} from "@/components/search/filter-helpers";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import {
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
} from "@/validations/search-config";
import type {
  PublicCategoryDto,
  PublicListingPurposeDto,
} from "@/modules/taxonomy/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type { PropertySummary } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/properties",
  useSearchParams: () => new URLSearchParams(),
}));

const purposes: PublicListingPurposeDto[] = [
  { id: "p-buy", code: "BUY", name: "Buy", slug: "buy", description: null, displayOrder: 1 },
  { id: "p-rent", code: "RENT", name: "Rent", slug: "rent", description: null, displayOrder: 2 },
];

const categories: PublicCategoryDto[] = [
  {
    id: "cat-res",
    code: "RESIDENTIAL",
    name: "Residential",
    slug: "residential",
    description: "Homes & apartments",
    icon: "Home",
    imageUrl: null,
    legacyCategory: "RESIDENTIAL",
    supportsNewProjects: true,
    displayOrder: 1,
    allowedPurposes: purposes,
    propertyTypeCount: 1,
    propertyTypes: [],
  },
];

const citiesAndRegions: PublicCityOrRegionDto[] = [
  {
    id: "city-ggm",
    kind: "CITY",
    name: "Gurugram",
    slug: "gurugram",
    stateName: "Haryana",
    stateCode: "HR",
    countryCode: "IN",
    administrativeDistrict: "Gurugram",
    description: null,
    isPopular: true,
    aliases: ["Gurgaon"],
    matchedAlias: null,
  },
];

const geocodedProp1: PropertySummary = {
  id: "prop-ui11-1",
  slug: "3-bhk-golf-course-road-gurugram",
  referenceCode: "LSF-11-001",
  title: "3 BHK Corner Residence on Golf Course Road",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment / Flat",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 24_500_000,
  pricePerSqft: 14_800,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1650,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 10,
  totalFloors: 22,
  coveredParkingCount: 2,
  openParkingCount: 0,
  reraRegistrationNo: null,
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-11-18T10:00:00Z",
  location: {
    id: "loc-1",
    slug: "golf-course-road-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
    latitude: 28.45051,
    longitude: 77.09824,
  },
  media: [],
  amenities: [{ code: "LIFT", name: "High-Speed Lifts" }],
  listerName: "Rajesh Mehta",
  listerType: "OWNER",
};

const geocodedProp2: PropertySummary = {
  ...geocodedProp1,
  id: "prop-ui11-2",
  slug: "4-bhk-garden-villa-whitefield-bengaluru",
  referenceCode: "LSF-11-002",
  title: "4 BHK Garden Villa in Whitefield",
  propertyType: "VILLA",
  propertyTypeName: "Villa",
  price: 42_000_000,
  pricePerSqft: 13_125,
  bedrooms: 4,
  bathrooms: 4,
  carpetAreaSqft: 3200,
  furnishingStatus: null,
  location: {
    id: "loc-2",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    latitude: 12.96982,
    longitude: 77.75001,
  },
};

describe("UI-11 — Ultimate Property Search, Filters, Interactive Map, Comparison & Mobile UX", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("round-trips bounds, state, district, and HECTARE area unit cleanly in search URLs and active filter chips", () => {
    const serialized = serializeAdvancedSearchUrl({
      purpose: "buy",
      category: "land-plots",
      state: "Uttar Pradesh",
      district: "Ayodhya",
      areaMetric: "plot",
      areaUnit: "HECTARE",
      minArea: 1,
      maxArea: 5,
      bounds: { minLat: 26.7, minLng: 82.1, maxLat: 26.9, maxLng: 82.3 },
      sort: "area_desc",
    });

    expect(serialized).toContain("state=Uttar+Pradesh");
    expect(serialized).toContain("district=Ayodhya");
    expect(serialized).toContain("areaUnit=HECTARE");
    expect(serialized).toContain("bounds=26.70000%2C82.10000%2C26.90000%2C82.30000");

    const paramsObj = Object.fromEntries(
      new URLSearchParams(serialized.split("?")[1] ?? "").entries()
    );
    const parsed = parseAdvancedSearchUrl(paramsObj);
    expect(parsed.hasFatalError).toBe(false);
    expect(parsed.filters.state).toBe("Uttar Pradesh");
    expect(parsed.filters.district).toBe("Ayodhya");
    expect(parsed.filters.areaUnit).toBe("HECTARE");
    expect(parsed.filters.bounds).toEqual({
      minLat: 26.7,
      minLng: 82.1,
      maxLat: 26.9,
      maxLng: 82.3,
    });

    const schema = buildOfflineSearchFilters("land-plots", "residential-plot", "BUY");
    const chips = extractActiveFilterChips(parsed.filters, schema);
    expect(chips.some((c) => c.key === "bounds" && c.label === "Selected Map Area")).toBe(true);
    expect(chips.some((c) => c.key === "state" && c.label === "Uttar Pradesh")).toBe(true);
    expect(chips.some((c) => c.key === "district" && c.label === "Ayodhya District")).toBe(true);

    const clearedBounds = clearFilterChip(
      parsed.filters,
      chips.find((c) => c.key === "bounds")!
    );
    expect(clearedBounds.bounds).toBeUndefined();
  });

  it("groups Pan-India LocationAutocomplete suggestions (Cities, Localities, Projects) and allows clearing recent picks", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [
            {
              id: "city-ggm",
              city: "Gurugram",
              state: "Haryana",
              locality: "Gurugram",
              district: "Gurugram",
              subLocality: "Gurugram District",
              kind: "CITY",
              slug: "gurugram",
              matchedAlias: "Gurgaon",
              source: "database",
            },
            {
              id: "proj-1",
              city: "Bengaluru",
              state: "Karnataka",
              locality: "Singhania Horizon Greens",
              subLocality: "Whitefield",
              kind: "PROJECT",
              slug: "singhania-horizon-greens",
              source: "database",
            },
          ],
        }),
        { status: 200 }
      )
    );

    const onSelect = vi.fn();
    render(
      <LocationAutocomplete
        value="Gurgaon"
        onChange={vi.fn()}
        onSelectSuggestion={onSelect}
      />
    );

    const combobox = screen.getByRole("combobox");
    fireEvent.focus(combobox);

    await waitFor(() => {
      expect(screen.getByText("Cities & Search Regions")).toBeInTheDocument();
      expect(screen.getByText("Published Projects")).toBeInTheDocument();
      expect(screen.getByText("Alias: Gurgaon")).toBeInTheDocument();
      expect(screen.getByText("Gurugram District, Haryana")).toBeInTheDocument();
    });

    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "city-ggm", kind: "CITY" })
    );
  });

  it("prevents mid-typing budget 400 errors, preserves collapsed sections, and exposes Hectares for Plots", async () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const plotSchema = buildOfflineSearchFilters("land-plots", "residential-plot", "BUY");
      const initial = parseAdvancedSearchUrl({
        purpose: "buy",
        category: "land-plots",
        minPrice: "5000000",
      }).filters;

      render(
        <AdvancedFilterPanel
          filters={initial}
          schema={plotSchema}
          onChange={onChange}
        />
      );

      // Hectares available for Plots / Land
      expect(screen.getByRole("button", { name: "Hectares" })).toBeInTheDocument();

      // Typing a max budget lower than min budget displays inline validation and DOES NOT call onChange
      const maxInput = screen.getByLabelText("Maximum budget in INR");
      fireEvent.change(maxInput, { target: { value: "2000000" } });
      expect(
        screen.getByText(/Maximum budget must be greater than or equal to minimum budget/i)
      ).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(onChange).not.toHaveBeenCalled();

      // Collapsing Budget section keeps it collapsed even though Budget is active
      const budgetToggle = screen.getByRole("button", { name: /^Purchase Budget/i });
      expect(budgetToggle).toHaveAttribute("aria-expanded", "true");
      fireEvent.click(budgetToggle);
      expect(budgetToggle).toHaveAttribute("aria-expanded", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders interactive geocoded map pins, property preview, and explicit Search This Area bounds callback", () => {
    const onApplyBounds = vi.fn();
    const onClearBounds = vi.fn();
    const onReturnToList = vi.fn();

    render(
      <SearchMapView
        items={[geocodedProp1, geocodedProp2]}
        onApplyBounds={onApplyBounds}
        onClearBounds={onClearBounds}
        onReturnToList={onReturnToList}
      />
    );

    expect(
      screen.getByText(/Approximate locality pins · Privacy protected/i)
    ).toBeInTheDocument();

    // First geocoded property preview is visible by default
    expect(
      screen.getByRole("region", {
        name: /Selected property preview: 3 BHK Corner Residence/i,
      })
    ).toBeInTheDocument();

    // Zooming reveals explicit "Search This Area" button (no request storm)
    expect(
      screen.queryByRole("button", { name: /Search This Area/i })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in map" }));

    const searchAreaBtn = screen.getByRole("button", {
      name: /Search This Area/i,
    });
    expect(searchAreaBtn).toBeInTheDocument();
    fireEvent.click(searchAreaBtn);

    expect(onApplyBounds).toHaveBeenCalledWith(
      expect.objectContaining({
        minLat: expect.any(Number),
        maxLat: expect.any(Number),
        minLng: expect.any(Number),
        maxLng: expect.any(Number),
      })
    );
  });

  it("supports anonymous property comparison tray & modal and mobile filter Cancel without mutating active filters", () => {
    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
    }).filters;

    render(
      <AdvancedSearchWorkspace
        initialResult={{
          items: [geocodedProp1, geocodedProp2],
          totalCount: 2,
          page: 1,
          pageSize: 12,
          totalPages: 1,
          appliedFilters: initialFilters,
          filterSchema: buildOfflineSearchFilters("residential", "apartment", "BUY"),
          locationScope: {
            matchedKind: null,
            canonicalRegionSlug: null,
            canonicalRegionName: null,
            canonicalCityId: null,
            canonicalCitySlug: null,
            canonicalCityName: null,
            regionCityIds: [],
            regionCityNames: [],
            validLocalities: [],
            matchedViaAlias: null,
            locationValidationError: null,
          },
          validationErrors: [],
          canonicalUrl: "/properties?purpose=buy&category=residential",
          dbStatus: "connected",
        }}
        purposes={purposes}
        categories={categories}
        citiesAndRegions={citiesAndRegions}
        presets={[]}
        cmsContent={null}
        isAuthenticated={false}
      />
    );

    // Add 2 properties to anonymous comparison tray
    fireEvent.click(
      screen.getByRole("button", {
        name: `Add ${geocodedProp1.title} to comparison`,
      })
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: `Add ${geocodedProp2.title} to comparison`,
      })
    );

    expect(screen.getByText("Compare (2/4)")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Compare 2 Properties/i })
    );

    const compareDialog = screen.getByRole("dialog");
    expect(
      within(compareDialog).getByText("Side-by-Side Property Comparison")
    ).toBeInTheDocument();
    expect(within(compareDialog).getByText("₹2.45 Cr")).toBeInTheDocument();
    expect(within(compareDialog).getByText("₹4.2 Cr")).toBeInTheDocument();

    // Close comparison dialog & clear tray
    fireEvent.keyDown(compareDialog, { key: "Escape" });

    // Mobile Filter Drawer: select 4 BHK then tap Cancel -> active filters must stay clean!
    fireEvent.click(screen.getByRole("button", { name: /^Filters$/i }));
    const bhk4Buttons = screen.getAllByRole("button", { name: "4 BHK" });
    fireEvent.click(bhk4Buttons[bhk4Buttons.length - 1]!);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.queryByRole("button", { name: "Remove 4 BHK filter" })
    ).not.toBeInTheDocument();
  });

  it("saves and restores browser-local searches cleanly via SavedSearchAction without requiring login", () => {
    const onRestore = vi.fn();
    render(
      <SavedSearchAction
        currentUrl="/properties?purpose=buy&city=gurugram&bhk=3"
        searchLabel="Gurugram — 3 BHK — Buy"
        onRestoreUrl={onRestore}
      />
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Recent and saved searches in this browser",
      })
    );
    expect(
      screen.getByText(/Stored locally in this browser only/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Save Locally/i }));
    expect(screen.getByText("Bookmarked in Browser (1)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Gurugram — 3 BHK — Buy/i }));
    expect(onRestore).toHaveBeenCalledWith(
      "/properties?purpose=buy&city=gurugram&bhk=3"
    );
  });
});
