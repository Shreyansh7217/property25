import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  analyzeComparisonCompatibility,
  buildComparisonSections,
  filterComparisonSections,
  formatAreaInUnit,
  formatAskingPriceDisplay,
  MAX_COMPARE_PROPERTIES,
  type ComparablePropertyDto,
} from "@/lib/compare/comparison-engine";
import { normalizeCompareIdentifiers } from "@/modules/compare/service";
import {
  CompareProvider,
  toCompareTrayEntry,
  useCompareOptional,
} from "@/components/compare/compare-context";
import { FloatingCompareTray } from "@/components/compare/floating-compare-tray";
import { CompareWorkspace } from "@/components/compare/compare-workspace";
import { CompareLocationMap } from "@/components/compare/compare-location-map";
import type { PropertySummary } from "@/types";

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    prefetch: vi.fn(),
  }),
  usePathname: () => "/property/4-bhk-garden-villa",
  useSearchParams: () => new URLSearchParams(),
}));

const PROP_APARTMENT_BUY: ComparablePropertyDto = {
  id: "prop-apt-buy",
  slug: "3-bhk-corner-residence-golf-course-road-gurugram",
  referenceCode: "LSF-GGN-0001",
  title: "3 BHK Corner Residence on Golf Course Road",
  status: "ACTIVE",
  transactionType: "BUY",
  listingPurposeCode: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment",
  price: 24500000,
  pricePerSqft: 13243,
  securityDeposit: null,
  maintenanceMonthly: 8500,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  balconies: 2,
  carpetAreaSqft: 1850,
  builtUpAreaSqft: 2150,
  superBuiltUpAreaSqft: 2450,
  plotAreaSqft: null,
  floorNumber: 12,
  totalFloors: 24,
  coveredParkingCount: 2,
  openParkingCount: 0,
  furnishingStatus: "SEMI_FURNISHED",
  facing: "EAST",
  possessionStatus: "READY_TO_MOVE",
  availableFrom: null,
  propertyAgeYears: 2,
  reraRegistrationNo: "RC/REP/HARERA/GGM/512/244/2021/80",
  isVerified: true,
  isFeatured: true,
  publishedAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-11-10T00:00:00.000Z",
  projectName: "Horizon Crest",
  projectSlug: "horizon-crest",
  listerName: "Avenue Advisors",
  listerType: "BROKER",
  coverImageUrl: "/images/hero/luxury-living-interior.jpg",
  coverImageAlt: "3 BHK living room",
  location: {
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
    subLocality: "Sector 54",
    pincode: "122002",
    latitude: 28.4369,
    longitude: 77.1025,
  },
  amenities: [
    { code: "LIFT", name: "Lift", category: "UTILITY" },
    { code: "GYM", name: "Gymnasium", category: "LIFESTYLE" },
  ],
};

const PROP_VILLA_BUY: ComparablePropertyDto = {
  ...PROP_APARTMENT_BUY,
  id: "prop-villa-buy",
  slug: "4-bhk-contemporary-garden-villa-whitefield-bengaluru",
  referenceCode: "LSF-BLR-0002",
  title: "4 BHK Contemporary Garden Villa",
  propertyType: "VILLA",
  propertyTypeName: "Villa",
  price: 42000000,
  pricePerSqft: 15273,
  bedrooms: 4,
  bathrooms: 4,
  balconies: 2,
  carpetAreaSqft: 2750,
  builtUpAreaSqft: 3200,
  superBuiltUpAreaSqft: null,
  plotAreaSqft: 2400,
  floorNumber: null,
  totalFloors: 2,
  coveredParkingCount: 2,
  furnishingStatus: "SEMI_FURNISHED",
  location: {
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    subLocality: "ITPL Main Road",
    pincode: "560066",
    latitude: 12.9698,
    longitude: 77.75,
  },
  amenities: [
    { code: "LIFT", name: "Lift", category: "UTILITY" },
    { code: "SWIMMING_POOL", name: "Swimming Pool", category: "LIFESTYLE" },
  ],
};

const PROP_RENT_APT: ComparablePropertyDto = {
  ...PROP_APARTMENT_BUY,
  id: "prop-apt-rent",
  slug: "2-bhk-furnished-boutique-apartment-indiranagar-bengaluru",
  referenceCode: "LSF-BLR-0003",
  title: "2 BHK Furnished Boutique Apartment",
  transactionType: "RENT",
  listingPurposeCode: "RENT",
  price: 68000,
  pricePerSqft: null,
  securityDeposit: 300000,
  bedrooms: 2,
  bathrooms: 2,
  carpetAreaSqft: 1120,
  builtUpAreaSqft: null,
  superBuiltUpAreaSqft: 1380,
  furnishingStatus: "FULLY_FURNISHED",
  location: {
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Indiranagar",
    subLocality: null,
    pincode: "560038",
    latitude: 12.9784,
    longitude: 77.6408,
  },
  amenities: [{ code: "POWER_BACKUP", name: "Power Backup", category: "UTILITY" }],
};

