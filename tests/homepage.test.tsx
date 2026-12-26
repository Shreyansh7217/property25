import * as React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HeroSearch } from "@/components/search/hero-search";
import {
  ExploreByCategorySection,
  FindIdealPropertySection,
  GuidesAndInsightsSection,
  NewResidentialProjectsSection,
  PopularLocalitiesSection,
  PropertyFeedSection,
  PropertyServicesSection,
  WhyChoosePlatformSection,
} from "@/components/property/discovery-sections";
import { SellerCTA } from "@/components/property/seller-cta";
import { PropertyCard } from "@/components/property/property-card";
import type { PropertySummary } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Homepage Discovery & Marketplace Components Tests (Prompt 02)", () => {
  it("renders HeroSearch with all 6 search tabs, contextual controls, location autocomplete, and submits validated query params", () => {
    const onSearchNavigate = vi.fn();
    render(
      <HeroSearch
        initialDbStatus="unconfigured"
        defaultCity="Gurugram"
        onSearchNavigate={onSearchNavigate}
      />
    );

    expect(screen.getByRole("tab", { name: "Buy" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tab", { name: "Rent" })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "New Projects" })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Commercial" })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "PG / Co-living" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Plots / Land" })
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Minimum Budget" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Maximum Budget" })).toBeInTheDocument();

    // Buy tab displays BHK controls
    expect(
      screen.getByRole("group", { name: "BHK Configuration" })
    ).toBeInTheDocument();

    // Left/right arrow keys move between search tabs.
    fireEvent.keyDown(screen.getByRole("tab", { name: "Buy" }), {
      key: "ArrowRight",
    });
    expect(screen.getByRole("tab", { name: "Rent" })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    // Switch to Plots / Land tab -> BHK controls must NOT be shown
    fireEvent.click(screen.getByRole("tab", { name: "Plots / Land" }));
    expect(
      screen.queryByRole("group", { name: "BHK Configuration" })
    ).not.toBeInTheDocument();

    // Switch to PG / Co-living tab -> Sharing Preference controls appear
    fireEvent.click(screen.getByRole("tab", { name: "PG / Co-living" }));
    expect(
      screen.getByRole("group", { name: "Sharing Preference" })
    ).toBeInTheDocument();

    // Switch back to Buy, select 3 BHK, focus location autocomplete, and submit
    fireEvent.click(screen.getByRole("tab", { name: "Buy" }));
    fireEvent.click(screen.getByRole("button", { name: "3 BHK" }));

    const combobox = screen.getByRole("combobox", {
      name: "Search locality, project, or society",
    });
    fireEvent.focus(combobox);
    expect(
      screen.getByRole("listbox", { name: "Location suggestions" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Search/i }));
    expect(onSearchNavigate).toHaveBeenCalledWith(
      "/properties?purpose=buy&category=residential&city=Gurugram&bhk=3"
    );
  });

  it("renders all homepage discovery sections in order with honest empty states", () => {
    render(
      <>
        <ExploreByCategorySection />
        <PropertyFeedSection
          id="featured-properties"
          eyebrow="Curated Inventory"
          title="Featured Properties"
          description="Highlighted residential and commercial listings."
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
          emptyTitle="No featured properties are currently published"
          emptyDescription="Featured properties are queried directly from PostgreSQL."
        />
        <FindIdealPropertySection />
        <NewResidentialProjectsSection
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
        />
        <PopularLocalitiesSection
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
        />
        <WhyChoosePlatformSection />
        <PropertyServicesSection />
        <GuidesAndInsightsSection />
        <SellerCTA />
      </>
    );

    expect(
      screen.getByRole("heading", { name: "What are you looking for?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Featured Properties" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Find Your Ideal Property" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "New projects" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Explore cities" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Work out the numbers first" })
    ).toBeInTheDocument();
    // No published articles: the section is left out rather than shown empty.
    expect(document.getElementById("guides-and-insights")).toBeNull();
    expect(
      screen.getByRole("heading", {
        name: "List your property with Property25",
      })
    ).toBeInTheDocument();
  });

  it("renders PropertyCard with category-specific attributes and never labels non-featured listings as Featured", () => {
    const residentialProperty: PropertySummary = {
      id: "prop_res_1",
      slug: "3bhk-apartment-indiranagar-bengaluru",
      referenceCode: "BHM-1001",
      title: "3 BHK Corner Residence in Indiranagar",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "APARTMENT",
      status: "ACTIVE",
      price: 24_500_000,
      pricePerSqft: 14_000,
      isPriceNegotiable: true,
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      carpetAreaSqft: 1750,
      furnishingStatus: "SEMI_FURNISHED",
      facing: "EAST",
      possessionStatus: "READY_TO_MOVE",
      floorNumber: 5,
      totalFloors: 12,
      reraRegistrationNo: null,
      isVerified: false,
      isFeatured: false,
      isExclusive: false,
      location: {
        id: "loc_1",
        slug: "indiranagar-bengaluru",
        city: "Bengaluru",
        state: "Karnataka",
        locality: "Indiranagar",
        subLocality: "HAL 2nd Stage",
        pincode: "560038",
      },
      media: [],
      listerName: "Avenue Realty Partners",
      listerType: "BROKER",
    };

    const onToggleSave = vi.fn();
    render(
      <PropertyCard property={residentialProperty} onToggleSave={onToggleSave} />
    );

    expect(screen.getByText("₹2.45 Cr")).toBeInTheDocument();
    expect(screen.getByText("3 BHK")).toBeInTheDocument();
    expect(screen.getByText("1,750 sq.ft. Carpet")).toBeInTheDocument();
    // Since isFeatured is false and isVerified is false, neither badge should be rendered
    expect(screen.queryByText("Featured")).not.toBeInTheDocument();
    expect(screen.queryByText("Verified Listing")).not.toBeInTheDocument();

    // Favourite button toggles state
    const saveButton = screen.getByRole("button", {
      name: /Save 3 BHK Corner Residence in Indiranagar/i,
    });
    expect(saveButton).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(saveButton);
    expect(saveButton).toHaveAttribute("aria-pressed", "true");
    expect(onToggleSave).toHaveBeenCalledWith("prop_res_1", true);
  });

  it("does not show a save control when no persistence handler is available", () => {
    const property: PropertySummary = {
      id: "prop_no_save",
      slug: "apartment-whitefield",
      referenceCode: "BHM-1002",
      title: "Apartment in Whitefield",
      transactionType: "BUY",
      propertyType: "APARTMENT",
      status: "ACTIVE",
      price: 0,
      isPriceNegotiable: false,
      possessionStatus: "READY_TO_MOVE",
      isVerified: false,
      isFeatured: false,
      isExclusive: false,
      location: {
        id: "loc_2",
        slug: "whitefield-bengaluru",
        city: "Bengaluru",
        state: "Karnataka",
        locality: "Whitefield",
      },
      media: [],
      listerName: "Property Owner",
      listerType: "OWNER",
    };

    render(<PropertyCard property={property} />);
    expect(screen.queryByRole("button", { name: /Save Apartment/i })).not.toBeInTheDocument();
    expect(screen.getByText("Price on Request")).toBeInTheDocument();
  });
});
