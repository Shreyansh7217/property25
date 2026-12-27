import * as React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdvancedSearchWorkspace } from "@/components/search/advanced-search-workspace";
import { SavedPropertiesProvider } from "@/components/property/saved-properties-context";
import { PropertyCard } from "@/components/property/property-card";
import { SavedPropertiesView } from "@/components/dashboard/saved-properties-view";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import { SearchPageCmsEditor } from "@/components/admin/cms-showcase-editors";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import type { PublicCategoryDto, PublicListingPurposeDto } from "@/modules/taxonomy/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type { PropertySummary } from "@/types";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

const routerPushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock, replace: vi.fn() }),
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

const sampleActiveProperty: PropertySummary = {
  id: "prop-live-1",
  slug: "3-bhk-golf-course-road",
  referenceCode: "BHM-8801",
  title: "3 BHK Corner Sky Apartment with Aravalli View",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment / Flat",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 26_500_000,
  pricePerSqft: 14_200,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1860,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 12,
  totalFloors: 26,
  coveredParkingCount: 2,
  openParkingCount: 0,
  projectName: "Aravalli Crest",
  reraRegistrationNo: null,
  isVerified: false,
  isFeatured: false,
  isExclusive: false,
  publishedAt: "2026-11-10T09:00:00Z",
  location: {
    id: "loc-1",
    slug: "golf-course-road-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
  },
  media: [],
  amenities: [
    { code: "POWER_BACKUP", name: "24x7 Power Backup" },
    { code: "CLUBHOUSE", name: "Clubhouse" },
  ],
  listerName: "Arvind Kapoor",
  listerType: "OWNER",
};