const PROP_COMMERCIAL_OFFICE: ComparablePropertyDto = {
  ...PROP_APARTMENT_BUY,
  id: "prop-office",
  slug: "grade-a-corporate-office-cyber-city",
  referenceCode: "LSF-GGN-0004",
  title: "Grade-A Corporate Office Suite",
  transactionType: "COMMERCIAL",
  listingPurposeCode: "LEASE",
  category: "COMMERCIAL",
  categoryName: "Commercial",
  propertyType: "COMMERCIAL_OFFICE",
  propertyTypeName: "Commercial Office",
  price: 285000,
  bedrooms: null,
  bathrooms: null,
  balconies: null,
  carpetAreaSqft: 2200,
  builtUpAreaSqft: null,
  superBuiltUpAreaSqft: null,
  publicSpecs: {
    workstations: 32,
    cabins: 4,
  },
  amenities: [],
};

const PROP_PLOT: ComparablePropertyDto = {
  ...PROP_APARTMENT_BUY,
  id: "prop-plot",
  slug: "east-facing-corner-villa-plot-whitefield",
  referenceCode: "LSF-BLR-0005",
  title: "East-Facing Corner Villa Plot",
  transactionType: "PLOT",
  listingPurposeCode: "BUY",
  category: "PLOT_LAND",
  categoryName: "Plot / Land",
  propertyType: "RESIDENTIAL_PLOT",
  propertyTypeName: "Residential Plot",
  price: 0, // Price on Request test!
  pricePerSqft: null,
  bedrooms: null,
  bathrooms: null,
  balconies: null,
  carpetAreaSqft: null,
  builtUpAreaSqft: null,
  superBuiltUpAreaSqft: null,
  plotAreaSqft: 2400,
  furnishingStatus: null,
  publicSpecs: {
    roadWidthFt: 40,
    ownershipType: "Freehold",
  },
  amenities: [],
};

const SAMPLE_SUGGESTION: PropertySummary = {
  id: "sug-1",
  slug: "suggested-property-slug",
  referenceCode: "LSF-SUG-1",
  title: "3 BHK Lakeview Apartment",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  status: "ACTIVE",
  price: 18500000,
  isPriceNegotiable: false,
  bedrooms: 3,
  carpetAreaSqft: 1600,
  possessionStatus: "READY_TO_MOVE",
  isVerified: true,
  isFeatured: false,
  isExclusive: false,
  listerName: "Verified Owner",
  listerType: "OWNER",
  location: {
    id: "loc-1",
    slug: "bengaluru-bellandur",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Bellandur",
  },
  media: [],
};

