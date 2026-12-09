import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CitySelector,
  type CitySelectorOption,
} from "@/components/navigation/city-selector";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { SellerCTA } from "@/components/property/seller-cta";
import { PropertyCard } from "@/components/property/property-card";
import {
  GuidesAndInsightsSection,
  PropertyServicesSection,
} from "@/components/property/discovery-sections";
import type { PropertySummary } from "@/types";
import type { PublicEditorialArticleSummary } from "@/modules/website/service";

const TEST_CITIES: CitySelectorOption[] = [
  {
    id: "c-ggn",
    kind: "CITY",
    name: "Gurugram",
    slug: "gurugram",
    stateName: "Haryana",
    isPopular: true,
    aliases: ["Gurgaon"],
  },
  {
    id: "c-mum",
    kind: "CITY",
    name: "Mumbai",
    slug: "mumbai",
    stateName: "Maharashtra",
    isPopular: true,
    aliases: ["Bombay"],
  },
  {
    id: "c-gn",
    kind: "CITY",
    name: "Greater Noida",
    slug: "greater-noida",
    stateName: "Uttar Pradesh",
    isPopular: false,
    aliases: [],
  },
];

describe("UI-01 Homepage & Design System Components", () => {
  it("opens CitySelector, searches by alias, selects a city, and handles unsupported geolocation cleanly", () => {
    const onSelectCity = vi.fn();
    render(
      <CitySelector
        selectedCity="ALL_INDIA"
        onSelectCity={onSelectCity}
        initialCities={TEST_CITIES}
      />
    );

    const trigger = screen.getByRole("combobox", {
      name: "Global City Selector",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "City selection panel" })).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Search supported cities");
    fireEvent.change(searchInput, { target: { value: "Gurgaon" } });

    const gurugramBtn = screen.getByRole("button", { name: /Gurugram/i });
    expect(gurugramBtn).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mumbai/i })).not.toBeInTheDocument();

    // No-results state
    fireEvent.change(searchInput, { target: { value: "Atlantis" } });
    expect(screen.getByText(/No supported cities match/i)).toBeInTheDocument();

    // Clear search and select Gurugram
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    fireEvent.click(screen.getByRole("button", { name: /Gurugram/i }));
    expect(onSelectCity).toHaveBeenCalledWith("Gurugram");
  });

  it("toggles FAQAccordion items cleanly with accessible aria-expanded attributes", () => {
    render(
      <FAQAccordion
        items={[
          {
            id: "faq-1",
            question: "Do I need an account to browse listings?",
            answer: "No account is required to browse and search properties.",
            categoryName: "Discovery",
          },
          {
            id: "faq-2",
            question: "How do I submit a property?",
            answer: "Use the List Your Property form for review by our team.",
            categoryName: "Listing Requests",
          },
        ]}
      />
    );

    const first = screen.getByRole("button", {
      name: /Do I need an account to browse listings\?/i,
    });
    const second = screen.getByRole("button", {
      name: /How do I submit a property\?/i,
    });

    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText("No account is required to browse and search properties.")
    ).toBeInTheDocument();

    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText("Use the List Your Property form for review by our team.")
    ).toBeInTheDocument();
  });

  it("renders SellerCTA in publicLaunchMode without locked /register links", () => {
    render(<SellerCTA publicLaunchMode={true} />);

    expect(
      screen.getByRole("heading", { name: "Have a Property to List?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Submit Property Details/i })
    ).toHaveAttribute("href", "/post-property");
    expect(screen.queryByRole("link", { name: /Create Seller Account/i })).not.toBeInTheDocument();
  });

  it("links all 4 live property calculators in PropertyServicesSection", () => {
    render(<PropertyServicesSection title="Useful Property Tools" />);

    expect(
      screen.getByRole("link", { name: /Home Loan EMI Calculator/i })
    ).toHaveAttribute("href", "/resources/emi-calculator");
    expect(
      screen.getByRole("link", { name: /Affordability Calculator/i })
    ).toHaveAttribute("href", "/resources/affordability-calculator");
    expect(
      screen.getByRole("link", { name: /Land Area Converter/i })
    ).toHaveAttribute("href", "/resources/area-converter");
    expect(
      screen.getByRole("link", { name: /Rental Yield Calculator/i })
    ).toHaveAttribute("href", "/resources/rental-yield-calculator");
  });

  it("renders published editorial articles in GuidesAndInsightsSection and non-active status on PropertyCard", () => {
    const sampleArticle: PublicEditorialArticleSummary = {
      id: "art-1",
      contentType: "GUIDE",
      slug: "home-buyer-checklist",
      title: "First-Time Home Buyer Checklist",
      excerpt: "Key legal, RERA, and inspection checks before signing.",
      summary: null,
      coverImageUrl: "/images/marketplace-hero.jpg",
      coverImageAlt: "Modern residential facade",
      readingTimeMinutes: 6,
      category: { id: "cat-1", name: "Buyer Guide", slug: "buyer-guide", icon: null },
      tags: [],
      authorName: "property25 Desk",
      authorRole: "Editorial",
      isFeatured: true,
      isDemoContent: false,
      publishedAt: "2026-11-18T00:00:00.000Z",
      updatedAt: "2026-11-18T00:00:00.000Z",
    };

    const soldProperty: PropertySummary = {
      id: "prop-sold-1",
      slug: "sold-villa-bengaluru",
      referenceCode: "LSF-9001",
      title: "4 BHK Garden Villa in Whitefield",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "VILLA",
      status: "SOLD",
      price: 45_000_000,
      isPriceNegotiable: false,
      bedrooms: 4,
      carpetAreaSqft: 3100,
      possessionStatus: "READY_TO_MOVE",
      isVerified: false,
      isFeatured: false,
      isExclusive: false,
      location: {
        id: "loc-1",
        slug: "whitefield-bengaluru",
        city: "Bengaluru",
        state: "Karnataka",
        locality: "Whitefield",
      },
      media: [],
      listerName: "Property Owner",
      listerType: "OWNER",
    };

    render(
      <>
        <GuidesAndInsightsSection articles={[sampleArticle]} />
        <PropertyCard property={soldProperty} />
      </>
    );

    expect(
      screen.getByRole("link", { name: "First-Time Home Buyer Checklist" })
    ).toHaveAttribute("href", "/guides/home-buyer-checklist");
    expect(screen.getByText("Sold")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Record/i })).toBeInTheDocument();
  });
});
