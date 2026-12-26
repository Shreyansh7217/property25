import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminPostingSettingsConsole } from "@/components/admin/admin-posting-settings-console";
import { PostPropertyCmsEditor } from "@/components/admin/post-property-cms-editor";
import { SellerPropertiesManager } from "@/components/dashboard/seller-properties-manager";
import { PropertyMediaUploader } from "@/components/posting/property-media-uploader";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type { ResolvedPropertyField } from "@/modules/taxonomy/field-engine";
import type { PublicCategoryDto } from "@/modules/taxonomy/service";
import {
  DEFAULT_POST_PROPERTY_CMS_CONFIG,
  type PropertyPostingSettingsInput,
} from "@/validations/property-posting";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/post-property",
  useSearchParams: () => new URLSearchParams(),
}));

const buyPurpose = {
  id: "pur-buy",
  code: "BUY" as const,
  name: "Buy",
  slug: "buy",
  description: null,
  displayOrder: 1,
};

const rentPurpose = {
  id: "pur-rent",
  code: "RENT" as const,
  name: "Rent",
  slug: "rent",
  description: null,
  displayOrder: 2,
};

const categories: PublicCategoryDto[] = [
  {
    id: "cat-res",
    code: "RESIDENTIAL",
    name: "Residential",
    slug: "residential",
    description: "Apartments, builder floors & villas",
    icon: "Home",
    imageUrl: null,
    legacyCategory: "RESIDENTIAL",
    supportsNewProjects: true,
    displayOrder: 1,
    allowedPurposes: [buyPurpose, rentPurpose],
    propertyTypeCount: 2,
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
        description: "Multi-storey flats",
        icon: "Building2",
        imageUrl: null,
        legacyPropertyType: "APARTMENT",
        supportsNewProjects: true,
        schemaVersion: 2,
        displayOrder: 1,
        contextCategoryCodes: ["RESIDENTIAL"],
        allowedPurposes: [buyPurpose, rentPurpose],
      },
      {
        id: "pt-plot",
        categoryId: "cat-res",
        categoryCode: "RESIDENTIAL",
        categorySlug: "residential",
        categoryName: "Residential",
        code: "RESIDENTIAL_PLOT",
        name: "Residential Plot",
        slug: "residential-plot",
        description: "Freehold plots",
        icon: "Map",
        imageUrl: null,
        legacyPropertyType: "RESIDENTIAL_PLOT",
        supportsNewProjects: false,
        schemaVersion: 2,
        displayOrder: 2,
        contextCategoryCodes: ["RESIDENTIAL"],
        allowedPurposes: [buyPurpose],
      },
    ],
  },
];

const cities: PublicCityOrRegionDto[] = [
  {
    id: "city-blr",
    kind: "CITY",
    name: "Bengaluru",
    slug: "bengaluru",
    stateName: "Karnataka",
    stateCode: "KA",
    countryCode: "IN",
    administrativeDistrict: "Bengaluru Urban",
    description: "Tech corridor",
    isPopular: true,
    aliases: ["Bangalore"],
    matchedAlias: null,
  },
];

const amenities = [
  { id: "am-1", code: "POWER_BACKUP", name: "24x7 Power Backup", category: "UTILITIES" },
  { id: "am-2", code: "CCTV_SECURITY", name: "24x7 Security & CCTV", category: "SECURITY" },
];

const limits: PropertyPostingSettingsInput = {
  maxImages: 15,
  maxFloorPlans: 4,
  maxVideos: 2,
  maxBrochures: 2,
  maxImageSizeMb: 8,
  maxVideoSizeMb: 50,
  maxDocumentSizeMb: 10,
  requireCoverImage: true,
  requireModeration: true,
  reReviewOnCriticalEdit: true,
  allowPausePublished: true,
  allowedPurposes: ["BUY", "RENT", "LEASE"],
  allowedRoles: ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF"],
  submissionGuidance: "Ensure honest carpet area and bright photography.",
  showOwnerAnalytics: true,
  ownerMaxActiveListings: 25,
  ownerMaxDraftListings: 25,
};