describe("UI-13 Ultimate Property Comparison, Shortlist & Mobile UX", () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    if (typeof window !== "undefined") {
      window.localStorage.clear();
    }
  });

  describe("1. Identifier Normalization & 4-Property Cap", () => {
    it("deduplicates IDs, strips invalid tokens, and caps cleanly at MAX_COMPARE_PROPERTIES (4)", () => {
      const normalized = normalizeCompareIdentifiers([
        "prop-1",
        "PROP-1",
        "bad token!!",
        "prop-2",
        "prop-3",
        "prop-4",
        "prop-5",
      ]);

      expect(normalized.identifiers).toEqual(["prop-1", "prop-2", "prop-3", "prop-4"]);
      expect(normalized.truncatedCount).toBe(1);
      expect(normalized.invalidCount).toBe(1);
      expect(MAX_COMPARE_PROPERTIES).toBe(4);
    });
  });

  describe("2. Pricing Semantics, Buy vs Rent & Area Unit Conversion", () => {
    it("formats Indian Buy prices, Rent/month prices, and Price on Request cleanly", () => {
      expect(formatAskingPriceDisplay(PROP_APARTMENT_BUY)).toBe("₹2.45 Cr");
      expect(formatAskingPriceDisplay(PROP_RENT_APT)).toBe("₹68,000/month");
      expect(formatAskingPriceDisplay(PROP_PLOT)).toBe("Price on Request");
    });

    it("detects mixed Buy vs Rent selection and marks price-per-sqft as Not comparable", () => {
      const compat = analyzeComparisonCompatibility([PROP_APARTMENT_BUY, PROP_RENT_APT]);
      expect(compat.hasMixedTransactionPurpose).toBe(true);
      expect(compat.warnings.some((w) => w.id === "mixed-purpose")).toBe(true);

      const sections = buildComparisonSections([PROP_APARTMENT_BUY, PROP_RENT_APT]);
      const pricing = sections.find((s) => s.id === "pricing")!;
      const ppsfRow = pricing.rows.find((r) => r.id === "price-per-sqft")!;
      expect(ppsfRow.diffState).toBe("NOT_COMPARABLE");
      expect(ppsfRow.cells[0]?.display).toBe("Not comparable");
    });

    it("detects mixed Carpet vs Plot area basis without silently substituting area types", () => {
      const compat = analyzeComparisonCompatibility([PROP_APARTMENT_BUY, PROP_PLOT]);
      expect(compat.hasMixedCategories).toBe(true);
      expect(compat.hasMixedAreaBases).toBe(true);
      expect(formatAreaInUnit(1000, "SQFT")).toBe("1,000 sq.ft.");
      expect(formatAreaInUnit(900, "SQYD")).toBe("100 sq.yd.");
      expect(formatAreaInUnit(1076.391, "SQM")).toBe("100 sq.m.");
      expect(formatAreaInUnit(0, "SQFT")).toBeNull();
    });
  });

  describe("3. Category-Aware Rows, Amenities Truthfulness & Differences / Similarities Modes", () => {
    it("omits BHK rows when comparing non-residential commercial offices", () => {
      const office2: ComparablePropertyDto = {
        ...PROP_COMMERCIAL_OFFICE,
        id: "prop-office-2",
        slug: "office-2",
        publicSpecs: { workstations: 50, cabins: 6 },
      };
      const sections = buildComparisonSections([PROP_COMMERCIAL_OFFICE, office2]);
      const specs = sections.find((s) => s.id === "specifications")!;
      expect(specs.rows.some((r) => r.id === "bedrooms")).toBe(false);
      expect(specs.rows.some((r) => r.id === "workstations")).toBe(true);
    });

    it("marks unrecorded amenities as 'Not provided' (never Confirmed Absent) and filters Differences/Similarities accurately", () => {
      const sections = buildComparisonSections([PROP_APARTMENT_BUY, PROP_VILLA_BUY]);
      const amenities = sections.find((s) => s.id === "amenities")!;

      const liftRow = amenities.rows.find((r) => r.label === "Lift")!;
      expect(liftRow.diffState).toBe("SAME");
      expect(liftRow.cells.every((c) => c.display === "Confirmed Present")).toBe(true);

      const poolRow = amenities.rows.find((r) => r.label === "Swimming Pool")!;
      expect(poolRow.diffState).toBe("PARTIAL_UNKNOWN");
      expect(poolRow.cells[0]?.display).toBe("Not provided");
      expect(poolRow.cells[0]?.kind).toBe("amenity_unknown");
      expect(poolRow.cells[1]?.display).toBe("Confirmed Present");

      const diffOnly = filterComparisonSections(sections, "DIFFERENCES");
      const diffAmenities = diffOnly.find((s) => s.id === "amenities")!;
      expect(diffAmenities.rows.some((r) => r.label === "Lift")).toBe(false);
      expect(diffAmenities.rows.some((r) => r.label === "Swimming Pool")).toBe(true);

      const similarities = filterComparisonSections(sections, "SIMILARITIES");
      const simAmenities = similarities.find((s) => s.id === "amenities")!;
      expect(simAmenities.rows.some((r) => r.label === "Lift")).toBe(true);
      expect(simAmenities.rows.some((r) => r.label === "Swimming Pool")).toBe(false);
    });
  });

  describe("4. CompareProvider 4-Property Limit, Duplicate Prevention & Floating Tray", () => {
    it("enforces max 4 properties, prevents duplicates, and renders FloatingCompareTray", () => {
      function Harness() {
        const ctx = useCompareOptional()!;
        const entries = [
          PROP_APARTMENT_BUY,
          PROP_VILLA_BUY,
          PROP_RENT_APT,
          PROP_COMMERCIAL_OFFICE,
          PROP_PLOT,
        ].map(toCompareTrayEntry);
        return (
          <div>
            {entries.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => ctx.addCompare(entry)}
              >
                Add #{idx + 1}
              </button>
            ))}
            <button type="button" onClick={() => ctx.toggleShortlist(entries[0]!)}>
              Shortlist #1
            </button>
            <span data-testid="compare-count">{ctx.items.length}</span>
            <span data-testid="shortlist-count">{ctx.shortlist.length}</span>
          </div>
        );
      }

      render(
        <CompareProvider>
          <Harness />
          <FloatingCompareTray />
        </CompareProvider>
      );

      // Add #1 twice -> duplicate prevented!
      fireEvent.click(screen.getByText("Add #1"));
      fireEvent.click(screen.getByText("Add #1"));
      expect(screen.getByTestId("compare-count").textContent).toBe("1");

      // Add #2, #3, #4 -> reaches limit of 4
      fireEvent.click(screen.getByText("Add #2"));
      fireEvent.click(screen.getByText("Add #3"));
      fireEvent.click(screen.getByText("Add #4"));
      expect(screen.getByTestId("compare-count").textContent).toBe("4");

      // Attempt #5 -> rejected cleanly with accessible alert
      fireEvent.click(screen.getByText("Add #5"));
      expect(screen.getByTestId("compare-count").textContent).toBe("4");
      expect(screen.getByRole("alert").textContent).toMatch(/up to 4 properties/i);

      // Browser-local shortlist works without login
      fireEvent.click(screen.getByText("Shortlist #1"));
      expect(screen.getByTestId("shortlist-count").textContent).toBe("1");

      // Floating tray displays Compare (4/4) and link to /compare
      expect(screen.getAllByText("Compare (4/4)").length).toBeGreaterThan(0);
      const compareLink = screen.getByRole("link", { name: /Compare Now/i });
      expect(compareLink.getAttribute("href")).toContain("/compare?ids=");
    });
  });

  describe("5. CompareWorkspace: Empty, Single, Full Side-by-Side, Unavailable, Modes & Mobile", () => {
    it("renders Start Comparing empty state when 0 properties are selected", () => {
      render(
        <CompareWorkspace
          initialItems={[]}
          initialUnavailableIdentifiers={[]}
          initialDbStatus="connected"
          hadExplicitUrlIds={false}
          suggestedProperties={[SAMPLE_SUGGESTION]}
          faqs={[]}
        />
      );
      expect(screen.getByText("Start Comparing Properties")).toBeTruthy();
      expect(screen.getByRole("link", { name: /Explore Properties/i })).toBeTruthy();
    });

    it("prompts user to add a 2nd property when only 1 property is selected (no 1-column table)", () => {
      render(
        <CompareWorkspace
          initialItems={[PROP_APARTMENT_BUY]}
          initialUnavailableIdentifiers={["removed-draft-id"]}
          initialDbStatus="connected"
          hadExplicitUrlIds={true}
          suggestedProperties={[SAMPLE_SUGGESTION]}
          faqs={[]}
        />
      );
      expect(
        screen.getByText(/Select at least 1 more property to compare/i)
      ).toBeTruthy();
      expect(
        screen.getByText(/1 selected listing is no longer available/i)
      ).toBeTruthy();
      expect(screen.queryByRole("table")).toBeNull();
    });

    it("renders 2-property comparison table, Show Differences toggle, Area unit switcher, and per-column enquiry CTA", () => {
      render(
        <CompareWorkspace
          initialItems={[PROP_APARTMENT_BUY, PROP_VILLA_BUY]}
          initialUnavailableIdentifiers={[]}
          initialDbStatus="connected"
          hadExplicitUrlIds={true}
          suggestedProperties={[SAMPLE_SUGGESTION]}
          faqs={[]}
        />
      );

      expect(screen.getByRole("table")).toBeTruthy();
      expect(screen.getAllByText("₹2.45 Cr").length).toBeGreaterThan(0);
      expect(screen.getAllByText("₹4.2 Cr").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Confirmed Present").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Not provided").length).toBeGreaterThan(0);

      // Switch to Show Differences Only -> Lift (identical across both) is hidden
      fireEvent.click(
        screen.getByRole("tab", { name: "Show Differences Only" })
      );
      expect(screen.queryByText("Lift")).toBeNull();
      expect(screen.getAllByText("Swimming Pool").length).toBeGreaterThan(0);

      // Switch area unit to sq.m.
      fireEvent.click(screen.getByRole("button", { name: "sq.m." }));
      expect(screen.getAllByText(/sq\.m\./).length).toBeGreaterThan(0);

      // Open Add Property picker modal
      fireEvent.click(screen.getByRole("button", { name: /Add Property/i }));
      expect(
        screen.getByRole("dialog", {
          name: /Add Published Property to Comparison/i,
        })
      ).toBeTruthy();
    });

    it("renders CompareLocationMap with privacy protection and zero fake commute times", () => {
      const { container } = render(
        <CompareLocationMap items={[PROP_APARTMENT_BUY, PROP_VILLA_BUY]} />
      );
      expect(screen.getByText("Approximate Locality Pins Only")).toBeTruthy();
      expect(screen.getByText(/Relative WGS84 locality coordinates/i)).toBeTruthy();
      expect(container.textContent).not.toMatch(/\d+ min drive/i);
    });
  });
});
