import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProjectGridCard, ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { PropertyListingMetadata } from "@/components/property/detail/property-listing-metadata";
import { buildLocalityMarketIntelligence } from "@/lib/locality/intelligence-engine";
import { propertyTypeLabelOf } from "@/lib/property/card-specs";
import { restrictPropertyDetail } from "@/modules/property-access/service";
import { similarityScore, type SimilarityTarget } from "@/modules/properties/detail-service";
import type { ProjectSummary, PropertySummary } from "@/types";
import type { PropertyDetailDto } from "@/types/property-detail";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";

const listing = (over: Partial<PropertySummary> = {}): PropertySummary =>
  ({
    id: "p1",
    slug: "p1",
    referenceCode: "P1",
    title: "Home",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    propertyTypeName: "Apartment / Flat",
    listingPurposeCode: "BUY",
    status: "ACTIVE",
    price: 8_000_000,
    bedrooms: 2,
    carpetAreaSqft: 900,
    possessionStatus: "READY_TO_MOVE",
    isPriceNegotiable: false,
    isVerified: false,
    isFeatured: false,
    isExclusive: false,
    location: { id: "l", slug: "l", city: "Bengaluru", state: "Karnataka", locality: "Whitefield" },
    media: [],
    listerName: "Owner",
    listerType: "OWNER",
    ...over,
  }) as PropertySummary;

describe("similar properties", () => {
  const target: SimilarityTarget = {
    locality: "Whitefield",
    propertyType: "APARTMENT",
    propertyTypeName: "Apartment / Flat",
    bedrooms: 2,
    price: 8_000_000,
  } as SimilarityTarget;

  it("ranks the closest match first", () => {
    const same = similarityScore(target, listing());
    const elsewhere = similarityScore(
      target,
      listing({ location: { ...listing().location, locality: "Hebbal" } })
    );
    const bigger = similarityScore(target, listing({ bedrooms: 4 }));
    const dearer = similarityScore(target, listing({ price: 40_000_000 }));
    expect(same).toBeGreaterThan(elsewhere);
    expect(same).toBeGreaterThan(bigger);
    expect(same).toBeGreaterThan(dearer);
  });
});

describe("locality prices", () => {
  it("copes with listings that have no older type code", () => {
    const result = buildLocalityMarketIntelligence(
      [
        listing({
          propertyType: null as unknown as PropertySummary["propertyType"],
          propertyTypeName: null,
          categoryName: "Residential",
          bedrooms: null,
        }),
        listing({ id: "p2" }),
      ],
      { cityName: "Bengaluru", localityName: "Whitefield" }
    );
    expect(result.inventory.totalActive).toBe(2);
    expect(result.inventory.commercialCount).toBe(0);
    expect(result.saleInsights[0]?.configurations).toEqual(["2 BHK", "Residential"]);
  });

  it("names a type from whichever field the listing has", () => {
    expect(propertyTypeLabelOf({ propertyType: null, propertyTypeName: "Farm Land", categoryName: null })).toBe("Farm Land");
    expect(propertyTypeLabelOf({ propertyType: null, propertyTypeName: null, categoryName: null })).toBe("Property");
  });
});

describe("what a guest receives for a private listing", () => {
  it("gives counts and the area only", async () => {
    const photo = { id: "m1", url: "https://files.example/private.jpg" };
    const detail = {
      media: [photo],
      categorizedMedia: {
        photos: [photo, { ...photo, id: "m2" }],
        floorPlans: [photo],
        videos: [],
        virtualTours: [],
        brochures: [],
        photoCategories: [],
        totalCount: 3,
      },
      location: { city: "Bengaluru", locality: "Whitefield", latitude: 12.98765, longitude: 77.65432, hasCoordinates: true },
      dynamicAttributeSections: [],
      areaCentre: { lat: 12.97, lng: 77.75, label: "Whitefield, Bengaluru", precision: "LOCALITY" },
    } as unknown as PropertyDetailDto;
    const restricted = await restrictPropertyDetail(detail);
    expect(restricted.lockedMedia).toEqual({ photos: 2, floorPlans: 1, videos: 0 });
    const sent = JSON.stringify(restricted);
    expect(sent).not.toContain("private.jpg");
    expect(sent).not.toContain("12.98765");
    expect(sent).toContain("12.97");
  });
});

describe("RERA wording", () => {
  const property = { reraRegistrationNo: "PRM/KA/1", advertiser: { roleLabel: "Owner" }, updatedAt: "2026-12-01T00:00:00Z" };
  it("says who supplied the number and claims nothing more", () => {
    render(
      <PropertyListingMetadata
        property={property as unknown as PropertyDetailDto}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
      />
    );
    expect(screen.getByText(/advertiser supplied this RERA number/i)).toBeInTheDocument();
    expect(screen.queryByText(/RERA (verified|approved)/i)).not.toBeInTheDocument();
  });
});

describe("project cards", () => {
  const project = {
    id: "x",
    slug: "x",
    name: "Palm Court",
    builderName: "Acme",
    coverImageUrl: null,
    reraRegistrationNo: null,
    location: { id: "l", slug: "l", city: "Pune", state: "Maharashtra", locality: "Baner" },
  } as unknown as ProjectSummary;

  it.each([
    ["list", ProjectListCard],
    ["grid", ProjectGridCard],
  ])("%s card marks what is not the developer's own image", (_name, Card) => {
    const { rerender } = render(<Card project={project} />);
    expect(screen.getByAltText(/no image of Palm Court yet/i)).toBeInTheDocument();
    rerender(<Card project={{ ...project, coverImageUrl: "/images/properties/luxury-apartment.webp" }} />);
    expect(screen.queryByText("Representative image")).toBeInTheDocument();
  });
});