const storageStatus = {
  available: true,
  provider: "LOCAL_DEV" as const,
  modeLabel: "Persistent Development Storage",
  reason: null,
};

const apartmentSchemaFields: ResolvedPropertyField[] = [
  {
    id: "f-balcony",
    fieldDefinitionId: "fd-balcony",
    key: "balconyCount",
    label: "Balconies",
    description: "Count of attached balconies",
    groupKey: "configuration",
    sectionName: "Rooms & Configuration",
    dataType: "NUMBER",
    controlType: "NUMBER",
    validationSchema: { min: 0, max: 6 },
    unitType: null,
    placeholder: "2",
    helpText: "Count of attached balconies",
    displayOrder: 1,
    isRequired: false,
    isVisible: true,
    currentlyVisible: true,
    isFilterable: true,
    isSearchable: false,
    defaultValue: null,
    applicablePurposeCodes: ["BUY", "RENT"],
    visibilityCondition: null,
    options: [],
    schemaVersion: 2,
  },
];

const plotSchemaFields: ResolvedPropertyField[] = [
  {
    id: "f-road",
    fieldDefinitionId: "fd-road",
    key: "frontRoadWidthFt",
    label: "Front Road Width (ft)",
    description: "Approach road width in feet",
    groupKey: "area",
    sectionName: "Area & Dimensions",
    dataType: "NUMBER",
    controlType: "NUMBER",
    validationSchema: { min: 10, max: 200 },
    unitType: "ft",
    placeholder: "40",
    helpText: "Approach road width in feet",
    displayOrder: 1,
    isRequired: true,
    isVisible: true,
    currentlyVisible: true,
    isFilterable: true,
    isSearchable: false,
    defaultValue: null,
    applicablePurposeCodes: ["BUY"],
    visibilityCondition: null,
    options: [],
    schemaVersion: 2,
  },
];

