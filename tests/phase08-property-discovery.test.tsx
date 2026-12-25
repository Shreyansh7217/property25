import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyImageGallery } from "@/components/property/property-image-gallery";
import { ProjectCard } from "@/components/property/project-card";
import { FeaturedPropertySpotlight } from "@/components/home/featured-property-spotlight";
import { CuratedPropertiesExplorer } from "@/components/home/curated-properties-explorer";
import {
  ProjectCardSkeleton,
  PropertyCardSkeleton,
} from "@/components/ui/skeleton-patterns";
import type { ProjectSummary, PropertySummary } from "@/types";

const MULTI_IMAGE_PROPERTY: PropertySummary = {
  id: "p8-res-1",
  slug: "3-bhk-indiranagar-corner",
  referenceCode: "P25-INTERNAL-001",
  title: "3 BHK Corner Residence in Indiranagar",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 24_500_000,
  pricePerSqft: 14_000,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1750,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 9,
  totalFloors: 18,
  facing: "NORTH_EAST",
  coveredParkingCount: 2,
  openParkingCount: 0,
  reraRegistrationNo: "PRM/KA/RERA/1251/446",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  location: {
    id: "loc-ind",
    slug: "indiranagar-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Indiranagar",
    subLocality: "HAL 2nd Stage",
  },
  media: [
    { id: "m1", url: "/images/categories/residential-apartments.jpg", altText: "Exterior facade", isPrimary: true },
    { id: "m2", url: "/images/categories/independent-villas.jpg", altText: "Courtyard garden", isPrimary: false },
    { id: "m3", url: "/images/categories/builder-floors.jpg", altText: "Street view", isPrimary: false },
  ],
  listerName: "Avenue Realty Partners",
  listerType: "BROKER",
};

const COMMERCIAL_PROPERTY: PropertySummary = {
  ...MULTI_IMAGE_PROPERTY,
  id: "p8-com-1",
  slug: "grade-a-office-cyber-city",
  referenceCode: "P25-COM-002",
  title: "Grade-A Corporate Office Suite in DLF Cyber City",
  transactionType: "COMMERCIAL",
  category: "COMMERCIAL",
  categoryName: "Commercial",
  propertyType: "COMMERCIAL_OFFICE",
  propertyTypeName: "Office Space",
  listingPurposeCode: "COMMERCIAL",
  price: 54_000_000,
  bedrooms: null,
  bathrooms: 2,
  carpetAreaSqft: 3200,
  publicSpecs: { workstations: 45 },
  isFeatured: false,
  location: {
    id: "loc-ggn",
    slug: "cyber-city-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "DLF Cyber City",
  },
  media: [
    { id: "mc1", url: "/images/categories/commercial-offices.jpg", altText: "Office tower", isPrimary: true },
  ],
};

const PLOT_PROPERTY: PropertySummary = {
  ...MULTI_IMAGE_PROPERTY,
  id: "p8-plt-1",
  slug: "east-facing-plot-sarjapur",
  referenceCode: "P25-PLT-003",
  title: "East-Facing Corner Residential Plot",
  transactionType: "PLOT",
  category: "PLOT_LAND",
  categoryName: "Plot / Land",
  propertyType: "RESIDENTIAL_PLOT",
  propertyTypeName: "Residential Plot",
  listingPurposeCode: "PLOT",
  price: 18_000_000,
  bedrooms: null,
  bathrooms: null,
  carpetAreaSqft: null,
  plotAreaSqft: 2400,
  furnishingStatus: null,
  facing: "EAST",
  publicSpecs: { roadWidthFt: 40 },
  reraRegistrationNo: null,
  isVerified: false,
  isFeatured: false,
  media: [],
};

const SAMPLE_PROJECT: ProjectSummary = {
  id: "p8-proj-1",
  slug: "veranda-courtyard-whitefield",
  name: "Veranda Courtyard Residences",
  builderName: "Prestige Urban Developments",
  status: "ACTIVE",
  possessionStatus: "NEW_LAUNCH",
  priceRangeMin: 18_500_000,
  priceRangeMax: 34_000_000,
  totalTowers: 4,
  totalUnits: 380,
  reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/260412",
  isVerified: true,
  isFeatured: true,
  coverImageUrl: "/images/categories/residential-apartments.jpg",
  location: {
    id: "loc-wf",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
  },
};

