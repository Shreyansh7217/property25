/** @vitest-environment jsdom */
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  ListingRoleSelection,
  Offer25Presentation,
  PostPropertyHero,
} from "@/components/posting/post-property-landing";
import {
  ListingCompletenessIndicator,
  PropertyListingPreview,
  type PropertyListingPreviewData,
} from "@/components/posting/property-listing-preview";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { PropertyMediaUploader } from "@/components/posting/property-media-uploader";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";
import { DEFAULT_POST_PROPERTY_CMS_CONFIG } from "@/validations/property-posting";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={String(props.src ?? "")} alt={String(props.alt ?? "")} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const MOCK_CATEGORIES = [
  {
    id: "cat-res",
    code: "RESIDENTIAL",
    name: "Residential",
    slug: "residential",
    legacyCategory: "RESIDENTIAL",
    description: null,
    iconName: null,
    sortOrder: 1,
    allowedPurposes: [{ code: "BUY" }, { code: "RENT" }],
    propertyTypes: [
      {
        id: "pt-apt",
        categoryId: "cat-res",
        code: "APARTMENT_FLAT",
        name: "Apartment / Flat",
        slug: "apartment-flat",
        legacyPropertyType: "APARTMENT",
        description: null,
        allowedPurposes: [{ code: "BUY" }, { code: "RENT" }],
        sortOrder: 1,
      },
    ],
  },
  {
    id: "cat-land",
    code: "PLOT_LAND",
    name: "Plots & Land",
    slug: "plots-land",
    legacyCategory: "PLOT_LAND",
    description: null,
    iconName: null,
    sortOrder: 2,
    allowedPurposes: [{ code: "BUY" }, { code: "LEASE" }],
    propertyTypes: [
      {
        id: "pt-plot",
        categoryId: "cat-land",
        code: "RESIDENTIAL_PLOT",
        name: "Residential Plot",
        slug: "residential-plot",
        legacyPropertyType: "RESIDENTIAL_PLOT",
        description: null,
        allowedPurposes: [{ code: "BUY" }],
        sortOrder: 1,
      },
    ],
  },
  {
    id: "cat-com",
    code: "COMMERCIAL",
    name: "Commercial",
    slug: "commercial",
    legacyCategory: "COMMERCIAL",
    description: null,
    iconName: null,
    sortOrder: 3,
    allowedPurposes: [{ code: "BUY" }, { code: "RENT" }, { code: "LEASE" }],
    propertyTypes: [
      {
        id: "pt-office",
        categoryId: "cat-com",
        code: "OFFICE_SPACE",
        name: "Office Space",
        slug: "office-space",
        legacyPropertyType: "COMMERCIAL_OFFICE",
        description: null,
        allowedPurposes: [{ code: "BUY" }, { code: "RENT" }, { code: "LEASE" }],
        sortOrder: 1,
      },
    ],
  },
];

const MOCK_CITIES = [
  {
    id: "city-ggn",
    name: "Gurugram",
    slug: "gurugram",
    stateCode: "HR",
    stateName: "Haryana",
    isPopular: true,
    isRegionGroup: false,
    localityCount: 1,
    activePropertyCount: 0,
  },
];

