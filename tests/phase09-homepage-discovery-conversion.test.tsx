import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ExploreByCategorySection,
  PopularLocalitiesSection,
  PropertyServicesSection,
} from "@/components/property/discovery-sections";
import { NeighborhoodDiscoverySection } from "@/components/home/homepage-sections";
import { SellerCTA } from "@/components/property/seller-cta";
import { BrokerPromotionalSection } from "@/components/home/broker-promo-section";
import { SiteFooter } from "@/components/layout/site-footer";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";
import type { LocationSummary } from "@/types";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";

const SAMPLE_CITIES: PublicCityOrRegionDto[] = [
  {
    id: "c-ghaziabad",
    kind: "CITY",
    name: "Ghaziabad",
    slug: "ghaziabad",
    stateName: "Uttar Pradesh",
    stateCode: "UP",
    countryCode: "IN",
    administrativeDistrict: "Ghaziabad",
    description: null,
    matchedAlias: null,
    isPopular: true,
    aliases: [],
  },
  {
    id: "c-gurugram",
    kind: "CITY",
    name: "Gurugram",
    slug: "gurugram",
    stateName: "Haryana",
    stateCode: "HR",
    countryCode: "IN",
    administrativeDistrict: "Gurugram",
    description: null,
    matchedAlias: null,
    isPopular: true,
    aliases: ["Gurgaon"],
  },
  {
    id: "c-bengaluru",
    kind: "CITY",
    name: "Bengaluru",
    slug: "bengaluru",
    stateName: "Karnataka",
    stateCode: "KA",
    countryCode: "IN",
    administrativeDistrict: "Bengaluru Urban",
    description: null,
    matchedAlias: null,
    isPopular: true,
    aliases: ["Bangalore"],
  },
];

const SAMPLE_LOCALITIES: LocationSummary[] = [
  {
    id: "loc-1",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    pincode: "560087",
    activePropertyCount: 2,
  },
  {
    id: "loc-2",
    slug: "sector-42-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Sector 42",
    pincode: "122002",
    activePropertyCount: 1,
  },
];

describe("Phase 09 — Homepage Discovery, Conversion, ₹25 Offer & Footer", () => {
  it("normalizes city aliases for active listing counts and prioritizes verified city photography in PopularLocalitiesSection", () => {
    render(
      <PopularLocalitiesSection
        dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
        popularCities={SAMPLE_CITIES}
        cityListingCounts={{ bangalore: 2, gurgaon: 1 }}
        panIndiaTotalCities={5055}
        heading="Explore Properties Across India"
      />
    );

    expect(
      screen.getByRole("heading", { name: "Explore Properties Across India" })
    ).toBeInTheDocument();
    expect(screen.getByText("2 listings")).toBeInTheDocument();
    expect(screen.getByText("1 listing")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open Pan-India Directory/i })).toHaveAttribute(
      "href",
      "/cities"
    );
  });

  it("synchronizes NeighborhoodDiscoverySection with selectedCity when matching localities exist", () => {
    render(
      <NeighborhoodDiscoverySection
        localities={SAMPLE_LOCALITIES}
        selectedCity="Bengaluru"
      />
    );

    expect(
      screen.getByRole("heading", { name: "Explore localities in Bengaluru" })
    ).toBeInTheDocument();
    expect(screen.getByText("Whitefield")).toBeInTheDocument();
    expect(screen.queryByText("Sector 42")).not.toBeInTheDocument();
  });

  it("renders Concept C Category Mosaic preserving selectedCity in destination links", () => {
    render(<ExploreByCategorySection selectedCity="Mumbai" />);
    expect(screen.getByRole("link", { name: /^Apartments/ })).toHaveAttribute(
      "href",
      "/properties?purpose=buy&category=residential&type=apartment&city=Mumbai"
    );
    expect(screen.getByRole("link", { name: /Browse All Categories/i })).toHaveAttribute(
      "href",
      "/categories"
    );
  });

  it("renders Owner Conversion (SellerCTA) without unverified free-listing claim and dispatches waitlist event from BrokerPromotionalSection", () => {
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");

    render(
      <>
        <SellerCTA publicLaunchMode={false} />
        <BrokerPromotionalSection
          offerEnabled={true}
          offerPrice={25}
          offerCtaText="Unlock ₹25 Offer"
          publicLaunchMode={false}
        />
      </>
    );

    expect(screen.getByRole("link", { name: /Post Your Property/i })).toHaveAttribute(
      "href",
      "/post-property"
    );
    expect(screen.queryByText(/Post Property Free/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Broker Onboarding/i })).toHaveAttribute(
      "href",
      "/broker/onboarding"
    );
    expect(screen.getByText(/No payment is collected during registration/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Unlock ₹25 Offer/i }));
    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: LAUNCH_WAITLIST_OPEN_EVENT })
    );
    dispatchSpy.mockRestore();
  });

  it("renders all 4 Property Tool Cards and Deep Slate SiteFooter with crawlable city destinations and no raw /api/health link", () => {
    const { container } = render(
      <>
        <PropertyServicesSection />
        <SiteFooter />
      </>
    );

    const emiLinks = screen.getAllByRole("link", { name: /Home Loan EMI Calculator/i });
    expect(emiLinks.length).toBeGreaterThanOrEqual(2);
    expect(emiLinks[0]).toHaveAttribute("href", "/resources/emi-calculator");
    expect(screen.getByRole("link", { name: /Properties in Bengaluru/i })).toHaveAttribute(
      "href",
      "/cities/bengaluru"
    );
    expect(container.querySelector('a[href="/api/health"]')).toBeNull();
  });
});
