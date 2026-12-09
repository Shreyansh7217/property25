import * as React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdvancedSearchWorkspace } from "@/components/search/advanced-search-workspace";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { SearchResultsInteractiveList } from "@/components/search/search-results-grid-client";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import type {
  PublicCategoryDto,
  PublicListingPurposeDto,
} from "@/modules/taxonomy/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type { PropertySummary } from "@/types";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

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

const activeProperty: PropertySummary = {
  id: "prop-ui02-1",
  slug: "3-bhk-corner-residence-gurugram",
  referenceCode: "LSF-2026-101",
  title: "3 BHK Corner Residence Overlooking Greens",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment / Flat",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 18_500_000,
  pricePerSqft: 11_200,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1650,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 9,
  totalFloors: 18,
  coveredParkingCount: 2,
  openParkingCount: 0,
  reraRegistrationNo: null,
  isVerified: false,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-11-12T10:00:00Z",
  location: {
    id: "loc-ggm-1",
    slug: "golf-course-road-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
  },
  media: [],
  amenities: [{ code: "LIFT", name: "High-Speed Lift" }],
  listerName: "Horizon Realty",
  listerType: "BROKER",
};

describe("UI-02 Search Workspace, Contact Modal, Map Availability & Autocomplete", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("defaults to List view, toggles Grid & honest Map view without fake pins, and opens Contact Advertiser modal with real persistence", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          enquiryId: "enq-ui02-99",
          message: "Your enquiry has been sent to the property advertiser.",
        }),
        { status: 201 }
      )
    );

    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      city: "gurugram",
    }).filters;

    render(
      <AdvancedSearchWorkspace
        initialResult={{
          items: [activeProperty],
          totalCount: 1,
          page: 1,
          pageSize: 12,
          totalPages: 1,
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
        cmsContent={null}
        isAuthenticated={false}
      />
    );

    // No PostgreSQL/debug jargon in public UI
    expect(screen.queryByText(/PostgreSQL/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Active Filter Schema/i)).not.toBeInTheDocument();

    // Default List view -> switch to Grid -> switch to honest Map view -> back to listings
    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByRole("button", { name: "Grid view" }));
    expect(screen.getByRole("button", { name: "Grid view" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    fireEvent.click(screen.getByRole("button", { name: "Map view" }));
    expect(
      screen.getByRole("heading", {
        name: /Interactive Map View Is Currently Unavailable/i,
      })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Return to Property Listings/i })
    );

    // Open Contact Advertiser modal directly from property card and submit guest enquiry
    fireEvent.click(
      screen.getByRole("button", { name: /Contact Advertiser/i })
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/LSF-2026-101/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Your Full Name/i), {
      target: { value: "Rohan Verma" },
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "rohan@example.com" },
    });
    const checkboxes = screen.getAllByRole("checkbox");
    fireEvent.click(checkboxes[0]!);

    fireEvent.click(
      screen.getByRole("button", { name: /Send Enquiry/i })
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/enquiries",
        expect.objectContaining({ method: "POST" })
      );
      expect(
        screen.getByText(/Your enquiry has been sent to the property advertiser/i)
      ).toBeInTheDocument();
    });
  });

  it("displays an explicit ErrorState with Retry Search on API failure distinct from EmptyState", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ message: "Search service temporarily unavailable." }),
        { status: 503 }
      )
    );

    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      city: "gurugram",
    }).filters;

    render(
      <AdvancedSearchWorkspace
        initialResult={{
          items: [activeProperty],
          totalCount: 1,
          page: 1,
          pageSize: 12,
          totalPages: 1,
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
        cmsContent={null}
        isAuthenticated={false}
      />
    );

    // Trigger filter change -> hits mocked 503 failure
    fireEvent.click(screen.getByRole("button", { name: "3 BHK" }));

    await waitFor(() => {
      expect(
        screen.getByText(/Unable to load matching properties/i)
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Retry Search/i })
      ).toBeInTheDocument();
    });
  });

  it("highlights matching text inside LocationAutocomplete suggestions and supports SearchResultsInteractiveList", () => {
    const onChange = vi.fn();
    const { container } = render(
      <>
        <LocationAutocomplete value="White" onChange={onChange} />
        <SearchResultsInteractiveList items={[activeProperty]} defaultView="list" />
      </>
    );

    const combobox = screen.getByRole("combobox", {
      name: /Search locality, project, or society/i,
    });
    fireEvent.focus(combobox);

    const highlighted = container.querySelector("mark");
    expect(highlighted).not.toBeNull();
    expect(highlighted?.textContent).toBe("White");

    expect(
      screen.getByRole("button", { name: /Contact Advertiser/i })
    ).toBeInTheDocument();
  });
});