const BASE_PREVIEW_DATA: PropertyListingPreviewData = {
  purpose: "BUY",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  categoryName: "Residential",
  subtypeName: "Apartment / Flat",
  cityName: "Gurugram",
  localityName: "Sector 55",
  societyName: "Green Residency",
  pincode: "122011",
  title: "Sunlit 3 BHK Corner Apartment near Metro",
  price: 24500000,
  priceFrequency: "ONE_TIME",
  isPriceNegotiable: true,
  computedRateLabel: "₹14,000 / sq.ft.",
  possessionStatus: "READY_TO_MOVE",
  reraNo: "HRERA-GGM-2025-1102",
  bedrooms: "3",
  bathrooms: "3",
  carpetAreaSqft: "1750",
  furnishingStatus: "SEMI_FURNISHED",
  facing: "NORTH_EAST",
  amenitiesCount: 4,
  media: [
    {
      assetId: "asset-1",
      url: "/images/hero/luxury-living-interior.jpg",
      mediaType: "IMAGE",
      mimeType: "image/jpeg",
      sizeBytes: 120000,
      sortOrder: 0,
      isPrimary: true,
      altText: "Living room",
      caption: "",
      mediaCategory: "Living Room",
    },
  ],
  advertiserDisplayName: "Aarav Sharma",
  hasPrivateAddress: true,
  hasDescription: true,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Phase 24 — Post Property Landing, Transparent Pricing & ₹25 Offer", () => {
  it("renders transparent Owner (₹99) and Broker (₹25 min 5) plans with direct registration URLs and zero Free Listing claims", () => {
    const { container } = render(<ListingRoleSelection />);

    expect(screen.getByText("₹99")).toBeTruthy();
    expect(screen.getByText(/₹149 for 30-day renewal/i)).toBeTruthy();
    expect(screen.getByText("₹25")).toBeTruthy();
    expect(screen.getByText(/minimum 5 listings/i)).toBeTruthy();
    expect(screen.getByText(/₹125 minimum 30-day checkout batch/i)).toBeTruthy();

    const ownerLink = screen.getByRole("link", { name: /Continue as Property Owner/i });
    const brokerLink = screen.getByRole("link", { name: /Continue as Broker \/ Agency/i });
    expect(ownerLink.getAttribute("href")).toBe("/register?accountType=OWNER&redirectTo=%2Fpost-property");
    expect(brokerLink.getAttribute("href")).toBe("/register?accountType=BROKER&redirectTo=%2Fpost-property");

    // Must never advertise misleading "Free Listing"
    expect(container.textContent?.toLowerCase()).not.toContain("free listing");
  });

  it("labels hero sample card explicitly as an illustrative preview", () => {
    render(
      <PostPropertyHero
        eyebrow="List Your Property on Property25"
        title="Post Your Property"
        subtitle="Structured marketplace discovery"
        isAuthenticated={false}
        canPost={false}
      />
    );

    expect(screen.getByText(/Illustrative Preview/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Start Listing/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Sign In to Your Account/i })).toBeTruthy();
  });

  it("dispatches LAUNCH_WAITLIST_OPEN_EVENT from Offer25Presentation with zero upfront payment disclosure", () => {
    const handler = vi.fn();
    window.addEventListener(LAUNCH_WAITLIST_OPEN_EVENT, handler);

    render(
      <Offer25Presentation
        enabled
        offerPrice={25}
        headline="Register for ₹25 Early Access"
        ctaText="Unlock ₹25 Offer"
      />
    );

    expect(screen.getByText(/No payment is collected during interest registration/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Unlock ₹25 Offer/i }));
    expect(handler).toHaveBeenCalledTimes(1);

    window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, handler);
  });
});

describe("Phase 24 — Category-Aware Live PropertyListingPreview & Completeness", () => {
  it("renders Residential specs, formatted INR price, RERA ID, and live completeness count", () => {
    const onJump = vi.fn();
    render(
      <>
        <PropertyListingPreview data={BASE_PREVIEW_DATA} onJumpToStep={onJump} />
        <ListingCompletenessIndicator
          data={BASE_PREVIEW_DATA}
          requireCoverImage
          onJumpToStep={onJump}
        />
      </>
    );

    expect(screen.getByTestId("live-preview-price").textContent).toMatch(/₹\s*2\.45 Cr/i);
    expect(screen.getByTestId("live-preview-title").textContent).toContain("Sunlit 3 BHK");
    expect(screen.getByText("3 BHK")).toBeTruthy();
    expect(screen.getByText("HRERA-GGM-2025-1102", { exact: false })).toBeTruthy();
    expect(screen.getByText("5/5")).toBeTruthy();
  });

  it("hides BHK & Furnishing on Plot/Land listings and shows plot area with Acres conversion", () => {
    render(
      <PropertyListingPreview
        data={{
          ...BASE_PREVIEW_DATA,
          transactionType: "PLOT",
          category: "PLOT_LAND",
          propertyType: "RESIDENTIAL_PLOT",
          categoryName: "Plots & Land",
          subtypeName: "Residential Plot",
          bedrooms: "3",
          furnishingStatus: "FULLY_FURNISHED",
          plotAreaSqft: "43560",
        }}
      />
    );

    expect(screen.getByText(/43,560 sq\.ft\. Plot \(1\.00 ac\)/i)).toBeTruthy();
    expect(screen.queryByText("3 BHK")).toBeNull();
    expect(screen.queryByText(/Fully Furnished/i)).toBeNull();
  });

  it("renders Washrooms and monthly suffix for Commercial leases", () => {
    render(
      <PropertyListingPreview
        data={{
          ...BASE_PREVIEW_DATA,
          purpose: "LEASE",
          transactionType: "COMMERCIAL",
          category: "COMMERCIAL",
          propertyType: "COMMERCIAL_OFFICE",
          categoryName: "Commercial",
          subtypeName: "Office Space",
          price: 125000,
          priceFrequency: "MONTHLY",
          bedrooms: "4",
          bathrooms: "2",
        }}
      />
    );

    expect(screen.getByTestId("live-preview-price").textContent).toMatch(/₹\s*1\.25 Lakh \/ mo/i);
    expect(screen.getByText("2 Washrooms")).toBeTruthy();
    expect(screen.queryByText("4 BHK")).toBeNull();
  });
});

