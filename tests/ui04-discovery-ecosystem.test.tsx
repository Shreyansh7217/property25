import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CityQuickSearch,
  CitySearch,
  FeaturedCityGrid,
  LocalitySearch,
  type DiscoveryCityItem,
  type DiscoveryLocalityItem,
} from "@/components/discovery/city-discovery-ui";
import {
  BrowseByBudget,
  BrowseByConfiguration,
  BrowseByIntent,
  CategoryQuickFilters,
} from "@/components/discovery/category-and-browse-ui";
import {
  DeveloperDirectory,
  FeaturedProjectCarousel,
  ProjectConfigurationPreview,
  ProjectListCard,
  SocietyCard,
} from "@/components/discovery/project-and-developer-ui";
import {
  LandmarkSearchNotice,
  LocationExplorer,
} from "@/components/discovery/location-explorer";
import CityNotFoundPage from "@/app/(public)/cities/[citySlug]/not-found";
import LocalityNotFoundPage from "@/app/(public)/cities/[citySlug]/[localitySlug]/not-found";
import CategoryNotFoundPage from "@/app/(public)/categories/[categorySlug]/not-found";
import ProjectNotFoundPage from "@/app/(public)/projects/[slug]/not-found";
import ExploreCitiesLoading from "@/app/(public)/cities/loading";
import type { PublicCategoryDto } from "@/modules/taxonomy/service";
import type { ProjectSummary, PropertySummary } from "@/types";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/cities",
  useSearchParams: () => new URLSearchParams(),
}));

const sampleCities: DiscoveryCityItem[] = [
  {
    id: "c-ggn",
    kind: "CITY",
    name: "Gurugram",
    slug: "gurugram",
    stateName: "Haryana",
    stateCode: "HR",
    administrativeDistrict: "Gurugram",
    description: "Golf Course Road & Cyber City",
    isPopular: true,
    aliases: ["Gurgaon"],
    activePropertyCount: 2,
    activeProjectCount: 0,
    localityCount: 3,
    href: "/cities/gurugram",
  },
  {
    id: "c-blr",
    kind: "CITY",
    name: "Bengaluru",
    slug: "bengaluru",
    stateName: "Karnataka",
    stateCode: "KA",
    administrativeDistrict: "Bengaluru Urban",
    description: "Whitefield & Indiranagar",
    isPopular: true,
    aliases: ["Bangalore"],
    activePropertyCount: 4,
    activeProjectCount: 1,
    localityCount: 5,
    href: "/cities/bengaluru",
  },
];

const sampleLocalities: DiscoveryLocalityItem[] = [
  {
    id: "loc-gcr",
    name: "Golf Course Road",
    slug: "golf-course-road-gurugram",
    cityName: "Gurugram",
    citySlug: "gurugram",
    stateName: "Haryana",
    pincode: "122002",
    district: "Gurugram",
    isPopular: true,
    activePropertyCount: 1,
    href: "/cities/gurugram/golf-course-road-gurugram",
  },
  {
    id: "loc-cyber",
    name: "DLF Cyber City",
    slug: "dlf-cyber-city-gurugram",
    cityName: "Gurugram",
    citySlug: "gurugram",
    stateName: "Haryana",
    pincode: "122002",
    district: "Gurugram",
    isPopular: true,
    activePropertyCount: 1,
    href: "/cities/gurugram/dlf-cyber-city-gurugram",
  },
];

const sampleProject: ProjectSummary = {
  id: "proj-1",
  slug: "singhania-horizon-greens-whitefield",
  name: "Singhania Horizon Greens",
  builderName: "Singhania Skyline Developers",
  reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
  possessionStatus: "UNDER_CONSTRUCTION",
  possessionDate: "2027-06-01T00:00:00.000Z",
  priceRangeMin: 16_500_000,
  priceRangeMax: 48_000_000,
  totalTowers: 3,
  totalUnits: 120,
  coverImageUrl: "/images/categories/independent-villas.jpg",
  isVerified: true,
  isFeatured: true,
  location: {
    id: "l1",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    pincode: "560066",
  },
};

