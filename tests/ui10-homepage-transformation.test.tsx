import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HeroSection } from "@/components/home/hero-section";
import { HomeSearchExperience } from "@/components/home/home-search-experience";
import { FeaturedPropertySpotlight } from "@/components/home/featured-property-spotlight";
import { ResidentialCommercialSection } from "@/components/home/residential-commercial-section";
import {
  ExploreByCategorySection,
  GuidesAndInsightsSection,
  PopularLocalitiesSection,
  WhyChoosePlatformSection,
} from "@/components/property/discovery-sections";
import { HowItWorksSection } from "@/components/home/homepage-sections";
import type { PropertySummary } from "@/types";
import type { PublicEditorialArticleSummary } from "@/modules/website/service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const sampleFeaturedProperty: PropertySummary = {
  id: "prop-ui10-spotlight",
  slug: "3-bhk-corner-residence-golf-course-road-gurugram",
  referenceCode: "BHM-OWN-101",
  title: "3 BHK Corner Residence Overlooking Golf Course Greens",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment / Flat",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 24_500_000,
  pricePerSqft: 11_807,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1580,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 9,
  totalFloors: 22,
  coveredParkingCount: 2,
  openParkingCount: 0,
  reraRegistrationNo: "RC/REP/HARERA/GGM/2024/101",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-11-18T10:00:00Z",
  location: {
    id: "loc-ggm",
    slug: "golf-course-road-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
    subLocality: "DLF Phase 5",
    pincode: "122009",
  },
  media: [
    {
      id: "media-1",
      url: "/images/categories/residential-apartments.jpg",
      altText: "Tower Facade",
      caption: "Tower Facade & Central Podium Greens",
      isPrimary: true,
    },
  ],
  listerName: "Rajesh Mehta",
  listerType: "OWNER",
};

const sampleArticles: PublicEditorialArticleSummary[] = [
  {
    id: "art-1",
    slug: "carpet-area-vs-built-up-area",
    title: "Carpet Area vs Built-Up vs Super Built-Up Area",
    excerpt: "Compare usable floor area accurately before finalizing a purchase.",
    summary: "Compare usable floor area accurately before finalizing a purchase.",
    isDemoContent: false,
    contentType: "GUIDE",
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    coverImageAlt: "Living space interior",
    readingTimeMinutes: 6,
    publishedAt: "2026-11-10T09:00:00Z",
    updatedAt: "2026-11-10T09:00:00Z",
    isFeatured: true,
    authorName: "property25 Editorial Desk",
    authorRole: "Research Desk",
    category: {
      id: "cat-1",
      name: "Property Documentation",
      slug: "property-documentation",
      icon: null,
    },
    tags: [],
  },
  {
    id: "art-2",
    slug: "rera-verification-checklist",
    title: "RERA Verification Checklist for Indian Homebuyers",
    excerpt: "Verify builder registrations, sanctioned plans, and completion dates.",
    summary: "Verify builder registrations, sanctioned plans, and completion dates.",
    isDemoContent: false,
    contentType: "BLOG",
    coverImageUrl: "/images/marketplace-hero.jpg",
    coverImageAlt: "Modern apartment building",
    readingTimeMinutes: 5,
    publishedAt: "2026-11-08T09:00:00Z",
    updatedAt: "2026-11-08T09:00:00Z",
    isFeatured: false,
    authorName: "property25 Editorial Desk",
    authorRole: "Research Desk",
    category: {
      id: "cat-2",
      name: "Home Buying",
      slug: "home-buying",
      icon: null,
    },
    tags: [],
  },
];