describe("Phase 24 — Wizard Live Preview, Category Pruning, Review Edit & Confirmation", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/locations/states")) {
        return new Response(JSON.stringify({ items: [] }), { status: 200 });
      }
      if (url.includes("/api/locations/localities")) {
        return new Response(JSON.stringify({ items: [] }), { status: 200 });
      }
      if (url.includes("/api/taxonomy/fields")) {
        return new Response(JSON.stringify({ fields: [] }), { status: 200 });
      }
      if (url.includes("/api/account/properties")) {
        return new Response(
          JSON.stringify({
            id: "prop-p24-1",
            slug: "sunlit-plot-gurugram",
            referenceCode: "P25-99421",
            status: "ACTIVE",
            version: 1,
          }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  it("strips stale Residential bedrooms when switching to Plot/Land and supports Review Edit jump + Super Admin confirmation", async () => {
    render(
      <PropertyPostingWizard
        categories={MOCK_CATEGORIES as never}
        cities={MOCK_CITIES as never}
        amenities={[]}
        limits={{
          maxImages: 15,
          maxFloorPlans: 5,
          maxVideos: 2,
          maxBrochures: 2,
          maxImageSizeMb: 10,
          maxVideoSizeMb: 50,
          maxDocumentSizeMb: 15,
          requireCoverImage: false,
          reReviewOnCriticalEdit: true,
          allowedPurposes: ["BUY", "RENT", "LEASE"],
        }}
        storageStatus={{
          provider: null,
          available: true,
          modeLabel: "Local Dev Storage",
          reason: null,
        }}
        cmsConfig={DEFAULT_POST_PROPERTY_CMS_CONFIG}
        userContext={{
          fullName: "Super Admin",
          activeRole: "SUPER_ADMIN",
          roles: ["SUPER_ADMIN"],
          organizations: [],
        }}
        initialDraft={{
          id: "",
          slug: "",
          referenceCode: "",
          status: "DRAFT",
          version: 1,
          listingPurposeCode: "BUY",
          categoryDefinitionId: "cat-res",
          propertyTypeDefinitionId: "pt-apt",
          cityId: "city-ggn",
          localityId: "",
          subLocalityId: null,
          societyName: "Emerald Enclave",
          privateAddress: "Plot 12, Sector 55, Gurugram",
          pincode: "122011",
          latitude: null,
          longitude: null,
          title: "Prime Corner Plot in Sector 55 Gurugram",
          description:
            "Well-located corner residential plot with 18m wide road frontage, clear demarcation, and proximity to Rapid Metro.",
          highlightsText: [],
          price: 18500000,
          priceFrequency: "ONE_TIME",
          securityDeposit: null,
          maintenanceMonthly: null,
          isPriceNegotiable: false,
          bedrooms: 3,
          bathrooms: 2,
          balconies: 1,
          carpetAreaSqft: 1400,
          builtUpAreaSqft: null,
          superBuiltUpAreaSqft: null,
          plotAreaSqft: 2400,
          floorNumber: 4,
          totalFloors: 10,
          coveredParkingCount: 1,
          openParkingCount: 0,
          furnishingStatus: "SEMI_FURNISHED",
          facing: "EAST",
          possessionStatus: "READY_TO_MOVE",
          availableFrom: "",
          propertyAgeYears: 2,
          reraRegistrationNo: "",
          contactPreference: "PLATFORM_ENQUIRY",
          advertiserDisplayName: "Super Admin",
          organizationId: null,
          amenityIds: [],
          dynamicAttributes: {},
          media: [],
        }}
      />
    );

    // Go to Step 2 and switch from Residential to Plots & Land -> Residential Plot
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    fireEvent.click(screen.getByRole("button", { name: "Plots & Land" }));
    fireEvent.click(screen.getByRole("button", { name: "Residential Plot" }));

    // Step 3: Fill manual locality name since initialDraft had empty localityId
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    fireEvent.change(screen.getByLabelText(/Locality \/ Area \/ Neighbourhood Name/i), {
      target: { value: "Sector 55" },
    });

    // Step 4 (Specs): Verify plot sq.yd. readout appears and bedrooms input is hidden
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    await waitFor(() => expect(screen.getByText(/266\.7 sq\.yd\./i)).toBeTruthy());
    expect(screen.queryByLabelText(/Bedrooms \/ BHK/i)).toBeNull();

    // Advance Steps 5 -> 6 -> 7 -> 8 -> 9
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i })); // Step 5 Pricing
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i })); // Step 6 Amenities
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i })); // Step 7 Media
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i })); // Step 8 Details
    expect(screen.getByText(/\/160/)).toBeTruthy();
    expect(screen.getByText(/\/6000/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Next Step/i })); // Step 9 Review

    // Review Edit button jumps directly to Pricing step preserving state
    fireEvent.click(screen.getByRole("button", { name: /Edit Pricing & Possession/i }));
    expect(screen.getByLabelText(/Total Asking Price/i)).toBeTruthy();

    // Jump straight back to Submit step via left stepper button
    const submitStepButtons = screen.getAllByRole("button", { name: /Submit/i });
    fireEvent.click(submitStepButtons[0]!);

    // Submit property and verify bedrooms was pruned to null on Plot/Land payload
    const publishBtn = screen.getByRole("button", { name: /Submit Listing for Review/i });
    fireEvent.click(publishBtn);

    await waitFor(() =>
      expect(screen.getByTestId("wizard-submission-confirmation")).toBeTruthy()
    );
    expect(screen.getByText(/Ref: P25-99421/i)).toBeTruthy();

    const postCall = fetchMock.mock.calls.find(
      (call) => String(call[0]).includes("/api/account/properties") && call[1]?.method === "POST"
    );
    expect(postCall).toBeTruthy();
    const sentPayload = JSON.parse(String(postCall?.[1]?.body ?? "{}"));
    expect(sentPayload.bedrooms).toBeNull();
    expect(sentPayload.furnishingStatus).toBeNull();
    expect(sentPayload.plotAreaSqft).toBe(2400);
  });
});