describe("Phase 08 — Production Property Cards, Carousel, Projects & Discovery", () => {
  it("hides carousel arrows and 1 / 1 counter on single-image galleries and enables controls + keyboard navigation on multi-image galleries", () => {
    const { rerender, container } = render(
      <PropertyImageGallery
        media={[MULTI_IMAGE_PROPERTY.media[0]!]}
        propertyTitle={MULTI_IMAGE_PROPERTY.title}
        href="/property/3-bhk-indiranagar-corner"
      />
    );

    expect(screen.queryByText("1 / 1")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next property photo" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View 3 BHK Corner Residence/i })).toHaveAttribute(
      "href",
      "/property/3-bhk-indiranagar-corner"
    );

    rerender(
      <PropertyImageGallery
        media={MULTI_IMAGE_PROPERTY.media}
        propertyTitle={MULTI_IMAGE_PROPERTY.title}
        href="/property/3-bhk-indiranagar-corner"
      />
    );

    // Controls are sibling buttons, never nested inside the anchor link
    expect(container.querySelectorAll("a button, button a").length).toBe(0);
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    const nextBtn = screen.getByRole("button", { name: "Next property photo" });
    fireEvent.click(nextBtn);
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    fireEvent.keyDown(nextBtn, { key: "ArrowRight" });
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous property photo" }));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  it("omits internal reference codes on outer card footers while keeping them inside Quick Specs dialog", () => {
    render(<PropertyCard property={MULTI_IMAGE_PROPERTY} variant="featured" />);

    expect(screen.queryByText(/P25-INTERNAL-001/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Quick Specs/i }));
    expect(screen.getByText(/Ref P25-INTERNAL-001/i)).toBeInTheDocument();
  });

  it("renders category-aware specifications for Commercial (omits BHK) and Plot/Land (omits BHK & Furnishing + shows fallback media)", () => {
    const { rerender } = render(<PropertyCard property={COMMERCIAL_PROPERTY} />);
    expect(screen.getByText("Office Space")).toBeInTheDocument();
    expect(screen.getByText("45 Seats")).toBeInTheDocument();
    expect(screen.queryByText(/BHK/i)).not.toBeInTheDocument();

    rerender(<PropertyCard property={PLOT_PROPERTY} />);
    expect(screen.getByText("2,400 sq.ft. Plot Area")).toBeInTheDocument();
    expect(screen.getByText("40 ft Road")).toBeInTheDocument();
    expect(screen.getByText("Architectural media pending upload")).toBeInTheDocument();
    expect(screen.queryByText(/BHK/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Furnished/i)).not.toBeInTheDocument();
  });

  it("renders ProjectCard without duplicating possession badges and links elevation photo + CTA to /projects/[slug]", () => {
    render(<ProjectCard project={SAMPLE_PROJECT} />);

    expect(screen.getAllByText("New Launch")).toHaveLength(1);
    expect(screen.getByText("Prestige Urban Developments")).toBeInTheDocument();
    expect(screen.getByText("4 Towers")).toBeInTheDocument();
    expect(screen.getByText("380 Residences")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore Project/i })).toHaveAttribute(
      "href",
      "/projects/veranda-courtyard-whitefield"
    );
    expect(
      screen.getByRole("link", { name: /Explore Veranda Courtyard Residences/i })
    ).toHaveAttribute("href", "/projects/veranda-courtyard-whitefield");
  });

  it("renders FeaturedPropertySpotlight cleanly without exposing internal reference code", () => {
    render(<FeaturedPropertySpotlight property={MULTI_IMAGE_PROPERTY} />);
    expect(screen.getByText("3 BHK Corner Residence in Indiranagar")).toBeInTheDocument();
    expect(screen.queryByText(/P25-INTERNAL-001/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Property/i })).toHaveAttribute(
      "href",
      "/property/3-bhk-indiranagar-corner"
    );
  });

  it("prompts unauthenticated guests to sign in on wishlist click and persists saves for authenticated users via /api/account/saved-properties", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ saved: true }), { status: 200 })
    );

    const { rerender } = render(
      <CuratedPropertiesExplorer
        properties={[MULTI_IMAGE_PROPERTY, COMMERCIAL_PROPERTY]}
        dbStatus="connected"
        isAuthenticated={false}
      />
    );

    // Guest click shows sign-in prompt and does NOT fake saved state
    const guestSaveBtn = screen.getByRole("button", {
      name: /Save 3 BHK Corner Residence in Indiranagar/i,
    });
    fireEvent.click(guestSaveBtn);
    expect(screen.getByText(/Sign in to save properties/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sign In to Save/i })).toHaveAttribute(
      "href",
      "/login?next=/"
    );
    expect(guestSaveBtn).toHaveAttribute("aria-pressed", "false");
    expect(fetchSpy).not.toHaveBeenCalled();

    // Authenticated click calls POST /api/account/saved-properties
    rerender(
      <CuratedPropertiesExplorer
        properties={[MULTI_IMAGE_PROPERTY, COMMERCIAL_PROPERTY]}
        dbStatus="connected"
        isAuthenticated={true}
        initialSavedIds={[]}
      />
    );

    const authSaveBtn = screen.getByRole("button", {
      name: /Save 3 BHK Corner Residence in Indiranagar/i,
    });
    fireEvent.click(authSaveBtn);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/account/saved-properties",
        expect.objectContaining({ method: "POST" })
      );
    });
    fetchSpy.mockRestore();
  });

  it("renders layout-matched PropertyCardSkeleton and ProjectCardSkeleton cleanly", () => {
    const { container } = render(
      <div>
        <PropertyCardSkeleton variant="grid" />
        <PropertyCardSkeleton variant="list" />
        <ProjectCardSkeleton />
        <ProjectCardSkeleton featuredSingle />
      </div>
    );

    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(4);
  });
});
