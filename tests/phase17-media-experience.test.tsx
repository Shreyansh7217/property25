import * as React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clampPanOffset,
  classifyVideoSource,
  isSafeExternalMediaUrl,
  shouldUseUnoptimizedImage,
} from "@/lib/media/media-utils";
import { PropertyMediaShowcase } from "@/components/property/detail/property-media-showcase";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import type { PropertyDetailDto, PropertyDetailMediaItem } from "@/types/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/property/sample",
  useSearchParams: () => new URLSearchParams(),
}));

function makePhoto(idx: number, category = "Living Room"): PropertyDetailMediaItem {
  return {
    id: `photo-${idx}`,
    url: `/images/hero/luxury-living-interior.jpg?v=${idx}`,
    altText: `Property photo ${idx + 1}`,
    caption: `Architectural view ${idx + 1}`,
    mediaType: "IMAGE",
    mediaCategory: category,
    isPrimary: idx === 0,
    sortOrder: idx,
  };
}

describe("Phase 17 — World-Class Property Media Experience, Fullscreen Viewer & Interactive Floor Plans", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("validates image optimization rules, safe video/tour URL classification, and zoom pan clamping", () => {
    // Public local & configured CDN images optimize to AVIF/WebP; protected API routes stay unoptimized
    expect(shouldUseUnoptimizedImage("/images/hero/luxury-living-interior.jpg")).toBe(false);
    expect(shouldUseUnoptimizedImage("https://res.cloudinary.com/demo/image/upload/a.jpg")).toBe(false);
    expect(shouldUseUnoptimizedImage("/api/property-media/media-123")).toBe(true);
    expect(shouldUseUnoptimizedImage("javascript:alert(1)")).toBe(true);

    // Safe URL validation
    expect(isSafeExternalMediaUrl("https://my.matterport.com/show/?m=abc")).toBe(true);
    expect(isSafeExternalMediaUrl("/images/floorplan.png")).toBe(true);
    expect(isSafeExternalMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalMediaUrl("//evil.example.com/x.mp4")).toBe(false);

    // Video classification
    expect(classifyVideoSource("/api/property-media/vid-1").kind).toBe("native");
    expect(classifyVideoSource("https://res.cloudinary.com/demo/video/upload/tour.mp4").kind).toBe("native");
    const yt = classifyVideoSource("https://youtu.be/dQw4w9WgXcQ");
    expect(yt.kind).toBe("youtube");
    expect(yt.youtubeId).toBe("dQw4w9WgXcQ");
    expect(classifyVideoSource("https://vimeo.com/123456789").kind).toBe("vimeo");
    expect(classifyVideoSource("javascript:alert(1)").kind).toBe("invalid");

    // Pan clamping bounds
    expect(clampPanOffset(500, -500, 1, 1000, 600)).toEqual({ x: 0, y: 0 });
    expect(clampPanOffset(900, -900, 2, 1000, 600)).toEqual({ x: 500, y: -300 });
  });

  it("opens clicked supporting photograph at exact index, supports keyboard/zoom/grid modes, and handles 50-photo collections cleanly", () => {
    const fiftyPhotos: PropertyDetailMediaItem[] = Array.from({ length: 50 }, (_, idx) =>
      makePhoto(idx, idx % 3 === 0 ? "Living Room" : idx % 3 === 1 ? "Exterior" : "Bedroom")
    );

    render(
      <PropertyMediaShowcase
        title="Horizon Sky Residences"
        mediaPolicy={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy}
        categorizedMedia={{
          photos: fiftyPhotos,
          floorPlans: [],
          videos: [],
          virtualTours: [],
          brochures: [],
          photoCategories: ["Living Room", "Exterior", "Bedroom"],
          totalCount: 50,
        }}
      />
    );

    // Click 3rd photograph in mosaic -> MUST open lightbox directly at 3 / 50
    fireEvent.click(screen.getByRole("button", { name: /View photo 3 of 50/i }));
    expect(screen.getByTestId("property-photo-lightbox")).toBeInTheDocument();
    expect(screen.getByTestId("lightbox-photo-counter")).toHaveTextContent("3 / 50");

    // Keyboard ArrowRight advances to 4 / 50; ArrowLeft goes back to 3 / 50
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByTestId("lightbox-photo-counter")).toHaveTextContent("4 / 50");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByTestId("lightbox-photo-counter")).toHaveTextContent("3 / 50");

    // Zoom in -> 175% -> 250% -> Reset -> 100%
    fireEvent.click(screen.getByRole("button", { name: /Zoom in on photo/i }));
    expect(screen.getByTestId("gallery-zoom-stage")).toHaveAttribute("data-zoom", "1.75");
    fireEvent.click(screen.getByRole("button", { name: /Zoom in on photo/i }));
    expect(screen.getByTestId("gallery-zoom-stage")).toHaveAttribute("data-zoom", "2.5");
    fireEvent.click(screen.getByRole("button", { name: /Reset photo zoom/i }));
    expect(screen.getByTestId("gallery-zoom-stage")).toHaveAttribute("data-zoom", "1");

    // Switch to Complete Photo Grid mode and jump to photo #10
    fireEvent.click(screen.getByRole("button", { name: /All Photos/i }));
    expect(screen.getByTestId("lightbox-photo-grid")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Inspect photo 10 of 50/i }));
    expect(screen.getByTestId("lightbox-photo-counter")).toHaveTextContent("10 / 50");

    // Close viewer
    fireEvent.click(screen.getByRole("button", { name: /Close photo viewer/i }));
    expect(screen.queryByTestId("property-photo-lightbox")).not.toBeInTheDocument();

    // Clicking "View all 50 photos" opens directly in Complete Photo Grid mode for 4+ photos
    fireEvent.click(screen.getByTestId("view-all-photos-button"));
    expect(screen.getByTestId("lightbox-photo-grid")).toBeInTheDocument();
  });

  it("handles broken image error recovery without stalling navigation, and hides arrows on single-image galleries", () => {
    const { rerender } = render(
      <PropertyMediaShowcase
        title="Broken Media Resilience Test"
        mediaPolicy={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy}
        categorizedMedia={{
          photos: [makePhoto(0), makePhoto(1)],
          floorPlans: [],
          videos: [],
          virtualTours: [],
          brochures: [],
          photoCategories: ["Living Room"],
          totalCount: 2,
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Open full-screen photo gallery/i }));
    const stageImg = screen.getByTestId("gallery-zoom-stage").querySelector("img");
    expect(stageImg).not.toBeNull();
    fireEvent.error(stageImg!);

    // Shows actionable Retry + Next Photo recovery without crashing
    const errorBox = screen.getByTestId("gallery-image-error-state");
    expect(errorBox).toBeInTheDocument();
    expect(within(errorBox).getByRole("button", { name: /Retry Image/i })).toBeInTheDocument();
    fireEvent.click(within(errorBox).getByRole("button", { name: /Next Photo/i }));
    expect(screen.getByTestId("lightbox-photo-counter")).toHaveTextContent("2 / 2");
    fireEvent.click(screen.getByRole("button", { name: /Close photo viewer/i }));

    // Single-image gallery hides Prev/Next arrows inside lightbox
    rerender(
      <PropertyMediaShowcase
        title="Single Photo Studio"
        mediaPolicy={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy}
        categorizedMedia={{
          photos: [makePhoto(0)],
          floorPlans: [],
          videos: [],
          virtualTours: [],
          brochures: [],
          photoCategories: [],
          totalCount: 1,
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Open full-screen photo gallery/i }));
    expect(screen.getByTestId("lightbox-photo-counter")).toHaveTextContent("1 / 1");
    expect(screen.queryByRole("button", { name: /Next photo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Previous photo/i })).not.toBeInTheDocument();
  });

  it("supports fullscreen Floor Plan Viewer zoom & layout switching, click-to-load Video error recovery, and authorized Virtual Tours", () => {
    render(
      <PropertyMediaShowcase
        title="Emerald Bay Tower"
        mediaPolicy={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy}
        categorizedMedia={{
          photos: [makePhoto(0)],
          floorPlans: [
            {
              id: "fp-1",
              url: "/images/categories/residential-apartments.jpg",
              altText: "3 BHK Plan",
              caption: "Tower A",
              mediaType: "FLOOR_PLAN",
              floorPlanTitle: "3 BHK Corner",
              floorPlanAreaSqft: 1650,
              isPrimary: false,
              sortOrder: 0,
            },
            {
              id: "fp-2",
              url: "/images/hero/luxury-living-interior.jpg",
              altText: "4 BHK Plan",
              caption: "Tower B",
              mediaType: "FLOOR_PLAN",
              floorPlanTitle: "4 BHK Penthouse",
              floorPlanAreaSqft: 2450,
              isPrimary: false,
              sortOrder: 1,
            },
          ],
          videos: [
            {
              id: "vid-1",
              url: "https://res.cloudinary.com/demo/video/upload/property-walkthrough.mp4",
              altText: "Walkthrough",
              caption: "Living & Balcony Walkthrough",
              mediaType: "VIDEO",
              isPrimary: false,
              sortOrder: 0,
            },
          ],
          virtualTours: [
            {
              id: "vt-1",
              url: "https://my.matterport.com/show/?m=sample360",
              altText: "360 Tour",
              caption: "Full 360° Residence Walkthrough",
              mediaType: "VIRTUAL_TOUR",
              isPrimary: false,
              sortOrder: 0,
            },
          ],
          brochures: [],
          photoCategories: [],
          totalCount: 5,
        }}
      />
    );

    // 1. Floor Plans tab -> Open Fullscreen Floor Plan Viewer -> Zoom -> Switch layout
    fireEvent.click(screen.getByRole("tab", { name: /Floor Plans \(2\)/i }));
    fireEvent.click(screen.getByRole("button", { name: /Inspect 3 BHK Corner fullscreen/i }));
    expect(screen.getByTestId("property-floor-plan-viewer")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Zoom in floor plan/i }));
    expect(screen.getByTestId("gallery-zoom-stage")).toHaveAttribute("data-zoom", "1.75");
    fireEvent.click(screen.getByRole("tab", { name: /4 BHK Penthouse/i }));
    expect(screen.getByText(/Layout 2 of 2/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close floor plan viewer/i }));

    // 2. Videos tab -> Poster-first click-to-load -> error recovery
    fireEvent.click(screen.getByRole("tab", { name: /Videos \(1\)/i }));
    expect(screen.getByTestId("property-video-player")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Play Living & Balcony Walkthrough/i }));
    const videoEl = screen.getByLabelText(/Living & Balcony Walkthrough/i);
    expect(videoEl.tagName).toBe("VIDEO");
    fireEvent.error(videoEl);
    expect(screen.getByTestId("video-playback-error")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry Video/i })).toBeInTheDocument();

    // 3. 360° Virtual Tour tab
    fireEvent.click(screen.getByRole("tab", { name: /360° Tour \(1\)/i }));
    expect(screen.getByTestId("property-virtual-tour")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Launch 360° Tour/i })).toHaveAttribute(
      "href",
      "https://my.matterport.com/show/?m=sample360"
    );
  });

  it("synchronizes Wishlist Save state seamlessly between Fullscreen Lightbox and PropertyDetailHero", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ saved: true }), { status: 200 })
      )
    );

    const prop: PropertyDetailDto = {
      id: "sync-prop-1",
      slug: "sync-property-worli",
      referenceCode: "P25-SYNC-1",
      title: "Worli Sea-View Penthouse",
      description: "Synchronized save test listing.",
      status: "ACTIVE",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      categoryName: "Residential",
      propertyType: "APARTMENT",
      propertyTypeName: "Apartment",
      listingPurposeCode: "BUY",
      price: 95_000_000,
      pricePerSqft: 45_000,
      isPriceNegotiable: false,
      bedrooms: 3,
      bathrooms: 3,
      carpetAreaSqft: 2100,
      possessionStatus: "READY_TO_MOVE",
      isVerified: true,
      isFeatured: false,
      isExclusive: false,
      publishedAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      isPreviewMode: false,
      isDemoPreview: false,
      requiresPhoneVerification: false,
      listerName: "Test Owner",
      listerType: "OWNER",
      location: {
        city: "Mumbai",
        state: "Maharashtra",
        locality: "Worli",
        hasCoordinates: false,
      },
      project: null,
      media: [makePhoto(0)],
      categorizedMedia: {
        photos: [makePhoto(0), makePhoto(1)],
        floorPlans: [],
        videos: [],
        virtualTours: [],
        brochures: [],
        photoCategories: ["Living Room"],
        totalCount: 2,
      },
      highlights: [],
      dynamicAttributeSections: [],
      amenities: [],
      advertiser: {
        roleType: "OWNER",
        roleLabel: "Property Owner",
        displayName: "Test Owner",
        isBusinessVerified: true,
        isOrganizationVerified: false,
        activeListingsCount: 1,
      },
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Worli Sea-View Penthouse" }],
      initialIsSaved: false,
    };

    render(
      <PropertyDetailView
        property={prop}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    // Open lightbox and click Save inside lightbox
    fireEvent.click(screen.getByRole("button", { name: /Open full-screen photo gallery/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Save property$/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/account/saved-properties",
        expect.objectContaining({ method: "POST" })
      );
    });

    // Close lightbox -> Hero Save button is now synchronized as "Saved" (aria-pressed="true")
    fireEvent.click(screen.getByRole("button", { name: /Close photo viewer/i }));
    const heroSaveBtn = screen.getByRole("button", { name: /^Saved$/i });
    expect(heroSaveBtn).toHaveAttribute("aria-pressed", "true");
  });
});