describe("Phase 24 — Media Uploader Cover Photo, Reordering & Validation", () => {
  it("swaps cover photo, reorders images, and reassigns cover when removing the primary image", () => {
    const onChange = vi.fn();
    const initialMedia = [
      {
        assetId: "a1",
        url: "/images/hero/luxury-living-interior.jpg",
        mediaType: "IMAGE" as const,
        mimeType: "image/jpeg",
        sizeBytes: 100000,
        sortOrder: 0,
        isPrimary: true,
        altText: "Photo One",
      },
      {
        assetId: "a2",
        url: "/images/categories/residential-apartments.jpg",
        mediaType: "IMAGE" as const,
        mimeType: "image/jpeg",
        sizeBytes: 110000,
        sortOrder: 1,
        isPrimary: false,
        altText: "Photo Two",
      },
    ];

    render(
      <PropertyMediaUploader
        media={initialMedia}
        onChange={onChange}
        storageStatus={{
          provider: null,
          available: true,
          modeLabel: "Local Storage",
          reason: null,
        }}
        limits={{
          maxImages: 2,
          maxFloorPlans: 5,
          maxVideos: 2,
          maxBrochures: 2,
          maxImageSizeMb: 1,
          maxVideoSizeMb: 50,
          maxDocumentSizeMb: 15,
          requireCoverImage: true,
        }}
      />
    );

    // Set Cover on second photo
    fireEvent.click(screen.getByRole("button", { name: "Set Cover" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ assetId: "a1", isPrimary: false }),
        expect.objectContaining({ assetId: "a2", isPrimary: true }),
      ])
    );

    // Move first photo right -> swaps order
    const moveRightButtons = screen.getAllByRole("button", { name: "Move media right" });
    fireEvent.click(moveRightButtons[0]!);
    const reordered = onChange.mock.calls.at(-1)?.[0];
    expect(reordered[0].assetId).toBe("a2");
    expect(reordered[1].assetId).toBe("a1");

    // Removing primary photo automatically promotes remaining photo to cover
    fireEvent.click(screen.getByRole("button", { name: "Remove Photo One" }));
    const afterRemove = onChange.mock.calls.at(-1)?.[0];
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].assetId).toBe("a2");
    expect(afterRemove[0].isPrimary).toBe(true);

    // Oversized file validation (> 1 MB)
    const fileInput = screen.getByLabelText("Select IMAGE files");
    const bigFile = new File([new Uint8Array(2 * 1024 * 1024)], "huge.jpg", {
      type: "image/jpeg",
    });
    fireEvent.change(fileInput, { target: { files: [bigFile] } });
    expect(screen.getByRole("alert").textContent).toMatch(/exceeds the 1 MB upload limit/i);
  });
});
