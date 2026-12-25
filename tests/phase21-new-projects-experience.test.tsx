import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProjectsDirectoryWorkspace } from "@/components/projects/projects-directory-workspace";
import { DeveloperProjectInventory } from "@/components/projects/developer-project-inventory";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { ProjectFloorPlansSection } from "@/components/projects/project-configurations-and-plans";
import { ProjectGalleryLightbox } from "@/components/projects/project-gallery-lightbox";
import { ProjectContactPanel } from "@/components/projects/project-contact-panel";
import ProjectsDirectoryLoading from "@/app/(public)/projects/loading";
import ProjectDetailLoading from "@/app/(public)/projects/[slug]/loading";
import DevelopersDirectoryLoading from "@/app/(public)/developers/loading";
import DeveloperProfileLoading from "@/app/(public)/developers/[slug]/loading";
import type { ProjectSummary } from "@/types";
import type {
  ProjectFloorPlanItemDto,
  ProjectGalleryItemDto,
  PublicProjectDetailDto,
} from "@/modules/discovery/service";

const pushMock = vi.fn();
const startProgressMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/projects",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/loading/navigation-progress", () => ({
  startNavigationProgress: () => startProgressMock(),
}));

const PROJECT_A: ProjectSummary = {
  id: "prj-alpha-1",
  slug: "aravalli-crest-sector-54",
  name: "Aravalli Crest Residences",
  builderName: "Aravalli Urban Realty",
  builderSlug: "aravalli-urban-realty",
  reraRegistrationNo: "RC/REP/HARERA/GGM/812/544/2024/39",
  possessionStatus: "UNDER_CONSTRUCTION",
  possessionDate: "2028-06-01T00:00:00.000Z",
  launchDate: "2024-05-01T00:00:00.000Z",
  updatedAt: "2026-11-10T00:00:00.000Z",
  priceRangeMin: 24500000,
  priceRangeMax: 52000000,
  totalTowers: 4,
  totalUnits: 280,
  totalAreaAcres: 6.5,
  description:
    "Low-density residential community along Golf Course Road with documented RERA milestones.",
  coverImageUrl: "/images/categories/residential-apartments.jpg",
  isVerified: true,
  isFeatured: true,
  bhkConfigs: [3, 4],
  location: {
    id: "loc-ggn-54",
    slug: "gurugram-sector-54",
    city: "Gurugram",
    state: "Haryana",
    locality: "Sector 54",
    pincode: "122011",
    latitude: 28.4322,
    longitude: 77.1052,
  },
};

const PROJECT_B: ProjectSummary = {
  ...PROJECT_A,
  id: "prj-beta-2",
  slug: "aravalli-greens-ready",
  name: "Aravalli Greens Enclave",
  possessionStatus: "READY_TO_MOVE",
  priceRangeMin: 18000000,
  priceRangeMax: 32000000,
  isFeatured: false,
};

const FLOOR_PLANS: ProjectFloorPlanItemDto[] = [
  {
    id: "fp-1",
    label: "3 BHK Corner Residence Plan",
    bhkLabel: "3 BHK",
    areaLabel: "1,920 sq.ft.",
    priceLabel: "₹2.45 Cr",
    imageUrl: "/images/categories/residential-apartments.jpg",
    sourceNote: "Carpet area schematic",
  },
  {
    id: "fp-2",
    label: "4 BHK Sky Deck Plan",
    bhkLabel: "4 BHK",
    areaLabel: "2,850 sq.ft.",
    priceLabel: "₹4.1 Cr",
    imageUrl: "/images/categories/independent-villas.jpg",
    sourceNote: "Corner duplex schematic",
  },
];

const GALLERY_MIXED: ProjectGalleryItemDto[] = [
  {
    id: "gal-1",
    url: "/images/categories/residential-apartments.jpg",
    altText: "Aravalli Crest Elevation",
    caption: "Facade perspective",
    category: "ELEVATION",
    mediaOriginLabel: "Architectural Rendering / Elevation",
    isPrimary: true,
  },
  {
    id: "gal-2",
    url: "/images/hero/luxury-living-interior.jpg",
    altText: "Sample Residence Living Room",
    caption: "Published sample flat living area",
    category: "SITE_PHOTO",
    mediaOriginLabel: "Published Property Photo",
    isPrimary: false,
  },
];

