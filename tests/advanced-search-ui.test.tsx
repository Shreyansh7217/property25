import * as React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdvancedSearchWorkspace } from "@/components/search/advanced-search-workspace";
import { SearchFiltersConsole } from "@/components/admin/search-filters-console";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import type { PublicCategoryDto, PublicListingPurposeDto } from "@/modules/taxonomy/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/properties",
  useSearchParams: () => new URLSearchParams(),
}));

const purposes: PublicListingPurposeDto[] = [
  { id: "p-buy", code: "BUY", name: "Buy", slug: "buy", description: null, displayOrder: 1 },
  { id: "p-rent", code: "RENT", name: "Rent", slug: "rent", description: null, displayOrder: 2 },
  { id: "p-lease", code: "LEASE", name: "Lease", slug: "lease", description: null, displayOrder: 3 },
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
    allowedPurposes: purposes.slice(0, 2),
    propertyTypeCount: 1,
    propertyTypes: [
      {
        id: "pt-apt",
        categoryId: "cat-res",
        categoryCode: "RESIDENTIAL",
        categorySlug: "residential",
        categoryName: "Residential",
        code: "APARTMENT",
        name: "Apartment / Flat",
        slug: "apartment",
        description: "Multi-storey flats",
        icon: "Building2",
        imageUrl: null,
        legacyPropertyType: "APARTMENT",
        supportsNewProjects: true,
        schemaVersion: 1,
        displayOrder: 1,
        contextCategoryCodes: [],
        allowedPurposes: purposes.slice(0, 2),
      },
    ],
  },
  {
    id: "cat-land",
    code: "PLOT_LAND",
    name: "Land & Plots",
    slug: "land-plots",
    description: "Plots & land parcels",
    icon: "LandPlot",
    imageUrl: null,
    legacyCategory: "PLOT_LAND",
    supportsNewProjects: false,
    displayOrder: 2,
    allowedPurposes: [purposes[0]!, purposes[2]!],
    propertyTypeCount: 1,
    propertyTypes: [
      {
        id: "pt-rplot",
        categoryId: "cat-land",
        categoryCode: "PLOT_LAND",
        categorySlug: "land-plots",
        categoryName: "Land & Plots",
        code: "RESIDENTIAL_PLOT",
        name: "Residential Plot",
        slug: "residential-plot",
        description: "Freehold residential plot",
        icon: "LandPlot",
        imageUrl: null,
        legacyPropertyType: "RESIDENTIAL_PLOT",
        supportsNewProjects: false,
        schemaVersion: 1,
        displayOrder: 1,
        contextCategoryCodes: [],
        allowedPurposes: [purposes[0]!],
      },
    ],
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
    description: "NCR financial corridor",
    isPopular: true,
    aliases: ["Gurgaon"],
    matchedAlias: null,
  },
];