describe("Prompt 09 UI Tests: Posting Wizard, Media Uploader, Seller Inventory, Admin Settings & CMS", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("Test B & C (UI): renders PropertyPostingWizard with live schema fetch, INR Crore preview, and taxonomy guidance", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/locations/localities")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "loc-wf",
                kind: "LOCALITY",
                name: "Whitefield",
                slug: "whitefield",
                cityId: "city-blr",
                cityName: "Bengaluru",
                citySlug: "bengaluru",
                stateName: "Karnataka",
                localityName: "Whitefield",
                subLocalityName: null,
                district: null,
                pincode: "560066",
                isPopular: true,
                aliases: [],
                matchedAlias: null,
                subLocalities: [],
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/api/taxonomy/fields")) {
        const fields = url.includes("pt-plot") ? plotSchemaFields : apartmentSchemaFields;
        return new Response(JSON.stringify({ fields }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PropertyPostingWizard
        categories={categories}
        cities={cities}
        amenities={amenities}
        limits={limits}
        storageStatus={storageStatus}
        cmsConfig={DEFAULT_POST_PROPERTY_CMS_CONFIG}
        userContext={{
          fullName: "Ananya Rao",
          activeRole: "OWNER",
          roles: ["OWNER"],
          organizations: [],
        }}
      />
    );

    // Step 1: Purpose heading from CMS
    expect(screen.getAllByText(/Select Listing Purpose/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /^Next Step$/i }));

    // Step 2: Category & Subtype
    fireEvent.click(screen.getByRole("button", {name:"Residential"}));
    fireEvent.click(screen.getByRole("button", {name:"Apartment / Flat"}));
    expect(screen.getAllByText(/Property Category & Subtype/i).length).toBeGreaterThanOrEqual(1);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/taxonomy/fields"),
        expect.anything()
      )
    );
    fireEvent.click(screen.getByRole("button", { name: /^Next Step$/i }));

    // Step 3: Location (choose the city, await localities fetch + enter private address)
    expect(screen.getAllByText(/India Location & Private Address/i).length).toBeGreaterThanOrEqual(1);
    // No city is chosen for the owner, and the step cannot be passed without one.
    fireEvent.click(screen.getByRole("button", { name: /^Next Step$/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Select a city\/town/);
    Element.prototype.scrollIntoView ??= () => {};
    fireEvent.keyDown(screen.getByRole("combobox", { name: /City \/ Town/ }), { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: /Bengaluru/ }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/locations/localities"),
        expect.anything()
      )
    );
    // Locality results must not silently choose an area on the user's behalf.
    const manualArea = await screen.findByLabelText(/Locality \/ Area \/ Neighbourhood Name/i);
    fireEvent.change(manualArea, { target: { value: "My chosen area" } });
    fireEvent.change(screen.getByLabelText(/Filter Existing Localities/i), { target: { value: "White" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("q=White"), expect.anything()));
    expect(manualArea).toHaveValue("My chosen area");
    fireEvent.change(screen.getByPlaceholderText(/Unit\/House no/i), {
      target: { value: "Flat 902, Palm Meadows, Whitefield Main Rd" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Next Step$/i }));

    // Step 4: Dynamic Specifications
    expect(screen.getAllByText(/Dynamic Specifications & Layout/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /^Next Step$/i }));

    // Step 5: INR Pricing live Crore formatting
    expect(screen.getAllByText(/Transparent INR Pricing/i).length).toBeGreaterThanOrEqual(1);
    const priceInput = screen.getByLabelText(/Total Asking Price \(INR\)/i);
    fireEvent.change(priceInput, { target: { value: "24500000" } });
    expect(screen.getByText(/₹2\.45 Cr/i)).toBeInTheDocument();
  });

  it("Test I (UI): PropertyMediaUploader rejects SVG/invalid files visibly and uploads real media with cover selection", async () => {
    const onChange = vi.fn();
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          asset: {
            assetId: "cm000000000000000000ast1",
            url: "/api/media/file/cm000000000000000000ast1",
            mimeType: "image/png",
            sizeBytes: 1200,
            width: 1280,
            height: 720,
            originalName: "living.png",
            mediaType: "IMAGE",
          },
        }),
        { status: 201, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PropertyMediaUploader
        media={[]}
        onChange={onChange}
        storageStatus={storageStatus}
        limits={limits}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    // 1. SVG rejection
    const svgFile = new File(["<svg></svg>"], "malicious.svg", { type: "image/svg+xml" });
    fireEvent.change(fileInput, { target: { files: [svgFile] } });
    expect(
      await screen.findByText(/SVG files are blocked for security\. Upload/i)
    ).toBeInTheDocument();

    // 2. Real PNG upload triggers POST /api/media/upload & onChange
    const pngFile = new File([new Uint8Array([137, 80, 78, 71])], "living.png", {
      type: "image/png",
    });
    fireEvent.change(fileInput, { target: { files: [pngFile] } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            assetId: "cm000000000000000000ast1",
            url: "/api/media/file/cm000000000000000000ast1",
            isPrimary: true,
          }),
        ])
      )
    );
  });

  it("Test D & H (UI): SellerPropertiesManager displays moderation notes, edit links & executes Pause action", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/status")) {
        return new Response(
          JSON.stringify({ id: "p-active", status: "PAUSED", version: 2 }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ items: [], totalCount: 0, statusCounts: {}, page: 1, pageSize: 12, totalPages: 1 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <SellerPropertiesManager
        role="OWNER"
        initialData={{
          items: [
            {
              id: "p-changes",
              slug: "3-bhk-indiranagar-1",
              referenceCode: "BHM-1001",
              title: "Sunlit 3 BHK Flat in Indiranagar",
              status: "CHANGES_REQUESTED",
              version: 1,
              purposeCode: "BUY",
              categoryName: "Residential",
              propertyTypeName: "Apartment / Flat",
              price: 22_000_000,
              priceFrequency: "ONE_TIME",
              city: "Bengaluru",
              locality: "Indiranagar",
              coverImageUrl: "/images/properties/res-apt-1.jpg",
              mediaCount: 2,
              viewsTotal: 0,
              uniqueViewsTotal: 0,
              enquiryCount: 0,
              favoriteCount: 0,
              hasPendingRevision: false,
              moderationReason: "Upload bathroom & kitchen daylight photos.",
              isVerified: false,
              updatedAt: "2026-11-16T08:00:00.000Z",
              publishedAt: null,
            },
            {
              id: "p-active",
              slug: "2-bhk-whitefield-2",
              referenceCode: "BHM-1002",
              title: "2 BHK Park Facing Home in Whitefield",
              status: "ACTIVE",
              version: 1,
              purposeCode: "RENT",
              categoryName: "Residential",
              propertyTypeName: "Apartment / Flat",
              price: 42_000,
              priceFrequency: "MONTHLY",
              city: "Bengaluru",
              locality: "Whitefield",
              coverImageUrl: "/images/properties/res-apt-2.jpg",
              mediaCount: 4,
              viewsTotal: 0,
              uniqueViewsTotal: 0,
              enquiryCount: 0,
              favoriteCount: 0,
              hasPendingRevision: false,
              moderationReason: null,
              isVerified: true,
              updatedAt: "2026-11-16T09:00:00.000Z",
              publishedAt: "2026-11-16T09:00:00.000Z",
            },
          ],
          totalCount: 2,
          statusCounts: { CHANGES_REQUESTED: 1, ACTIVE: 1 },
          page: 1,
          pageSize: 12,
          totalPages: 1,
        }}
      />
    );

    expect(
      screen.getByText(/Upload bathroom & kitchen daylight photos\./i)
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Edit/i })[0]).toHaveAttribute(
      "href",
      "/dashboard/properties/p-changes/edit"
    );

    const pauseBtn = screen.getByRole("button", { name: /Pause/i });
    fireEvent.click(pauseBtn);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/account/properties/p-active/status",
        expect.objectContaining({ method: "PATCH" })
      )
    );
  });

  it("Test K & L (UI): renders AdminPostingSettingsConsole & PostPropertyCmsEditor and saves via admin endpoints", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/admin/properties/settings" && init?.method === "PUT") {
        return new Response(JSON.stringify({ ...limits, maxImages: 20 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/api/admin/cms/pages?page=1")) {
        return new Response(
          JSON.stringify({ items: [{ id: "cms-post-id", slug: "post-property-guide" }] }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url === "/api/admin/cms/pages/cms-post-id" && (!init || !init.method)) {
        return new Response(
          JSON.stringify({
            id: "cms-post-id",
            slug: "post-property-guide",
            title: "Post Property Guide",
            summary: "Editorial summary",
            status: "PUBLISHED",
            draftVersion: 1,
            publishedVersion: 1,
            sections: [
              {
                key: "post-property-config",
                type: "POST_PROPERTY_CONFIG",
                heading: "Post Your Property",
                payload: DEFAULT_POST_PROPERTY_CMS_CONFIG,
                sortOrder: 0,
                isEnabled: true,
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.endsWith("/revisions")) {
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ draftVersion: 2, publishedVersion: 2, status: "PUBLISHED" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(<AdminPostingSettingsConsole initialSettings={limits} />);
    fireEvent.click(screen.getByRole("button", { name: /Save Operational Settings/i }));
    await waitFor(() =>
      expect(screen.getByText(/moderation policies saved to the database/i)).toBeInTheDocument()
    );
    unmount();

    render(<PostPropertyCmsEditor />);
    await waitFor(() =>
      expect(screen.getByDisplayValue(DEFAULT_POST_PROPERTY_CMS_CONFIG.pageTitle)).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/cms/pages/cms-post-id",
        expect.objectContaining({ method: "PUT" })
      )
    );
  });
});