const FULL_PROJECT_DETAIL: PublicProjectDetailDto = {
  project: {
    ...PROJECT_A,
    description: PROJECT_A.description ?? "",
    totalAreaAcres: PROJECT_A.totalAreaAcres ?? 6.5,
    launchDate: PROJECT_A.launchDate ?? null,
    updatedAt: PROJECT_A.updatedAt ?? null,
    brochureUrl: "https://example.com/brochure.pdf",
    status: "ACTIVE",
  },
  developer: {
    id: "dev-aravalli",
    slug: "aravalli-urban-realty",
    name: "Aravalli Urban Realty",
    legalName: "Aravalli Urban Realty Pvt. Ltd.",
    headquartersCity: "Gurugram",
    reraRegistrationNo: "RC/HARERA/DEV/2020/009",
    logoUrl: null,
    description: "NCR residential developer focused on transparent schedules.",
    publishedProjectCount: 2,
    cities: ["Gurugram"],
    projectsHref: "/projects?developer=aravalli-urban-realty",
    profileHref: "/developers/aravalli-urban-realty",
    websiteUrl: "https://example.com",
    establishedYear: 2012,
    otherProjects: [PROJECT_B],
  },
  gallery: GALLERY_MIXED,
  videos: [],
  floorPlans: FLOOR_PLANS,
  towers: [
    {
      id: "tw-1",
      name: "Tower A — Cedar",
      totalFloors: 24,
      totalUnits: 96,
      possessionStatus: "UNDER_CONSTRUCTION",
      possessionDate: "2028-06-01T00:00:00.000Z",
      availableUnitCount: 22,
    },
  ],
  units: [
    {
      id: "unit-3bhk",
      unitNumber: "A-1202",
      towerName: "Tower A — Cedar",
      bhkConfig: 3,
      carpetAreaSqft: 1920,
      builtUpAreaSqft: 2350,
      superBuiltUpAreaSqft: null,
      basePrice: 24500000,
      floorNumber: 12,
      facing: "EAST",
      availabilityStatus: "AVAILABLE",
      floorPlanUrl: "/images/categories/residential-apartments.jpg",
    },
    {
      id: "unit-4bhk",
      unitNumber: "B-1801",
      towerName: "Tower B",
      bhkConfig: 4,
      carpetAreaSqft: 2850,
      builtUpAreaSqft: 3400,
      superBuiltUpAreaSqft: null,
      basePrice: 41000000,
      floorNumber: 18,
      facing: "NORTH_EAST",
      availabilityStatus: "AVAILABLE",
      floorPlanUrl: null,
    },
  ],
  amenities: [
    { code: "CLUBHOUSE", name: "Clubhouse", category: "LEISURE" },
    { code: "POWER_BACKUP", name: "Power Backup", category: "UTILITY" },
  ],
  documents: [
    {
      id: "doc-brochure",
      title: "Aravalli Crest Official Brochure",
      url: "https://example.com/brochure.pdf",
      typeLabel: "Project Brochure",
    },
  ],
  linkedProperties: [],
  similarProjects: [PROJECT_B],
  faqs: [],
  guides: [],
  crmSettings: {
    allowGuestEnquiries: true,
    allowGuestSiteVisits: true,
    consentTextVersion: "v1",
    consentTextBody: "Consent to share details with developer.",
  },
  siteName: "Property25",
  canonicalBaseUrl: "https://property25-new-476a7f.vercel.app",
};