describe("Prompt 06 Tests H & I: Interactive Advanced Property Search & Admin UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("Test H: renders desktop filters, chip removal, taxonomy filter pruning, and honest empty state", async () => {
    const plotSchema = buildOfflineSearchFilters("land-plots", "residential-plot", "BUY");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("/api/search/filters")) {
        return new Response(JSON.stringify(plotSchema), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 12,
          totalPages: 0,
          appliedFilters: parseAdvancedSearchUrl({ purpose: "buy", category: "land-plots" }).filters,
          filterSchema: plotSchema,
          locationScope: {
            matchedKind: "CITY",
            canonicalRegionSlug: null,
            canonicalRegionName: null,
            canonicalCityId: "city-ggm",
            canonicalCitySlug: "gurugram",
            canonicalCityName: "Gurugram",
            regionCityIds: [],
            regionCityNames: [],
            validLocalities: [],
            matchedViaAlias: null,
            locationValidationError: null,
          },
          validationErrors: [],
          warnings: [],
          canonicalUrl: "/properties?purpose=buy&category=land-plots&city=gurugram",
          dbStatus: "connected",
          statusMessage: "No published live listings currently match this filter combination.",
        }),
        { status: 200 }
      );
    });

    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      city: "gurugram",
      bhk: "3",
    }).filters;

    render(
      <AdvancedSearchWorkspace
        initialResult={{
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 12,
          totalPages: 0,
          appliedFilters: initialFilters,
          filterSchema: buildOfflineSearchFilters("residential", "apartment", "BUY"),
          locationScope: {
            matchedKind: "CITY",
            canonicalRegionSlug: null,
            canonicalRegionName: null,
            canonicalCityId: "city-ggm",
            canonicalCitySlug: "gurugram",
            canonicalCityName: "Gurugram",
            regionCityIds: [],
            regionCityNames: [],
            validLocalities: [],
            matchedViaAlias: "Gurgaon",
            locationValidationError: null,
          },
          validationErrors: [],
          canonicalUrl: "/properties?purpose=buy&category=residential&city=gurugram&bhk=3",
          dbStatus: "connected",
        }}
        purposes={purposes}
        categories={categories}
        citiesAndRegions={citiesAndRegions}
        presets={[
          {
            id: "preset-1",
            slug: "3-bhk-apartments",
            label: "3 BHK Homes",
            description: null,
            purposeCode: "BUY",
            categorySlug: "residential",
            propertyTypeSlug: "apartment",
            citySlug: null,
            icon: null,
            filterParams: { purpose: "buy", category: "residential", type: "apartment", bhk: [3] },
            href: "/properties?purpose=buy&category=residential&type=apartment&bhk=3",
            displayOrder: 10,
          },
        ]}
        cmsContent={{
          headingTemplate: "{purpose} {type} in {location}",
          introText: "Search homes across India.",
          emptyStateTitle: "No live published listings match these exact filters yet",
          emptyStateBody: "Adjust your criteria to expand results.",
          showBanner: true,
          showFieldReadinessPanel: true,
          showHelpSection: false,
          showCta: false,
        }}
        isAuthenticated={false}
      />
    );

    expect(screen.getByRole("heading", { name: "Residential Properties for Sale in Gurugram" })).toBeInTheDocument();
    expect(screen.getByText(/Resolved “Gurgaon” → Gurugram/i)).toBeInTheDocument();
    expect(screen.getByText("0 properties found")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove 3 BHK filter" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sign in to Save Search/i })).toBeInTheDocument();

    // Switch category from Residential -> Land & Plots triggers schema change & prunes BHK
    fireEvent.click(screen.getByRole("button", { name: "Land & Plots" }));

    await waitFor(() => {
      expect(screen.getByText(/Cleared non-applicable criteria \(bhk\)/i)).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalled();

    // Opt-in Sample / Demo card toggle remains strictly labeled Sample / Demo Mode
    fireEvent.click(screen.getByRole("button", { name: "Preview Card Design" }));
    expect(screen.getByText("Sample / Demo Mode")).toBeInTheDocument();
  });

  it("Test I: mobile filter drawer isolates draft state until clicking Apply Filters", () => {
    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
    }).filters;

    render(
      <AdvancedSearchWorkspace
        initialResult={{
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 12,
          totalPages: 0,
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
        isAuthenticated={true}
      />
    );

    // Open mobile bottom Sheet drawer
    fireEvent.click(screen.getByRole("button", { name: /^Filters$/i }));
    expect(screen.getByText("Filter Residential")).toBeInTheDocument();

    // Selecting "2 BHK" inside the Sheet updates drawer draft count without touching main active filter chips yet
    const bhk2Buttons = screen.getAllByRole("button", { name: "2 BHK" });
    fireEvent.click(bhk2Buttons[bhk2Buttons.length - 1]!);
    expect(screen.queryByRole("button", { name: "Remove 2 BHK filter" })).not.toBeInTheDocument();

    // Clicking Apply Filters applies draft to main search state
    fireEvent.click(screen.getByRole("button", { name: /Apply Filters \(1\)/i }));
    expect(screen.getByRole("button", { name: "Remove 2 BHK filter" })).toBeInTheDocument();
  });

  it("renders Admin SearchFiltersConsole workspace with Filter Configurator, Quick Presets & Revision tabs", async () => {
    const schema = buildOfflineSearchFilters("residential", null, "BUY");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          scopeKey: "BUY:residential:*",
          filterSchema: schema,
          hasUnpublishedDrafts: false,
          revisions: [],
          presets: [],
        }),
        { status: 200 }
      )
    );

    render(<SearchFiltersConsole purposes={purposes} categories={categories} />);

    await waitFor(() => {
      expect(screen.getAllByText(/Purchase Budget \(INR\)/i).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByRole("button", { name: "Save Draft" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish Live" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Quick Presets/i })).toBeInTheDocument();
  });
});
