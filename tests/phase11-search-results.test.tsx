import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdvancedSearchWorkspace } from "@/components/search/advanced-search-workspace";
import { PropertyCard } from "@/components/property/property-card";
import { PropertySearchSkeleton } from "@/components/ui/skeleton-patterns";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type {
  PublicCategoryDto,
  PublicListingPurposeDto,
} from "@/modules/taxonomy/service";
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

const residentialListFixture: PropertySummary = {
  id: "prop-p11-1",
  slug: "3-bhk-corner-skyline-gurugram",
  referenceCode: "P25-1101",
  title: "3 BHK Corner Skyline Apartment Overlooking Central Greens",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment / Flat",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 24_800_000,
  pricePerSqft: 13_405,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1850,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 14,
  totalFloors: 28,
  facing: "NORTH_EAST",
  coveredParkingCount: 2,
  openParkingCount: 0,
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-12-01T10:00:00Z",
  location: {
    id: "loc-ggm",
    slug: "dlf-phase-4-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "DLF Phase 4",
  },
  media: [
    { id: "m1", url: "/images/categories/residential-apartments.jpg", altText: "Exterior elevation", isPrimary: true },
    { id: "m2", url: "/images/categories/independent-villas.jpg", altText: "Living courtyard", isPrimary: false },
    { id: "m3", url: "/images/categories/builder-floors.jpg", altText: "Balcony view", isPrimary: false },
  ],
  amenities: [{ code: "CLUBHOUSE", name: "Clubhouse" }],
  listerName: "DLF Verified Partner",
  listerType: "BROKER",
};

const commercialFixture: PropertySummary = {
  ...residentialListFixture,
  id: "prop-p11-comm",
  slug: "grade-a-office-cyber-city",
  title: "Grade-A Plug & Play Commercial Office Suite",
  transactionType: "COMMERCIAL",
  category: "COMMERCIAL",
  categoryName: "Commercial",
  propertyType: "COMMERCIAL_OFFICE",
  propertyTypeName: "Office Space",
  listingPurposeCode: "LEASE",
  price: 320_000,
  pricePerSqft: null,
  bedrooms: null,
  bathrooms: 2,
  carpetAreaSqft: 3400,
  furnishingStatus: "FULLY_FURNISHED",
  publicSpecs: { workstations: 48 },
  media: [],
  listerName: "Horizon Commercial Desk",
  listerType: "BROKER",
};

const plotFixture: PropertySummary = {
  ...residentialListFixture,
  id: "prop-p11-plot",
  slug: "freehold-corner-plot-noida",
  title: "Freehold Corner Residential Plot Near Expressway",
  transactionType: "PLOT",
  category: "PLOT_LAND",
  categoryName: "Land & Plots",
  propertyType: "RESIDENTIAL_PLOT",
  propertyTypeName: "Residential Plot",
  listingPurposeCode: "BUY",
  price: 18_000_000,
  pricePerSqft: 7_500,
  bedrooms: null,
  bathrooms: null,
  carpetAreaSqft: null,
  plotAreaSqft: 2400,
  furnishingStatus: null,
  floorNumber: null,
  totalFloors: null,
  facing: "EAST",
  publicSpecs: { roadWidthFt: 40 },
  media: [],
  listerName: "Arvind Kapoor",
  listerType: "OWNER",
};

describe("Phase 11 — Search Results Architecture, Horizontal Listing Cards & States", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("renders semantic breadcrumbs, contextual heading, paginated range count, and removable active filter chips", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [residentialListFixture],
          totalCount: 25,
          page: 1,
          pageSize: 12,
          totalPages: 3,
          appliedFilters: parseAdvancedSearchUrl({
            purpose: "buy",
            category: "residential",
            city: "gurugram",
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
          canonicalUrl: "/properties?purpose=buy&category=residential&city=gurugram",
          dbStatus: "connected",
        }),
        { status: 200 }
      )
    );

    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      city: "gurugram",
      bhk: "3",
      page: "2",
    }).filters;

    render(
      <AdvancedSearchWorkspace
        initialResult={{
          items: [residentialListFixture],
          totalCount: 25,
          page: 2,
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
          canonicalUrl: "/properties?purpose=buy&category=residential&city=gurugram&bhk=3&page=2",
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

    // Semantic breadcrumb with real route destinations
    const breadcrumbNav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumbNav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Buy" })).toHaveAttribute("href", "/properties?purpose=buy");

    // Honest total count + current page range
    expect(screen.getByText("25 properties found")).toBeInTheDocument();
    expect(screen.getByText(/Showing 13–13/i)).toBeInTheDocument();

    // Removing the 3 BHK active chip updates filter state & triggers search
    fireEvent.click(screen.getByRole("button", { name: "Remove 3 BHK filter" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Remove 3 BHK filter" })).not.toBeInTheDocument();
      expect(fetchSpy).toHaveBeenCalled();
    });
  });

  it("renders dedicated horizontal listing card with multi-image carousel, category-aware specs, and missing-image fallback", () => {
    const onContact = vi.fn();
    const onSave = vi.fn();

    render(
      <div>
        <PropertyCard
          property={residentialListFixture}
          variant="list"
          isSaved={true}
          onToggleSave={onSave}
          onContactAdvertiser={onContact}
        />
        <PropertyCard property={commercialFixture} variant="list" />
        <PropertyCard property={plotFixture} variant="list" />
      </div>
    );

    // Multi-image counter starts at 1 / 3 and advances to 2 / 3 via Next button
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next property photo" }));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    // Wishlist & Contact triggers work cleanly
    const favButton = screen.getByRole("button", {
      name: /Remove 3 BHK Corner Skyline Apartment Overlooking Central Greens from saved properties/i,
    });
    expect(favButton).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(favButton);
    expect(onSave).toHaveBeenCalledWith("prop-p11-1", false);

    fireEvent.click(screen.getByRole("button", { name: /Contact Advertiser/i }));
    expect(onContact).toHaveBeenCalledWith(residentialListFixture);

    // Commercial & Plot listings render domain-specific specs & honest missing-image fallback
    expect(screen.getByText("48 Seats")).toBeInTheDocument();
    expect(screen.getByText("40 ft Road")).toBeInTheDocument();
    expect(screen.getAllByText("Architectural media pending upload")).toHaveLength(2);
  });

  it("renders layout-matched PropertySearchSkeleton with accessible status role", () => {
    render(<PropertySearchSkeleton cardCount={3} label="Loading search directory..." />);
    expect(
      screen.getByRole("status", { name: "Loading search directory..." })
    ).toBeInTheDocument();
  });
});