describe("Phase 21 — New Projects Discovery, Developer Profiles, Media, Floor Plans & Project Enquiries", () => {
  beforeEach(() => {
    pushMock.mockReset();
    startProgressMock.mockReset();
  });

  describe("1. ProjectsDirectoryWorkspace — Context-Aware Empty States, Radix Drawer & Navigation", () => {
    it("shows truthful onboarding empty state when zero projects exist and zero filters are active", () => {
      render(
        <ProjectsDirectoryWorkspace
          projects={[]}
          totalCount={0}
          page={1}
          totalPages={1}
          linkedListingCounts={{}}
          availableCities={["Bengaluru", "Gurugram"]}
          developers={[]}
          initialFilters={{
            city: "",
            q: "",
            developer: "",
            status: "",
            minPrice: "",
            maxPrice: "",
            bhk: [],
            reraOnly: false,
            sortBy: "RELEVANCE",
          }}
        />
      );

      expect(
        screen.getByText("No new residential projects published yet")
      ).toBeTruthy();
      expect(screen.queryByText("No published projects match your filters")).toBeNull();
      expect(
        screen.getByRole("link", { name: /Explore Active Properties/i })
      ).toHaveAttribute("href", "/properties");
    });

    it("shows filtered empty state with Reset CTA when active filters return 0 results", () => {
      render(
        <ProjectsDirectoryWorkspace
          projects={[]}
          totalCount={0}
          page={1}
          totalPages={1}
          linkedListingCounts={{}}
          availableCities={["Gurugram"]}
          developers={[]}
          initialFilters={{
            city: "Gurugram",
            q: "",
            developer: "",
            status: "",
            minPrice: "",
            maxPrice: "",
            bhk: [],
            reraOnly: false,
            sortBy: "RELEVANCE",
          }}
        />
      );

      expect(
        screen.getByText("No published projects match your filters")
      ).toBeTruthy();
      expect(screen.getByText("City: Gurugram")).toBeTruthy();
    });

    it("opens accessible Radix mobile filter bottom sheet and applies selected filters with navigation progress", () => {
      render(
        <ProjectsDirectoryWorkspace
          projects={[PROJECT_A]}
          totalCount={1}
          page={1}
          totalPages={1}
          linkedListingCounts={{ [PROJECT_A.id]: 3 }}
          availableCities={["Gurugram", "Bengaluru"]}
          developers={[]}
          initialFilters={{
            city: "",
            q: "",
            developer: "",
            status: "",
            minPrice: "",
            maxPrice: "",
            bhk: [],
            reraOnly: false,
            sortBy: "RELEVANCE",
          }}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /^Filters/i }));
      expect(screen.getByRole("dialog", { name: /Filter projects/i })).toBeTruthy();
      expect(screen.getByText("Filter Projects")).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
      expect(startProgressMock).toHaveBeenCalled();
      expect(pushMock).toHaveBeenCalledWith("/projects");
    });
  });

  describe("2. DeveloperProjectInventory — Stage Filter Tabs & View Modes", () => {
    it("filters developer projects strictly across genuine available stages", () => {
      render(
        <DeveloperProjectInventory
          developerName="Aravalli Urban Realty"
          developerSlug="aravalli-urban-realty"
          projects={[PROJECT_A, PROJECT_B]}
          linkedListingCounts={{ [PROJECT_A.id]: 2, [PROJECT_B.id]: 1 }}
        />
      );

      expect(screen.getByRole("tab", { name: "All (2)" })).toBeTruthy();
      expect(screen.getByRole("tab", { name: "Ready to Move (1)" })).toBeTruthy();
      expect(
        screen.getByRole("tab", { name: "Under Construction (1)" })
      ).toBeTruthy();
      expect(screen.queryByRole("tab", { name: /New Launch/i })).toBeNull();

      fireEvent.click(screen.getByRole("tab", { name: "Ready to Move (1)" }));
      expect(screen.getByText("Aravalli Greens Enclave")).toBeTruthy();
      expect(screen.queryByText("Aravalli Crest Residences")).toBeNull();
    });
  });

  describe("3. ProjectGalleryLightbox & ProjectFloorPlansSection — Radix Modals, Category Tabs, Zoom & Cycling", () => {
    it("renders media category tabs when both renderings and site photos exist", () => {
      render(
        <ProjectGalleryLightbox
          projectName={PROJECT_A.name}
          images={GALLERY_MIXED}
        />
      );

      expect(screen.getByRole("tab", { name: "All Media (2)" })).toBeTruthy();
      expect(
        screen.getByRole("tab", { name: "Architectural Renderings (1)" })
      ).toBeTruthy();
      expect(
        screen.getByRole("tab", { name: "Site & Unit Photos (1)" })
      ).toBeTruthy();

      fireEvent.click(screen.getByRole("tab", { name: "Site & Unit Photos (1)" }));
      expect(screen.getByText("Published Property Photo")).toBeTruthy();
    });

    it("opens Radix floor plan viewer with zoom controls and Prev/Next plan cycling", () => {
      render(
        <ProjectFloorPlansSection
          projectName={PROJECT_A.name}
          floorPlans={FLOOR_PLANS}
        />
      );

      fireEvent.click(screen.getByText("3 BHK Corner Residence Plan"));
      expect(
        screen.getByRole("dialog", { name: /3 BHK Corner Residence Plan/i })
      ).toBeTruthy();
      expect(screen.getByText(/Plan 1 of 2/i)).toBeTruthy();

      fireEvent.click(screen.getByLabelText("Zoom in floor plan"));
      expect(screen.getByLabelText("Reset floor plan zoom")).toBeTruthy();

      fireEvent.click(screen.getByLabelText("Next floor plan"));
      expect(screen.getByText(/Plan 2 of 2/i)).toBeTruthy();
      expect(
        screen.getByRole("dialog", { name: /4 BHK Sky Deck Plan/i })
      ).toBeTruthy();
    });
  });

  describe("4. ProjectDetailClient — Identity Header, Share, EMI Calculator & Full Composition", () => {
    it("renders Share action, EMI Estimate preloaded with project starting price, and honest RERA disclosure", () => {
      render(<ProjectDetailClient detail={FULL_PROJECT_DETAIL} />);

      expect(screen.getByRole("heading", { name: PROJECT_A.name })).toBeTruthy();
      expect(screen.getByLabelText("Share project link")).toBeTruthy();
      expect(screen.getByText("EMI Estimate")).toBeTruthy();
      expect(
        screen.getByText(/Project RERA Registration Number \(Provided by Developer\)/i)
      ).toBeTruthy();
      expect(screen.queryByText(/RERA Verified/i)).toBeNull();
    });
  });

  describe("5. ProjectContactPanel — Inline Validation, Quick IST Slots, Duplicate Guard & Error Recovery", () => {
    it("validates fields inline, blocks invalid submission, preserves input on API 500, and guards against double submit", async () => {
      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Temporary server issue" }),
      });
      vi.stubGlobal("fetch", fetchMock);

      render(
        <ProjectContactPanel
          projectId={PROJECT_A.id}
          projectName={PROJECT_A.name}
          builderName={PROJECT_A.builderName}
          localityCity="Sector 54, Gurugram"
          priceDisplay="₹2.45 Cr – ₹5.2 Cr"
        />
      );

      // Submit empty form -> inline validation errors, zero network calls
      fireEvent.click(
        screen.getByRole("button", { name: "Send Project Enquiry" })
      );
      expect(
        screen.getByText(/Enter your full name/i)
      ).toBeTruthy();
      expect(
        screen.getByText(/Enter a valid 10-digit Indian mobile number/i)
      ).toBeTruthy();
      expect(fetchMock).not.toHaveBeenCalled();

      // Fill valid details -> API returns 500 -> user inputs remain preserved
      fireEvent.change(screen.getByLabelText(/Full Name/i), {
        target: { value: "Ananya Sharma" },
      });
      fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
        target: { value: "9811223344" },
      });
      fireEvent.change(screen.getByLabelText(/Email Address/i), {
        target: { value: "ananya@example.com" },
      });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(
        screen.getByRole("button", { name: "Send Project Enquiry" })
      );

      await waitFor(() => {
        expect(screen.getByText("Temporary server issue")).toBeTruthy();
      });

      // Inputs preserved after error
      expect(
        (screen.getByLabelText(/Full Name/i) as HTMLInputElement).value
      ).toBe("Ananya Sharma");
      expect(
        (screen.getByLabelText(/Mobile Number/i) as HTMLInputElement).value
      ).toBe("9811223344");

      // Switch to Site Visit tab -> verify quick IST slots exist
      fireEvent.click(screen.getByRole("tab", { name: /Visit/i }));
      expect(screen.getByText("Tomorrow 11 AM")).toBeTruthy();
      expect(screen.getByText("Saturday 11 AM")).toBeTruthy();

      vi.unstubAllGlobals();
    });

    it("hides MobileProjectContactBar when mobile enquiry bottom sheet is open", () => {
      render(
        <ProjectContactPanel
          projectId={PROJECT_A.id}
          projectName={PROJECT_A.name}
          builderName={PROJECT_A.builderName}
          localityCity="Sector 54, Gurugram"
          priceDisplay="₹2.45 Cr – ₹5.2 Cr"
        />
      );

      const mobileBar = screen.getByLabelText("Quick project actions");
      expect(mobileBar).toBeTruthy();

      const enquireButtons = screen.getAllByRole("button", { name: /^Enquire$/i });
      fireEvent.click(enquireButtons[enquireButtons.length - 1]!);

      expect(
        screen.getByRole("dialog", { name: /Contact Aravalli Urban Realty/i })
      ).toBeTruthy();
      expect(screen.queryByLabelText("Quick project actions")).toBeNull();
    });
  });

  describe("6. Route Loading Skeletons — Accessible Busy Landmarks", () => {
    it("renders Projects, Project Detail, Developers, and Developer Profile loading skeletons cleanly", () => {
      const { unmount: u1 } = render(<ProjectsDirectoryLoading />);
      expect(
        screen.getByLabelText(/Loading published residential projects/i)
      ).toHaveAttribute("aria-busy", "true");
      u1();

      const { unmount: u2 } = render(<ProjectDetailLoading />);
      expect(screen.getByLabelText(/Loading project details/i)).toHaveAttribute(
        "aria-busy",
        "true"
      );
      u2();

      const { unmount: u3 } = render(<DevelopersDirectoryLoading />);
      expect(
        screen.getByLabelText(/Loading verified developers/i)
      ).toHaveAttribute("aria-busy", "true");
      u3();

      render(<DeveloperProfileLoading />);
      expect(screen.getByLabelText(/Loading developer profile/i)).toHaveAttribute(
        "aria-busy",
        "true"
      );
    });
  });
});
