import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { buildPublicActiveProjectWhere } from "@/modules/projects/service";
import { publicEnquiryCreateSchema } from "@/validations/crm";
import { ProjectGalleryLightbox } from "@/components/projects/project-gallery-lightbox";
import {
  ProjectConfigurationsSection,
  ProjectFloorPlansSection,
  ProjectTowersSection,
} from "@/components/projects/project-configurations-and-plans";
import {
  ProjectAmenitiesSection,
  ProjectConstructionSection,
  ProjectDocumentsSection,
  ProjectOverviewGrid,
  ProjectReraSection,
} from "@/components/projects/project-trust-sections";
import { ProjectContactPanel } from "@/components/projects/project-contact-panel";
import { ProjectsDirectoryWorkspace } from "@/components/projects/projects-directory-workspace";
import {
  ProjectComparisonTable,
  SocietyProfileSummary,
} from "@/components/projects/project-compare-ready";
import { DeveloperCard } from "@/components/discovery/project-and-developer-ui";
import DeveloperNotFoundPage from "@/app/(public)/developers/[slug]/not-found";
import type { ProjectSummary, PropertySummary } from "@/types";
import type {
  ProjectGalleryItemDto,
  ProjectTowerDto,
  ProjectUnitDto,
} from "@/modules/discovery/service";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/projects",
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_PROJECT: ProjectSummary = {
  id: "cmwloacy10039scr2lwctiou5",
  slug: "singhania-horizon-greens-whitefield",
  name: "Singhania Horizon Greens",
  builderName: "Singhania Skyline Developers",
  builderSlug: "singhania-skyline-developers",
  reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
  possessionStatus: "READY_TO_MOVE",
  possessionDate: null,
  priceRangeMin: 16500000,
  priceRangeMax: 48000000,
  totalTowers: 3,
  totalUnits: 120,
  coverImageUrl: "/images/categories/independent-villas.jpg",
  isVerified: true,
  isFeatured: true,
  bhkConfigs: [3, 4],
  location: {
    id: "loc-whitefield",
    slug: "bengaluru-whitefield",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    pincode: "560066",
    latitude: 12.9698,
    longitude: 77.75,
  },
};

const SAMPLE_PROPERTY: PropertySummary = {
  id: "prop-villa-1",
  slug: "4-bhk-garden-villa-singhania-horizon-greens",
  referenceCode: "LSF-BLR-0009",
  title: "4 BHK Contemporary Garden Villa at Singhania Horizon Greens",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "VILLA",
  status: "ACTIVE",
  price: 42000000,
  isPriceNegotiable: false,
  bedrooms: 4,
  bathrooms: 4,
  carpetAreaSqft: 2750,
  possessionStatus: "READY_TO_MOVE",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  listerName: "Singhania Skyline Developers",
  listerType: "BUILDER",
  location: SAMPLE_PROJECT.location,
  media: [],
};

const SAMPLE_GALLERY: ProjectGalleryItemDto[] = [
  {
    id: "img-1",
    url: "/images/categories/independent-villas.jpg",
    altText: "Singhania Horizon Greens Elevation",
    caption: "Architectural elevation of villa enclave",
    category: "ELEVATION",
    mediaOriginLabel: "Architectural Rendering / Elevation",
    isPrimary: true,
  },
  {
    id: "img-2",
    url: "/images/hero/luxury-living-interior.jpg",
    altText: "Garden Villa Interior",
    caption: "Published property interior photo",
    category: "SITE_PHOTO",
    mediaOriginLabel: "Published Property Photo",
    isPrimary: false,
  },
];

