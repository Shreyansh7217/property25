import * as React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CategoryDiscoveryBrowser } from "@/components/property/category-discovery-browser";
import {
  ExploreByCategorySection,
  PopularLocalitiesSection,
} from "@/components/property/discovery-sections";
import type { PublicCategoryDto, PublicListingPurposeDto } from "@/modules/taxonomy/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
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
    description: "Apartments, villas and homes.",
    icon: "Home",
    imageUrl: null,
    legacyCategory: "RESIDENTIAL",
    supportsNewProjects: true,
    displayOrder: 1,
    allowedPurposes: purposes.slice(0, 2),
    propertyTypeCount: 1,
    propertyTypes: [
      {
        id: "pt-apt",
        categoryId: "cat-res",
        categoryCode: "RESIDENTIAL",
        categorySlug: "residential",
        categoryName: "Residential",
        code: "APARTMENT",
        name: "Apartment / Flat",
        slug: "apartment",
        description: null,
        icon: "Building2",
        imageUrl: null,
        legacyPropertyType: "APARTMENT",
        supportsNewProjects: true,
        schemaVersion: 2,
        displayOrder: 1,
        contextCategoryCodes: [],
        allowedPurposes: purposes.slice(0, 2),
      },
    ],
  },
  {
    id: "cat-pg",
    code: "PG_COLIVING",
    name: "PG / Co-living",
    slug: "pg-coliving",
    description: "Paying guest residences.",
    icon: "Users",
    imageUrl: null,
    legacyCategory: "PG_COLIVING",
    supportsNewProjects: false,
    displayOrder: 2,
    allowedPurposes: [purposes[1]!],
    propertyTypeCount: 1,
    propertyTypes: [
      {
        id: "pt-pg",
        categoryId: "cat-pg",
        categoryCode: "PG_COLIVING",
        categorySlug: "pg-coliving",
        categoryName: "PG / Co-living",
        code: "BOYS_PG",
        name: "Boys PG",
        slug: "boys-pg",
        description: null,
        icon: "Users",
        imageUrl: null,
        legacyPropertyType: "PG_ACCOMMODATION",
        supportsNewProjects: false,
        schemaVersion: 1,
        displayOrder: 1,
        contextCategoryCodes: [],
        allowedPurposes: [purposes[1]!],
      },
    ],
  },
];

const citiesAndRegions: PublicCityOrRegionDto[] = [
  {
    id: "reg-ncr",
    kind: "SEARCH_REGION",
    name: "Delhi NCR",
    slug: "delhi-ncr",
    stateName: null,
    stateCode: null,
    countryCode: "IN",
    administrativeDistrict: null,
    description: "NCR region",
    isPopular: true,
    aliases: ["NCR"],
    matchedAlias: null,
  },
  {
    id: "city-ggn",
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

describe("Category Discovery & CMS Showcase UI Tests (Prompt 05)", () => {
  it("renders CategoryDiscoveryBrowser with purpose eligibility, alias notice, dynamic fields, and honest empty inventory state", () => {
    render(
      <CategoryDiscoveryBrowser
        dbStatus="connected"
        purposes={purposes}
        categories={categories}
        citiesAndRegions={citiesAndRegions}
        localities={[]}
        selectedPurpose="RENT"
        selectedCategorySlug="pg-coliving"
        selectedTypeSlug="boys-pg"
        selectedRegionSlug={null}
        selectedCitySlug="gurugram"
        selectedLocalityName={null}
        resolvedAliasNotice='Resolved alias "Gurgaon" to canonical location Gurugram.'
        urlWarnings={[]}
        fieldSchema={{
          schemaVersion: 1,
          fields: [
            {
              id: "f1",
              fieldDefinitionId: "fd1",
              key: "gender_eligibility",
              label: "Gender Eligibility",
              description: null,
              groupKey: "RULES_AVAILABILITY",
              sectionName: "RULES_AVAILABILITY",
              dataType: "ENUM",
              controlType: "SELECT",
              validationSchema: null,
              unitType: null,
              placeholder: null,
              helpText: null,
              isRequired: true,
              isVisible: true,
              currentlyVisible: true,
              isSearchable: true,
              isFilterable: true,
              displayOrder: 0,
              defaultValue: null,
              applicablePurposeCodes: ["RENT"],
              visibilityCondition: null,
              options: [],
              schemaVersion: 1,
            },
          ],
        }}
        cmsConfig={{
          headingTemplate: "{purpose} {type} in {location}",
          introText: "Browse verified property classifications.",
          showFieldReadinessPanel: true,
          showEditorialBanner: true,
          showHelpSection: true,
          helpTitle: "Classification Guide",
          helpBody: "Explains taxonomy.",
        }}
      />
    );

    expect(
      screen.getByRole("heading", { name: "Rent Boys PG in Gurugram" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Resolved alias "Gurgaon" to canonical location Gurugram/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Gender Eligibility")).toBeInTheDocument();
    // Buy and Lease must be disabled for PG
    expect(screen.getByRole("button", { name: "Buy" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Lease" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Rent" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Switching category navigates to canonical /properties URL
    fireEvent.click(screen.getByRole("button", { name: /Residential/i }));
    expect(pushMock).toHaveBeenCalledWith(
      expect.stringContaining("category=residential")
    );
  });

  it("renders Homepage Category & Location CMS showcases and hides them when disabled", () => {
    const { rerender } = render(
      <>
        <ExploreByCategorySection
          showcase={{
            eyebrow: "CMS Asset Class",
            heading: "Curated Categories",
            description: "Published via CMS",
            isEnabled: true,
            cards: [
              {
                id: "card-1",
                targetType: "CATEGORY",
                targetCode: "RESIDENTIAL",
                title: "Premium Homes",
                subtitle: "Apartments & Villas",
                icon: "Home",
                imageUrl: null,
                ctaLabel: "Browse",
                ctaHref: "/properties?category=residential",
                displayOrder: 0,
              },
            ],
          }}
        />
        <PopularLocalitiesSection
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
          showcase={{
            eyebrow: "CMS Cities",
            heading: "Featured Indian Markets",
            description: "Published cities",
            isEnabled: true,
            cards: [
              {
                id: "loc-1",
                targetType: "CITY",
                targetSlug: "gurugram",
                title: "Gurugram",
                subtitleTag: "Haryana",
                supportingText: "Golf Course Road & Cyber City",
                imageUrl: null,
                href: "/properties?city=gurugram",
                displayOrder: 0,
              },
            ],
          }}
        />
      </>
    );

    expect(screen.getByRole("heading", { name: "Curated Categories" })).toBeInTheDocument();
    expect(screen.getByText("Premium Homes")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Featured Indian Markets" })).toBeInTheDocument();
    expect(screen.getByText("Gurugram")).toBeInTheDocument();

    rerender(
      <>
        <ExploreByCategorySection
          showcase={{
            eyebrow: "Hidden",
            heading: "Curated Categories",
            description: "",
            isEnabled: false,
            cards: [],
          }}
        />
        <PopularLocalitiesSection
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
          showcase={{
            eyebrow: "Hidden",
            heading: "Featured Indian Markets",
            description: "",
            isEnabled: false,
            cards: [],
          }}
        />
      </>
    );

    expect(screen.queryByRole("heading", { name: "Curated Categories" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Featured Indian Markets" })).not.toBeInTheDocument();
  });
});
