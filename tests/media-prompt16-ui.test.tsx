// @vitest-environment jsdom
import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import {
  OptimizedMediaImage,
  OptimizedVideoPlayer,
  SafePdfPreview,
} from "@/components/media/optimized-media";
import { MediaDetailInspector } from "@/components/media/media-detail-inspector";
import { GlobalMediaPicker } from "@/components/media/global-media-picker";
import { BrandingStudio } from "@/components/admin/branding-studio";
import { MediaSettingsConsole } from "@/components/admin/media-settings-console";
import type { MediaAssetDto, MediaFolderDto, MediaTagDto } from "@/components/media/media-types";

const sampleAsset: MediaAssetDto = {
  id: "asset_demo_mumbai_1",
  type: "IMAGE",
  provider: "SYSTEM_STATIC",
  storageKey: "system-static:city-mumbai",
  publicUrl: "/images/cities/mumbai.jpg",
  thumbnailUrl: "/images/cities/mumbai.jpg",
  originalName: "mumbai.jpg",
  displayName: "Mumbai Coastal Skyline",
  mimeType: "image/jpeg",
  format: "jpg",
  sizeBytes: 184320,
  width: 1600,
  height: 1000,
  durationSec: null,
  altText: "Mumbai Sea Link and coastal skyline at golden hour",
  caption: "Mumbai Metropolitan Region",
  description: "Curated city banner for Mumbai property search.",
  purpose: "CITY_IMAGE",
  visibility: "PUBLIC",
  status: "AVAILABLE",
  folderId: "folder_cities",
  folder: { id: "folder_cities", name: "City Images", slug: "city-images" },
  uploadedById: null,
  uploadedByName: "System Seed",
  ownerUserId: null,
  agencyId: null,
  isDemoAsset: true,
  licenseSource: "BhumiSetu First-Party Curated Architectural Imagery",
  transformations: {
    aspectRatio: "16:9",
    focalX: 50,
    focalY: 40,
    rotateDeg: 0,
  },
  tags: [{ id: "tag_1", name: "Mumbai", slug: "mumbai" }],
  usageCount: 2,
  archivedAt: null,
  references: [
    {
      id: "ref_1",
      source: "DIRECT_FK",
      entityType: "CMS_SECTION",
      entityId: "sec_1",
      fieldKey: "imageUrl",
      label: "Homepage City Showcase",
      href: "/",
      isPublished: true,
    },
    {
      id: "ref_2",
      source: "DIRECT_FK",
      entityType: "EDITORIAL_ARTICLE_COVER",
      entityId: "blog_1",
      fieldKey: "coverImageUrl",
      label: "Mumbai Stamp Duty Guide",
      href: "/blog/mumbai-stamp-duty-guide",
      isPublished: true,
    },
  ],
  hasRetainedRevisionDependency: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const sampleFolders: MediaFolderDto[] = [
  {
    id: "folder_cities",
    name: "City Images",
    slug: "city-images",
    scope: "GLOBAL_CMS",
    parentId: null,
    description: "Curated city photography",
    isSystem: true,
    assetCount: 12,
  },
];

const sampleTags: MediaTagDto[] = [
  { id: "tag_1", name: "Mumbai", slug: "mumbai" },
  { id: "tag_2", name: "Luxury", slug: "luxury" },
];

describe("Super Prompt 16 — Media UI Components & Studios", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders OptimizedMediaImage, lazy-loads OptimizedVideoPlayer on click, and renders SafePdfPreview actions", () => {
    const { unmount } = render(
      <div>
        <OptimizedMediaImage
          src="/images/cities/mumbai.jpg"
          alt="Mumbai Skyline"
          variant="propertyCard"
          transformations={{ aspectRatio: "16:9", focalX: 40, focalY: 60, rotateDeg: 0 }}
        />
        <OptimizedVideoPlayer
          src="/api/media/file/sample_video_1"
          title="3 BHK Walkthrough Video"
        />
        <SafePdfPreview
          url="/images/documents/demo-floor-plan-3bhk.pdf"
          title="3 BHK Architectural Floor Plan"
          sizeLabel="4.0 KB"
          isDemoDocument={true}
        />
      </div>
    );

    expect(screen.getByAltText("Mumbai Skyline")).toBeTruthy();

    // Video should not mount <video> element until user clicks the lazy trigger button
    const videoTrigger = screen.getByRole("button", {
      name: /Play video: 3 BHK Walkthrough Video/i,
    });
    expect(videoTrigger).toBeTruthy();
    fireEvent.click(videoTrigger);
    expect(document.querySelector("video")).toBeTruthy();

    // PDF preview card shows Preview PDF & Download controls
    expect(screen.getByText("3 BHK Architectural Floor Plan")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Preview PDF/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Download/i })).toBeTruthy();
    unmount();
  });

  it("renders MediaDetailInspector with non-destructive aspect ratio controls, reference list, and revision retention protection", async () => {
    global.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: {
            ...sampleAsset,
          },
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const onUpdated = vi.fn();

    render(
      <MediaDetailInspector
        asset={sampleAsset}
        folders={sampleFolders}
        allTags={sampleTags}
        canPermanentDelete={true}
        onAssetUpdated={onUpdated}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Homepage City Showcase")).toBeTruthy();
    });
    expect(screen.getByText("Mumbai Stamp Duty Guide")).toBeTruthy();
    expect(
      screen.getByText(/Retained CMS published snapshots reference this asset/i)
    ).toBeTruthy();

    // Delete Permanently button is hidden for SYSTEM_STATIC / demo assets
    expect(screen.queryByRole("button", { name: /Delete Permanently/i })).toBeNull();
  });

  it("loads GlobalMediaPicker library items and returns selected asset on confirmation", async () => {
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/media/assets")) {
        return new Response(
          JSON.stringify({ data: { items: [sampleAsset] } }),
          { status: 200 }
        );
      }
      if (url.includes("/api/media/folders")) {
        return new Response(
          JSON.stringify({ data: { items: sampleFolders } }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }) as unknown as typeof fetch;

    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <GlobalMediaPicker
        open={true}
        onClose={onClose}
        selectionMode="single-image"
        onSelect={onSelect}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Mumbai Coastal Skyline")).toBeTruthy();
    });

    fireEvent.click(screen.getByText("Mumbai Coastal Skyline"));
    const confirmBtn = screen.getByRole("button", { name: /Confirm Selection/i });
    expect((confirmBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(confirmBtn);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]?.[0]?.id).toBe("asset_demo_mumbai_1");
  });

  it("renders BrandingStudio and MediaSettingsConsole with provider health and operational settings", () => {
    const sampleBranding = {
      primaryLogoAssetId: null,
      primaryLogoUrl: "/branding/land-space-finder-logo.svg",
      darkLogoAssetId: null,
      darkLogoUrl: "/branding/land-space-finder-logo-white.svg",
      headerLogoAssetId: null,
      headerLogoUrl: "/branding/land-space-finder-logo.svg",
      footerLogoAssetId: null,
      footerLogoUrl: "/branding/land-space-finder-logo.svg",
      faviconAssetId: null,
      faviconUrl: "/icon.svg?v=lsf2",
      appleTouchIconAssetId: null,
      appleTouchIconUrl: "/apple-icon.png?v=lsf2",
      ogShareImageAssetId: null,
      ogShareImageUrl: "/branding/land-space-finder-og.png",
      defaultPropertyCoverUrl: "/images/categories/residential-apartments.jpg",
      defaultAvatarUrl: null,
    };

    render(
      <div>
        <BrandingStudio
          initialPublished={sampleBranding}
          initialDraft={sampleBranding}
          initialVersion={1}
          initialPublishedVersion={1}
        />
        <MediaSettingsConsole
          initialSettings={{
            allowedImageMimes: ["image/jpeg", "image/png", "image/webp"],
            allowedVideoMimes: ["video/mp4", "video/webm"],
            allowedDocMimes: ["application/pdf"],
            maxImageSizeMb: 8,
            maxVideoSizeMb: 50,
            maxDocSizeMb: 10,
            defaultImageQuality: 82,
            thumbnailWidthPx: 400,
            cardWidthPx: 800,
            galleryWidthPx: 1600,
            heroWidthPx: 1920,
            maxConcurrentUploads: 3,
            orphanRetentionDays: 30,
            userUploadQuotaMb: 500,
            agencyUploadQuotaMb: 2048,
            uploadGuidanceText: "Upload sharp photographs.",
          }}
          storageStatus={{
            available: true,
            provider: "LOCAL_DEV",
            modeLabel: "Persistent Local Development Storage + PostgreSQL",
            cloudinaryConfigured: false,
            environmentLabel: "development",
            reason: null,
          }}
          canEditSettings={true}
        />
      </div>
    );

    expect(screen.getByText(/Primary Horizontal Logo/i)).toBeTruthy();
    expect(screen.getByText(/Website Favicon \(Browser Tab Icon\)/i)).toBeTruthy();
    expect(
      screen.getByText(/Media Storage, Optimization & Retention Settings/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/Persistent Local Development Storage \+ PostgreSQL/i)
    ).toBeTruthy();
  });
});