describe("UI-12 Projects, Developers, RERA, Configurations & Enquiries", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  describe("1. Backend Query Filters & Project Enquiry Validation", () => {
    it("enforces published status, verified developer, developer slug, and reraOnly filters", () => {
      const where = buildPublicActiveProjectWhere({
        city: "Bengaluru",
        developer: "singhania-skyline-developers",
        reraOnly: true,
        possessionStatus: "READY_TO_MOVE",
        bedrooms: [4],
      });

      const serialized = JSON.stringify(where);
      expect(serialized).toContain('"ACTIVE"');
      expect(serialized).toContain('"UPCOMING"');
      expect(serialized).toContain('"VERIFIED"');
      expect(serialized).toContain("singhania-skyline-developers");
      expect(serialized).toContain('"reraRegistrationNo":{"not":null}');
      expect(serialized).toContain('"READY_TO_MOVE"');
    });

    it("validates projectId-based guest enquiry and enforces preferredVisitAt on SITE_VISIT_REQUEST", () => {
      const validEnquiry = publicEnquiryCreateSchema.safeParse({
        projectId: "cmwloacy10039scr2lwctiou5",
        fullName: "Priya Nair",
        email: "priya@example.com",
        phone: "9876543210",
        intent: "BUY_ENQUIRY",
        message: "Please share pricing details for 4 BHK villas.",
        consentAccepted: true,
      });
      expect(validEnquiry.success).toBe(true);

      const missingTarget = publicEnquiryCreateSchema.safeParse({
        fullName: "Priya Nair",
        email: "priya@example.com",
        phone: "9876543210",
        intent: "BUY_ENQUIRY",
        message: "Please share pricing details.",
        consentAccepted: true,
      });
      expect(missingTarget.success).toBe(false);

      const missingVisitTime = publicEnquiryCreateSchema.safeParse({
        projectId: "cmwloacy10039scr2lwctiou5",
        fullName: "Priya Nair",
        email: "priya@example.com",
        phone: "9876543210",
        intent: "SITE_VISIT_REQUEST",
        message: "Requesting site visit for Singhania Horizon Greens.",
        consentAccepted: true,
      });
      expect(missingVisitTime.success).toBe(false);
    });
  });

  describe("2. Project Gallery Lightbox & Media Origin Labels", () => {
    it("explicitly distinguishes architectural renderings from published photos and supports fullscreen lightbox", () => {
      render(
        <ProjectGalleryLightbox
          projectName={SAMPLE_PROJECT.name}
          images={SAMPLE_GALLERY}
        />
      );

      expect(screen.getByText("Architectural Rendering / Elevation")).toBeTruthy();
      expect(screen.getByText("View Gallery (2)")).toBeTruthy();

      fireEvent.click(screen.getByText("View Gallery (2)"));
      expect(screen.getByRole("dialog", { name: /media gallery/i })).toBeTruthy();

      fireEvent.click(screen.getByLabelText("Next image"));
      expect(screen.getByText(/Image 2 of 2/)).toBeTruthy();
      expect(screen.getAllByText(/Published Property Photo/).length).toBeGreaterThan(0);

      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("dialog", { name: /media gallery/i })).toBeNull();
    });

    it("renders graceful fallback when no project media exists", () => {
      render(<ProjectGalleryLightbox projectName="Empty Media Project" images={[]} />);
      expect(screen.getByText(/has not published images of Empty Media Project yet/i)).toBeTruthy();
    });
  });

  describe("3. Configurations, Floor Plans & Towers", () => {
    it("displays recorded units and linked listings with Price on Request for zero-price units", () => {
      const units: ProjectUnitDto[] = [
        {
          id: "u-1",
          unitNumber: "A-401",
          towerName: "Tower A",
          bhkConfig: 3,
          carpetAreaSqft: 1620,
          builtUpAreaSqft: 1950,
          superBuiltUpAreaSqft: null,
          basePrice: 0,
          floorNumber: 4,
          facing: "EAST",
          availabilityStatus: "SOLD",
          floorPlanUrl: null,
        },
      ];
      const onEnquire = vi.fn();

      render(
        <ProjectConfigurationsSection
          projectName={SAMPLE_PROJECT.name}
          units={units}
          linkedProperties={[SAMPLE_PROPERTY]}
          onSelectConfigurationForEnquiry={onEnquire}
        />
      );

      expect(screen.getAllByText("Price on Request").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Sold").length).toBeGreaterThan(0);
      expect(screen.getAllByText("4 BHK VILLA").length).toBeGreaterThan(0);

      // Filter by 3 BHK
      fireEvent.click(screen.getByRole("tab", { name: "3 BHK" }));
      expect(screen.getAllByText("3 BHK Residence").length).toBeGreaterThan(0);

      fireEvent.click(screen.getAllByRole("button", { name: /Enquire/i })[0]!);
      expect(onEnquire).toHaveBeenCalledWith("3 BHK Residence");
    });

    it("cleanly hides empty floor plans, empty amenities, and empty documents", () => {
      const { container: c1 } = render(
        <ProjectFloorPlansSection projectName={SAMPLE_PROJECT.name} floorPlans={[]} />
      );
      const { container: c2 } = render(
        <ProjectAmenitiesSection projectName={SAMPLE_PROJECT.name} amenities={[]} />
      );
      const { container: c3 } = render(<ProjectDocumentsSection documents={[]} />);

      expect(c1.firstChild).toBeNull();
      expect(c2.firstChild).toBeNull();
      expect(c3.firstChild).toBeNull();
    });

    it("renders real Tower records or honest scale summary without fabricating towers", () => {
      const towers: ProjectTowerDto[] = [
        {
          id: "t-1",
          name: "Tower A — Emerald",
          totalFloors: 18,
          totalUnits: 60,
          possessionStatus: "UNDER_CONSTRUCTION",
          possessionDate: "2027-06-01T00:00:00.000Z",
          availableUnitCount: 14,
        },
      ];

      const { rerender } = render(
        <ProjectTowersSection
          projectName={SAMPLE_PROJECT.name}
          towers={towers}
          totalTowers={1}
          totalUnits={60}
        />
      );
      expect(screen.getByText("Tower A — Emerald")).toBeTruthy();
      expect(screen.getByText("18 Floors")).toBeTruthy();

      rerender(
        <ProjectTowersSection
          projectName={SAMPLE_PROJECT.name}
          towers={[]}
          totalTowers={3}
          totalUnits={120}
        />
      );
      expect(screen.getAllByText("3 Towers").length).toBeGreaterThan(0);
      expect(
        screen.getByText(/Individual tower floor-plate schedules will display here/i)
      ).toBeTruthy();
    });
  });

  describe("4. RERA Accuracy, Construction Timeline & Overview", () => {
    it("presents RERA details accurately without fabricating RERA Verified badges", () => {
      render(
        <ProjectReraSection
          projectName={SAMPLE_PROJECT.name}
          reraRegistrationNo={SAMPLE_PROJECT.reraRegistrationNo}
          stateName="Karnataka"
          developerReraNo={SAMPLE_PROJECT.reraRegistrationNo}
        />
      );

      expect(screen.getByText(/Provided by Developer/i)).toBeTruthy();
      expect(screen.getAllByText(SAMPLE_PROJECT.reraRegistrationNo!).length).toBeGreaterThan(0);
      expect(
        screen.getByText(/Karnataka Real Estate Regulatory Authority/i)
      ).toBeTruthy();
      expect(screen.queryByText(/RERA Verified/i)).toBeNull();
    });

    it("renders honest construction status without fabricated completion percentage bars", () => {
      const { container } = render(
        <ProjectConstructionSection
          projectName={SAMPLE_PROJECT.name}
          possessionStatus="UNDER_CONSTRUCTION"
          launchDate="2024-02-01T00:00:00.000Z"
          possessionDate="2027-12-01T00:00:00.000Z"
        />
      );
      expect(screen.getAllByText("Under Construction").length).toBeGreaterThan(0);
      expect(
        screen.getByText(/Percentage construction progress is intentionally omitted/i)
      ).toBeTruthy();
      expect(container.textContent).not.toMatch(/\d+%/);
    });

    it("renders ProjectOverviewGrid with only provided fields", () => {
      render(
        <ProjectOverviewGrid
          possessionStatus="READY_TO_MOVE"
          totalTowers={3}
          totalUnits={120}
          bhkConfigs={[3, 4]}
        />
      );
      expect(screen.getByText("Ready to Move")).toBeTruthy();
      expect(screen.getByText("3 BHK, 4 BHK")).toBeTruthy();
      expect(screen.getByText("3 Towers")).toBeTruthy();
    });
  });

  describe("5. Guest Project Enquiry & Site Visit Request Flow", () => {
    it("submits real POST /api/enquiries with projectId and displays honest pending confirmation for site visits", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          enquiryId: "enq-prj-1",
          siteVisitId: "sv-prj-1",
          siteVisitStatus: "REQUESTED",
          status: "NEW",
          deduplicated: false,
        }),
      });
      vi.stubGlobal("fetch", fetchMock);

      render(
        <ProjectContactPanel
          projectId={SAMPLE_PROJECT.id}
          projectName={SAMPLE_PROJECT.name}
          builderName={SAMPLE_PROJECT.builderName}
          localityCity="Whitefield, Bengaluru"
          priceDisplay="₹1.65 Cr – ₹4.8 Cr"
        />
      );

      // Switch to Site Visit tab
      fireEvent.click(screen.getByRole("tab", { name: /Site Visit/i }));
      fireEvent.change(screen.getByLabelText(/Full Name/i), {
        target: { value: "Rohan Verma" },
      });
      fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
        target: { value: "9876543210" },
      });
      fireEvent.change(screen.getByLabelText(/Email Address/i), {
        target: { value: "rohan@example.com" },
      });
      const consentBox = screen.getByRole("checkbox");
      fireEvent.click(consentBox);

      fireEvent.click(
        screen.getByRole("button", { name: /^Request Site Visit$/i })
      );

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(1);
      });

      const [, init] = fetchMock.mock.calls[0]!;
      const body = JSON.parse(String(init.body));
      expect(body.projectId).toBe(SAMPLE_PROJECT.id);
      expect(body.intent).toBe("SITE_VISIT_REQUEST");

      await waitFor(() => {
        expect(screen.getByText("Site Visit Request Recorded")).toBeTruthy();
        expect(
          screen.getByText(/Pending Developer Confirmation/i)
        ).toBeTruthy();
      });

      vi.unstubAllGlobals();
    });
  });

  describe("6. Projects Directory Workspace, Developers & Future Primitives", () => {
    it("supports Grid/List toggle, active filter chips, and mobile filters drawer", () => {
      render(
        <ProjectsDirectoryWorkspace
          projects={[SAMPLE_PROJECT]}
          totalCount={1}
          page={1}
          totalPages={1}
          linkedListingCounts={{ [SAMPLE_PROJECT.id]: 2 }}
          availableCities={["Bengaluru", "Mumbai"]}
          developers={[
            {
              id: "dev-1",
              slug: "singhania-skyline-developers",
              name: "Singhania Skyline Developers",
              headquartersCity: "Bengaluru",
              reraRegistrationNo: SAMPLE_PROJECT.reraRegistrationNo ?? null,
              logoUrl: null,
              description: "Residential developer",
              publishedProjectCount: 1,
              cities: ["Bengaluru"],
              projectsHref: "/projects?developer=singhania-skyline-developers",
              profileHref: "/developers/singhania-skyline-developers",
            },
          ]}
          initialFilters={{
            city: "Bengaluru",
            q: "",
            developer: "",
            status: "",
            minPrice: "",
            maxPrice: "",
            bhk: [4],
            reraOnly: true,
            sortBy: "RELEVANCE",
          }}
        />
      );

      expect(screen.getByText("City: Bengaluru")).toBeTruthy();
      expect(screen.getAllByText("RERA Recorded Only").length).toBeGreaterThan(0);
      expect(screen.getByText("2 active listings available")).toBeTruthy();

      // Switch to Grid view
      fireEvent.click(screen.getByLabelText("Grid view"));
      expect(screen.getByLabelText("Grid view").getAttribute("aria-pressed")).toBe("true");

      // Open Mobile Filter Drawer
      fireEvent.click(screen.getByRole("button", { name: /^Filters/i }));
      expect(screen.getByRole("dialog", { name: /Filter projects/i })).toBeTruthy();
    });

    it("renders DeveloperCard linking to public developer profile and DeveloperNotFoundPage cleanly", () => {
      render(
        <DeveloperCard
          developer={{
            id: "dev-1",
            slug: "singhania-skyline-developers",
            name: "Singhania Skyline Developers",
            headquartersCity: "Bengaluru",
            reraRegistrationNo: SAMPLE_PROJECT.reraRegistrationNo ?? null,
            logoUrl: null,
            description: "Sustainable residential developments.",
            publishedProjectCount: 1,
            cities: ["Bengaluru"],
            projectsHref: "/projects?developer=singhania-skyline-developers",
            profileHref: "/developers/singhania-skyline-developers",
          }}
        />
      );

      const profileLink = screen.getByRole("link", { name: "Developer Profile" });
      expect(profileLink.getAttribute("href")).toBe(
        "/developers/singhania-skyline-developers"
      );

      render(<DeveloperNotFoundPage />);
      expect(screen.getByText("Developer profile not found")).toBeTruthy();
    });

    it("renders ProjectComparisonTable and SocietyProfileSummary without fake metrics", () => {
      const secondProject: ProjectSummary = {
        ...SAMPLE_PROJECT,
        id: "proj-2",
        slug: "other-project",
        name: "Emerald Courtyard",
        priceRangeMin: null,
        priceRangeMax: null,
        reraRegistrationNo: null,
      };
      render(<ProjectComparisonTable projects={[SAMPLE_PROJECT, secondProject]} />);
      expect(screen.getByText("Side-by-Side Project Comparison")).toBeTruthy();
      expect(screen.getByText("Price on Request")).toBeTruthy();
      expect(screen.getByText("Not published")).toBeTruthy();

      render(
        <SocietyProfileSummary
          society={{
            id: "soc-1",
            name: "Palm Grove Enclave",
            locality: "Whitefield",
            city: "Bengaluru",
            totalTowers: 4,
            totalUnits: 240,
            resaleCount: 3,
          }}
        />
      );
      expect(screen.getByText("Palm Grove Enclave")).toBeTruthy();
      expect(screen.getByText("3 Resale")).toBeTruthy();
    });
  });
});