describe("Prompt 07 Tests B, C, E & G: Results Grid/List, Pagination, CMS Overrides, Favorites & Admin UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("Test B & C: switches Grid <-> List without refetching, preserves pagination, and honors CMS location headings", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [sampleActiveProperty],
          totalCount: 25,
          page: 2,
          pageSize: 12,
          totalPages: 3,
          appliedFilters: parseAdvancedSearchUrl({
            purpose: "buy",
            category: "residential",
            city: "gurugram",
            page: "2",
          }).filters,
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
            matchedViaAlias: null,
            locationValidationError: null,
          },
          validationErrors: [],
          canonicalUrl: "/properties?purpose=buy&category=residential&city=gurugram&page=2",
          dbStatus: "connected",
        }),
        { status: 200 }
      )
    );

    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      city: "gurugram",
    }).filters;

    render(
      <SavedPropertiesProvider mode="account" initialIds={["prop-live-1"]}>
      <AdvancedSearchWorkspace
        initialResult={{
          items: [sampleActiveProperty],
          totalCount: 25,
          page: 1,
          pageSize: 12,
          totalPages: 3,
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
            matchedViaAlias: null,
            locationValidationError: null,
          },
          validationErrors: [],
          canonicalUrl: "/properties?purpose=buy&category=residential&city=gurugram",
          dbStatus: "connected",
        }}
        purposes={purposes}
        categories={categories}
        citiesAndRegions={citiesAndRegions}
        presets={[]}
        cmsContent={{
          headingTemplate: "{purpose} {type} in {location}",
          introText: "Default intro.",
          showBanner: true,
          showFieldReadinessPanel: false,
          showHelpSection: false,
          showCta: false,
          locationHeadings: {
            gurugram: { heading: "Verified Luxury Residences in Gurugram Corridor" },
          },
        }}
        isAuthenticated={true}
      />
      </SavedPropertiesProvider>
    );

    // CMS Location Heading Override renders cleanly
    expect(
      screen.getByRole("heading", { name: "Verified Luxury Residences in Gurugram Corridor" })
    ).toBeInTheDocument();

    // Hydrated Favorite state renders as pressed
    const favBtn = screen.getByRole("button", {
      name: /Remove 3 BHK Corner Sky Apartment with Aravalli View from saved properties/i,
    });
    expect(favBtn).toHaveAttribute("aria-pressed", "true");

    // Toggle Grid -> List WITHOUT firing network fetch
    const listBtn = screen.getByRole("button", { name: "List view" });
    fireEvent.click(listBtn);
    expect(listBtn).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("bhumisetu_results_view")).toBe("list");
    expect(fetchSpy).not.toHaveBeenCalled();

    // Click Page 2 triggers paginated search query
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("page=2"),
        expect.anything()
      );
    });
  });

  it("Test D (UI): SavedPropertiesView lists favorites, removes via DELETE, and shows honest empty state", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ removed: true, propertyId: "prop-live-1" }), { status: 200 })
    );

    render(<SavedPropertiesView initialItems={[sampleActiveProperty]} dbStatus="connected" />);
    expect(screen.getByText("1 Saved")).toBeInTheDocument();
    expect(screen.getByText("Aravalli Crest")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Remove 3 BHK Corner Sky Apartment with Aravalli View from saved properties/i,
      })
    );

    await waitFor(() => {
      expect(screen.getByText("No saved properties yet")).toBeInTheDocument();
    });
  });

  it("never calls a failed read an empty saved list", () => {
    render(<SavedPropertiesView initialItems={[]} dbStatus="unreachable" />);
    expect(screen.getByText("Your saved properties could not be loaded")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByText("No saved properties yet")).not.toBeInTheDocument();
  });

  it("renders PropertyCard list variant with Quick Specs dialog without fake actions", () => {
    render(<PropertyCard property={sampleActiveProperty} variant="list" />);
    expect(screen.getByText("For Sale · Apartment / Flat")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Quick Specs/i }));
    expect(
      screen.getByRole("link", { name: /Open Full Property Detail Page/i })
    ).toHaveAttribute("href", "/property/3-bhk-golf-course-road");
    expect(screen.getByText(/direct enquiries or schedule a site visit/i)).toBeInTheDocument();
  });

  it("Test F (UI) & Test E (CMS UI): renders AdminPropertiesConsole empty inventory & SearchPageCmsEditor with revisions", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("/api/admin/properties")) {
        return new Response(
          JSON.stringify({
            items: [],
            totalCount: 0,
            page: 1,
            pageSize: 15,
            totalPages: 0,
            statusCounts: {},
            dbStatus: "connected",
          }),
          { status: 200 }
        );
      }
      if (url.includes("/revisions")) {
        return new Response(
          JSON.stringify([
            {
              id: "rev-1",
              revisionNumber: 1,
              event: "SEEDED_PUBLISHED",
              createdAt: "2026-11-16T10:00:00Z",
            },
          ]),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/cms/pages?")) {
        return new Response(
          JSON.stringify({ items: [{ id: "page-sp", slug: "search-page" }] }),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/cms/pages/page-sp")) {
        return new Response(
          JSON.stringify({
            id: "page-sp",
            slug: "search-page",
            draftVersion: 1,
            title: "Search Properties Across India",
            summary: "",
            seoTitle: "",
            seoDescription: "",
            sections: [
              {
                key: "search-page-config",
                type: "SEARCH_PAGE_CONFIG",
                heading: "Config",
                sortOrder: 0,
                isEnabled: true,
                assetId: null,
                payload: {
                  headingTemplate: "{purpose} {type} in {location}",
                  introText: "Search homes across India.",
                  showBanner: true,
                  showFieldReadinessPanel: true,
                  showHelpSection: true,
                  showCta: true,
                },
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response("{}", { status: 404 });
    });

    render(<AdminPropertiesConsole />);
    await waitFor(() => {
      expect(
        screen.getByText("No properties have been added yet")
      ).toBeInTheDocument();
    });

    render(<SearchPageCmsEditor />);
    await waitFor(() => {
      expect(screen.getByText("Category Intro Overrides")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Preview Live Results/i })).toBeInTheDocument();
      expect(screen.getByText(/Revision History & Restore/i)).toBeInTheDocument();
    });
  });
});