describe("UI-10 — Next-Generation Homepage Experience & Architectural Storytelling", () => {
  it("renders HeroSection with CMS-editable copy, architectural image, Pan-India coverage note, and mobile search trigger", () => {
    render(
      <HeroSection
        heroCopy={{
          eyebrow: "Editorial Indian Marketplace",
          heading: "Find a Space That Feels Right.",
          description: "Explore homes and commercial spaces across India.",
        }}
        initialDbStatus="connected"
        defaultCity="ALL_INDIA"
        availableCities={["Gurugram", "Mumbai", "Bengaluru"]}
        locationCoverageNote="Search 5,055 Cities & Towns Across 36 States & UTs"
      />
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Find a Space That Feels Right." })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Search 5,055 Cities & Towns Across 36 States & UTs")
    ).toBeInTheDocument();
    expect(screen.getByTestId("mobile-search-sheet-trigger")).toBeInTheDocument();
  });

  it("opens the dedicated accessible Mobile Search Sheet from HomeSearchExperience", () => {
    render(
      <HomeSearchExperience
        initialDbStatus="connected"
        defaultCity="Mumbai"
        availableCities={["Mumbai", "Pune", "Gurugram"]}
      />
    );

    const trigger = screen.getByTestId("mobile-search-sheet-trigger");
    expect(trigger).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByText("Search Properties Across India")).toBeInTheDocument();
  });

  it("renders FeaturedPropertySpotlight only for genuine published inventory and hides cleanly when null", () => {
    const { container, rerender } = render(
      <FeaturedPropertySpotlight property={null} />
    );
    expect(container.firstChild).toBeNull();

    rerender(<FeaturedPropertySpotlight property={sampleFeaturedProperty} />);
    expect(screen.getByText(sampleFeaturedProperty.title)).toBeInTheDocument();
    expect(screen.getByText("₹2.45 Cr")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Property/i })).toHaveAttribute(
      "href",
      `/property/${sampleFeaturedProperty.slug}`
    );
  });

  it("segregates Residential and Commercial discovery links and preserves selectedCity", () => {
    render(<ResidentialCommercialSection selectedCity="Bengaluru" />);

    const resLink = screen.getByRole("link", { name: /Browse Residential in Bengaluru/i });
    const comLink = screen.getByRole("link", { name: /Browse Commercial in Bengaluru/i });

    expect(resLink).toHaveAttribute(
      "href",
      "/properties?purpose=buy&category=residential&city=Bengaluru"
    );
    expect(comLink).toHaveAttribute(
      "href",
      "/properties?purpose=lease&category=commercial&city=Bengaluru"
    );
  });

  it("renders Category Mosaic, Explore India Cities Bento with authentic Pan-India count, trust points, 4-step How It Works, and guides", () => {
    render(
      <>
        <ExploreByCategorySection selectedCity="Pune" />
        <PopularLocalitiesSection
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
          panIndiaTotalCities={5055}
        />
        <WhyChoosePlatformSection />
        <HowItWorksSection />
        <GuidesAndInsightsSection articles={sampleArticles} />
      </>
    );

    expect(screen.getByRole("heading", { name: "What are you looking for?" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Search 5,055 cities and towns" })).toHaveAttribute("href", "/cities");
    expect(screen.getByRole("heading", { name: "Why choose Property25" })).toBeInTheDocument();
    expect(screen.getByText("Step 04")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: sampleArticles[0]!.title })).toHaveAttribute(
      "href",
      "/guides/carpet-area-vs-built-up-area"
    );
  });

  it("renders default hero copy, city-scoped suggested searches, and the Advanced Filters link", () => {
    render(
      <HeroSection
        initialDbStatus="connected"
        defaultCity="Pune"
        availableCities={["Pune", "Mumbai", "Bengaluru"]}
        locationCoverageNote="Search 5,055 Cities & Towns Across 36 States & UTs"
      />
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Your next address, with the details up front\./i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "2 BHK Apartments" })
    ).toHaveAttribute("href", "/search?intent=buy&propertyType=APARTMENT&bhk=2&city=Pune");
    expect(
      screen.getByRole("link", { name: "Commercial Offices" })
    ).toHaveAttribute("href", "/search?intent=commercial&propertyType=COMMERCIAL_OFFICE&city=Pune");
    fireEvent.click(screen.getByRole("button", { name: "More filters" }));
    expect(
      screen.getByRole("link", { name: /Advanced Filters/i })
    ).toHaveAttribute("href", "/properties?purpose=buy&category=residential&city=Pune");
    expect(
      screen.getByRole("link", { name: /Jump to Featured Residences/i })
    ).toHaveAttribute("href", "#featured-properties");
  });
});