const sampleUnitProperty: PropertySummary = {
  id: "prop-u1",
  slug: "4-bhk-contemporary-garden-villa-whitefield-bengaluru",
  referenceCode: "LSF-401",
  title: "4 BHK Contemporary Garden Villa",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "VILLA",
  status: "ACTIVE",
  price: 42_000_000,
  pricePerSqft: 14_000,
  isPriceNegotiable: true,
  bedrooms: 4,
  bathrooms: 4,
  carpetAreaSqft: 3000,
  possessionStatus: "READY_TO_MOVE",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  listerName: "Singhania Skyline Developers",
  listerType: "BUILDER",
  location: {
    id: "l1",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
  },
  media: [],
};

describe("UI-04 Complete Property Discovery Ecosystem Tests", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("CitySearch supports alias matching, keyboard navigation, clear button, and honest no-results state", () => {
    render(<CitySearch cities={sampleCities} />);
    const input = screen.getByRole("combobox", { name: /Search cities/i });

    // Match via alias "Gurgaon" -> Gurugram
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Gurgaon" } });
    expect(screen.getByRole("option", { name: /Gurugram/i })).toBeInTheDocument();

    // Keyboard navigate & Enter routes to canonical /cities/gurugram
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(pushMock).toHaveBeenCalledWith("/cities/gurugram");

    // Unknown city shows clean no-results state
    fireEvent.change(input, { target: { value: "Atlantis" } });
    expect(screen.getByText(/No supported city matches/i)).toBeInTheDocument();

    // Clear resets input
    fireEvent.click(screen.getByRole("button", { name: /Clear city search/i }));
    expect(input).toHaveValue("");
  });

  it("CityQuickSearch preserves selected city across intent switches and hides BHK on Commercial/Plots", () => {
    render(
      <CityQuickSearch
        cityName="Gurugram"
        citySlug="gurugram"
        localities={sampleLocalities}
      />
    );

    // BHK visible on Buy
    expect(screen.getByRole("button", { name: "3 BHK" })).toBeInTheDocument();

    // Switch to Commercial -> BHK hidden, city preserved
    fireEvent.click(screen.getByRole("tab", { name: "Commercial" }));
    expect(screen.queryByRole("button", { name: "3 BHK" })).not.toBeInTheDocument();

    // Switch back to Buy, pick 3 BHK + Locality, submit -> preserves city=Gurugram
    fireEvent.click(screen.getByRole("tab", { name: "Buy" }));
    fireEvent.change(screen.getByLabelText(/Locality in Gurugram/i), {
      target: { value: "Golf Course Road" },
    });
    fireEvent.click(screen.getByRole("button", { name: "3 BHK" }));
    fireEvent.click(screen.getByRole("button", { name: /^Search$/i }));

    expect(pushMock).toHaveBeenCalledWith(
      expect.stringContaining("city=Gurugram")
    );
    expect(pushMock).toHaveBeenCalledWith(
      expect.stringContaining("bhk=3")
    );
  });

  it("CategoryQuickFilters omits BHK for Plots/Land and shows BHK for Residential", () => {
    const plotCategory: PublicCategoryDto = {
      id: "cat-plot",
      code: "LAND_PLOTS",
      name: "Plots / Land",
      slug: "land-plots",
      description: "Residential plots",
      icon: "LandPlot",
      imageUrl: null,
      legacyCategory: "PLOT_LAND",
      supportsNewProjects: false,
      displayOrder: 3,
      allowedPurposes: [
        { id: "p1", code: "BUY", name: "Buy", slug: "buy", description: null, displayOrder: 1 },
      ],
      propertyTypeCount: 1,
      propertyTypes: [],
    };

    const { rerender } = render(
      <CategoryQuickFilters
        category={plotCategory}
        cities={[{ name: "Gurugram", slug: "gurugram" }]}
      />
    );
    expect(screen.queryByRole("button", { name: "2 BHK" })).not.toBeInTheDocument();

    const residentialCategory: PublicCategoryDto = {
      ...plotCategory,
      id: "cat-res",
      code: "RESIDENTIAL",
      name: "Residential",
      slug: "residential",
      legacyCategory: "RESIDENTIAL",
    };

    rerender(
      <CategoryQuickFilters
        category={residentialCategory}
        cities={[{ name: "Gurugram", slug: "gurugram" }]}
      />
    );
    expect(screen.getByRole("button", { name: "2 BHK" })).toBeInTheDocument();
  });

  it("renders FeaturedCityGrid, LocalitySearch, BrowseByBudget, BrowseByConfiguration, and BrowseByIntent with city preservation", () => {
    render(
      <>
        <FeaturedCityGrid cities={sampleCities} />
        <LocalitySearch cityName="Gurugram" localities={sampleLocalities} />
        <BrowseByIntent cityName="Gurugram" />
        <BrowseByConfiguration cityName="Gurugram" />
        <BrowseByBudget cityName="Gurugram" />
      </>
    );

    expect(screen.getByText("4 Active Listings")).toBeInTheDocument();
    expect(screen.getByText("1 published project")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /3 BHK/i })).toHaveAttribute(
      "href",
      expect.stringContaining("city=Gurugram")
    );

    // Budget toggles cleanly between Buy and Rent ranges
    expect(screen.getByRole("link", { name: /Under ₹50 L/i })).toHaveAttribute(
      "href",
      expect.stringContaining("maxPrice=5000000")
    );
    fireEvent.click(screen.getByRole("button", { name: "Rent" }));
    expect(screen.getByRole("link", { name: /Under ₹25,000/i })).toHaveAttribute(
      "href",
      expect.stringContaining("intent=rent")
    );
  });

  it("renders Project cards, Carousel, Configurations, Developer directory, Society primitive, and Location Explorer", () => {
    render(
      <>
        <ProjectListCard project={sampleProject} linkedListingCount={2} />
        <FeaturedProjectCarousel projects={[sampleProject]} />
        <ProjectConfigurationPreview properties={[sampleUnitProperty]} />
        <DeveloperDirectory
          developers={[
            {
              id: "org-1",
              slug: "singhania-skyline-developers",
              name: "Singhania Skyline Developers",
              headquartersCity: "Bengaluru",
              reraRegistrationNo: "RERA-KA-001",
              logoUrl: null,
              description: "Verified residential developer.",
              publishedProjectCount: 1,
              cities: ["Bengaluru"],
              projectsHref: "/projects?q=Singhania+Skyline+Developers",
            },
          ]}
        />
        <SocietyCard
          society={{
            id: "soc-1",
            name: "Palm Springs Residency",
            locality: "Golf Course Road",
            city: "Gurugram",
            resaleCount: 2,
            href: "/properties?city=gurugram",
          }}
        />
        <LocationExplorer
          cityName="Bengaluru"
          localityName="Whitefield"
          stateName="Karnataka"
          pincode="560066"
          latitude={12.9698}
          longitude={77.75}
          searchHref="/properties?city=bengaluru"
        />
        <LandmarkSearchNotice locationLabel="Whitefield, Bengaluru" />
      </>
    );

    expect(screen.getAllByRole("link", { name: /View Project/i })[0]).toHaveAttribute(
      "href",
      "/projects/singhania-horizon-greens-whitefield"
    );
    expect(screen.getByText(/2 active listings available/i)).toBeInTheDocument();
    expect(screen.getByText(/4 BHK VILLA/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Builders & Developers/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Palm Springs Residency/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View on OpenStreetMap/i })).toBeInTheDocument();
    expect(screen.getByText(/Landmark Proximity Search/i)).toBeInTheDocument();
  });

  it("renders discovery loading skeleton and not-found boundaries cleanly", () => {
    const { unmount } = render(<ExploreCitiesLoading />);
    expect(screen.getByRole("status", { name: /Loading supported Indian cities/i })).toBeInTheDocument();
    unmount();

    const r1 = render(<CityNotFoundPage />);
    expect(screen.getByRole("heading", { level: 1, name: /City not found/i })).toBeInTheDocument();
    r1.unmount();

    const r2 = render(<LocalityNotFoundPage />);
    expect(screen.getByRole("heading", { level: 1, name: /Locality not found/i })).toBeInTheDocument();
    r2.unmount();

    const r3 = render(<CategoryNotFoundPage />);
    expect(screen.getByRole("heading", { level: 1, name: /Property category not found/i })).toBeInTheDocument();
    r3.unmount();

    render(<ProjectNotFoundPage />);
    expect(screen.getByRole("heading", { level: 1, name: /Project not found/i })).toBeInTheDocument();
  });
});
