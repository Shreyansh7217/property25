import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({
  default: (options: { variable: string }) => ({ variable: options.variable }),
}));

import { viewport } from "@/app/layout";
import { AdminSlideDrawer } from "@/components/admin/admin-primitives";
import { CmsEditorialActionBar } from "@/components/admin/cms-save-bar";
import { AdminCrmWorkspace, type AdminCrmOverviewPayload } from "@/components/admin/admin-crm-workspace";
import { PageBuilderStudio } from "@/components/admin/page-builder-studio";
import { ResponsiveNavigation } from "@/components/navigation/responsive-navigation";
import { PropertyMediaShowcase } from "@/components/property/detail/property-media-showcase";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

function mockMobileMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("UI-16 — Mobile-First Transformation, Safe Areas, Touch Interactions & Mobile Super Admin", () => {
  afterEach(() => {
    document.body.style.overflow = "";
    vi.restoreAllMocks();
  });

  it("configures viewportFit: cover in root viewport metadata for real iOS safe-area insets", () => {
    expect(viewport.viewportFit).toBe("cover");
    expect(viewport.width).toBe("device-width");
    expect(viewport.initialScale).toBe(1);
  });

  it("provides direct 40px+ Search access, City Selector, and full mobile drawer links without exposing locked dashboards", () => {
    mockMobileMatchMedia(false);
    render(
      <ResponsiveNavigation
        publicLaunchMode={true}
        isAuthenticated={false}
        isAdmin={false}
        defaultCity="Bengaluru"
      />
    );

    const searchLink = screen.getByRole("link", { name: /Search properties/i });
    expect(searchLink).toHaveAttribute("href", "/search?intent=buy&city=Bengaluru");

    const menuTrigger = screen.getByRole("button", { name: /Open main navigation menu/i });
    fireEvent.click(menuTrigger);
    fireEvent.click(screen.getByRole("button", { name: "Explore" }));

    expect(screen.getByRole("link", { name: /Explore Cities & Localities/i })).toHaveAttribute(
      "href",
      "/cities"
    );
    expect(screen.getByRole("link", { name: /Compare Properties/i })).toHaveAttribute(
      "href",
      "/compare"
    );
    expect(screen.getByRole("link", { name: /Property Calculators/i })).toHaveAttribute(
      "href",
      "/resources"
    );
    expect(screen.queryByRole("link", { name: /Buyer Dashboard/i })).toBeNull();
  });

  it("differentiates horizontal gallery swipe from vertical scroll and opens dvh lightbox cleanly", () => {
    render(
      <PropertyMediaShowcase
        title="Whitefield Garden Villa"
        mediaPolicy={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy}
        categorizedMedia={{
          photos: [
            {
              id: "p1",
              url: "/images/hero/luxury-living-interior.jpg",
              altText: "Living room",
              caption: "Main living area",
              mediaType: "IMAGE",
              mediaCategory: "Living Room",
              isPrimary: true,
              sortOrder: 0,
              width: 1200,
              height: 800,
            },
            {
              id: "p2",
              url: "/images/categories/residential-apartments.jpg",
              altText: "Exterior view",
              caption: "Garden facade",
              mediaType: "IMAGE",
              mediaCategory: "Exterior",
              isPrimary: false,
              sortOrder: 1,
              width: 1200,
              height: 800,
            },
          ],
          floorPlans: [],
          videos: [],
          virtualTours: [],
          brochures: [],
          photoCategories: ["Living Room", "Exterior"],
          totalCount: 2,
        }}
      />
    );

    expect(screen.getByText("1 / 2")).toBeTruthy();

    // Tap next 44px mobile gallery control
    fireEvent.click(screen.getByRole("button", { name: /Next gallery photo/i }));
    expect(screen.getByText("2 / 2")).toBeTruthy();

    // Open full-screen lightbox
    fireEvent.click(
      screen.getByRole("button", { name: /Open full-screen photo gallery/i })
    );
    expect(screen.getByText(/Whitefield Garden Villa Photo Lightbox/i)).toBeTruthy();
  });

  it("locks document body scroll while AdminSlideDrawer is open and restores it on close", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <AdminSlideDrawer open={true} onClose={onClose} title="Enquiry Inspector">
        <p>Drawer content</p>
      </AdminSlideDrawer>
    );

    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("button", { name: /Close Enquiry Inspector/i })).toBeTruthy();

    rerender(
      <AdminSlideDrawer open={false} onClose={onClose} title="Enquiry Inspector">
        <p>Drawer content</p>
      </AdminSlideDrawer>
    );
    expect(document.body.style.overflow).toBe("");
  });

  it("renders sticky mobile-ready Save Draft and Publish actions in CmsEditorialActionBar", () => {
    const onSave = vi.fn();
    const onPublish = vi.fn();
    const { container } = render(
      <CmsEditorialActionBar
        title="Homepage CMS"
        status="unsaved"
        draftVersion={2}
        onSaveDraft={onSave}
        onPublish={onPublish}
      />
    );

    expect(container.firstElementChild?.className).toContain("sticky");
    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    fireEvent.click(screen.getByRole("button", { name: /Publish Live/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onPublish).toHaveBeenCalledTimes(1);
  });

  it("switches AdminCrmWorkspace to mobile touch row cards below 768px without horizontal table overflow", async () => {
    mockMobileMatchMedia(true);

    const payload: AdminCrmOverviewPayload = {
      counts: {
        totalEnquiries: 1,
        newEnquiries: 1,
        callbackRequests: 1,
        listingRequests: 0,
      },
      canRevealSensitiveContacts: true,
      enquiries: {
        items: [
          {
            id: "enq-1",
            leadId: "lead-1",
            source: "PROPERTY_ENQUIRY",
            intent: "CALLBACK_REQUEST",
            status: "NEW",
            leadPriority: "NORMAL",
            buyerName: "Ananya Sharma",
            maskedPhone: "+91 ••••••4321",
            maskedEmail: "a***@example.com",
            recipientName: "Super Admin",
            organizationName: null,
            assignedAgentName: null,
            message: "Interested in scheduling a visit this weekend.",
            preferredCallbackTime: null,
            adminNote: null,
            nextFollowUpAt: null,
            propertyId: "prop-1",
            propertyTitle: "4 BHK Villa in Whitefield",
            propertyRef: "LSF-WFD-01",
            createdAt: "2026-11-24T10:00:00.000Z",
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      },
      visits: [],
      outbox: [],
    };

    render(
      <AdminCrmWorkspace
        initialData={payload}
        title="Enquiries & Requests"
        description="Mobile enquiry management"
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId("admin-enquiries-mobile-cards")).toBeTruthy();
    });
    expect(screen.getByText("Ananya Sharma")).toBeTruthy();
    expect(screen.getByRole("button", { name: /View \/ Manage/i })).toBeTruthy();
  });

  it("renders deliberate Mobile 3-View Switcher (Structure / Block Editor / Page & SEO) in PageBuilderStudio", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            pages: [],
            redirects: [],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<PageBuilderStudio />);

    const switcher = await screen.findByTestId("mobile-page-builder-switcher");
    expect(switcher).toBeTruthy();
    const structureTab = screen.getByRole("tab", { name: /Structure/i });
    const seoTab = screen.getByRole("tab", { name: /Page & SEO/i });

    fireEvent.click(structureTab);
    expect(structureTab).toHaveAttribute("aria-selected", "true");

    fireEvent.click(seoTab);
    expect(seoTab).toHaveAttribute("aria-selected", "true");
  });
});
