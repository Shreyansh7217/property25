import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BrandingStudio } from "@/components/admin/branding-studio";
import { CmsNavigationManager } from "@/components/admin/cms-navigation-manager";
import { CmsEditorialActionBar, CmsStatusPill } from "@/components/admin/cms-save-bar";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { FeatureManagementConsole } from "@/components/admin/feature-management-console";
import { MediaLibraryWorkspace } from "@/components/admin/media-library-workspace";
import { PageBuilderStudio } from "@/components/admin/page-builder-studio";
import { BRAND_ASSETS } from "@/lib/constants/brand";
import {
  FEATURE_REGISTRY_MAP,
  resolveFeatureKeyForAdminPath,
} from "@/modules/features/registry";
import type { FeatureManagementOverviewDto } from "@/modules/features/service";

describe("UI-07 — Super Admin Website Control Center, CMS, Page Builder, Media, Branding & Governance", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("maps /admin/website to active core admin_website_cms without unlocking future modules", () => {
    expect(resolveFeatureKeyForAdminPath("/admin/website")).toBe("admin_website_cms");
    expect(resolveFeatureKeyForAdminPath("/admin/website/pages")).toBe("admin_website_cms");
    expect(resolveFeatureKeyForAdminPath("/admin/website/branding")).toBe("admin_website_cms");
  });

  it("renders CmsEditorialActionBar & CmsStatusPill across all editorial lifecycle states", () => {
    const onSave = vi.fn();
    const onPublish = vi.fn();
    const { rerender } = render(
      <CmsEditorialActionBar
        title="Homepage Sections"
        status="unsaved"
        draftVersion={4}
        publishedVersion={3}
        onSaveDraft={onSave}
        onPublish={onPublish}
      />
    );

    expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Unsaved Changes");
    fireEvent.click(screen.getByRole("button", { name: /Save Draft \(v4\)/i }));
    fireEvent.click(screen.getByRole("button", { name: /Publish Live/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onPublish).toHaveBeenCalledTimes(1);

    rerender(<CmsStatusPill status="saving" />);
    expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Saving...");

    rerender(<CmsStatusPill status="published" publishedVersion={4} />);
    expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Published · v4");

    rerender(<CmsStatusPill status="failed" />);
    expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Save Failed");
  });

  it("blocks locked future-module URLs in CmsNavigationManager and saves valid drafts", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/admin/cms/navigation?placement=HEADER")) {
        return new Response(
          JSON.stringify({
            placement: "HEADER",
            version: 2,
            publishedVersion: 2,
            draftItems: {
              items: [
                { id: "buy", label: "Buy", href: "/search?intent=buy", enabled: true },
                { id: "rent", label: "Rent", href: "/search?intent=rent", enabled: true },
              ],
            },
          }),
          { status: 200 }
        );
      }
      if (url === "/api/admin/cms/navigation" && init?.method === "PUT") {
        return new Response(JSON.stringify({ version: 3 }), { status: 200 });
      }
      if (url === "/api/admin/cms/navigation/HEADER/publish" && init?.method === "POST") {
        return new Response(JSON.stringify({ version: 3 }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    render(<CmsNavigationManager />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("Buy")).toBeInTheDocument();
    });

    // Attempt to set a locked module path
    const hrefInputs = screen.getAllByPlaceholderText("/search?intent=buy");
    fireEvent.change(hrefInputs[0]!, { target: { value: "/dashboard/owner" } });
    expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Unsaved Changes");

    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Blocked locked-module URL/i);
    });
    expect(fetchSpy).not.toHaveBeenCalledWith(
      "/api/admin/cms/navigation",
      expect.objectContaining({ method: "PUT" })
    );

    // Fix URL to valid public search path and publish
    fireEvent.change(hrefInputs[0]!, { target: { value: "/search?intent=buy" } });
    fireEvent.click(screen.getByRole("button", { name: /Publish Live/i }));

    await waitFor(() => {
      expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Published · v3");
    });
  });

  it("supports Desktop/Tablet/Mobile viewport preview, SEO snippet preview, and Revision History drawer in PageBuilderStudio", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/admin/cms/pages?page=1")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "page_about",
                slug: "about",
                title: "About property25",
                status: "PUBLISHED",
                draftVersion: 3,
                publishedVersion: 2,
                updatedAt: "2026-11-24T00:00:00.000Z",
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url === "/api/admin/cms/pages/page_about") {
        return new Response(
          JSON.stringify({
            id: "page_about",
            slug: "about",
            title: "About property25",
            summary: "Trusted Indian real estate discovery marketplace.",
            seoTitle: "About Us | property25",
            seoDescription: "Discover how property25 structures verified listings across India.",
            canonicalUrl: null,
            noIndex: false,
            status: "PUBLISHED",
            draftVersion: 3,
            publishedVersion: 2,
            sections: [
              {
                key: "intro_text",
                type: "TEXT",
                heading: "Our Mission",
                sortOrder: 0,
                isEnabled: true,
                assetId: null,
                payload: { body: "Transparent property discovery across India." },
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes("/revisions")) {
        return new Response(
          JSON.stringify([
            {
              id: "rev_2",
              revisionNumber: 2,
              event: "PUBLISHED",
              createdAt: "2026-11-23T12:00:00.000Z",
            },
          ]),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    });

    render(<PageBuilderStudio />);

    await waitFor(() => {
      expect(screen.getByTestId("page-seo-snippet-preview")).toHaveTextContent(
        "About Us | property25"
      );
    });

    // Switch to Live Visual Preview and test responsive viewports
    fireEvent.click(screen.getByRole("button", { name: /Live Visual Preview/i }));
    expect(screen.getByTestId("page-builder-preview-frame")).toHaveAttribute(
      "data-viewport",
      "desktop"
    );

    fireEvent.click(screen.getByTestId("preview-viewport-tablet"));
    expect(screen.getByTestId("page-builder-preview-frame")).toHaveAttribute(
      "data-viewport",
      "tablet"
    );

    fireEvent.click(screen.getByTestId("preview-viewport-mobile"));
    expect(screen.getByTestId("page-builder-preview-frame")).toHaveAttribute(
      "data-viewport",
      "mobile"
    );

    // Open Revision History slide drawer and verify Escape-to-close + restore confirmation
    fireEvent.click(screen.getByRole("button", { name: /History \(1\)/i }));
    expect(screen.getByTestId("page-revisions-drawer")).toBeInTheDocument();
    expect(screen.getByText(/Version v2/i)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("page-revisions-drawer")).not.toBeInTheDocument();
    });
  });

  it("supports Grid/List switcher, Sort selector, and Escape-to-close Inspector Drawer in MediaLibraryWorkspace", async () => {
    const sampleAsset = {
      id: "asset_1",
      displayName: "Luxury Villa Exterior",
      originalName: "villa-exterior.jpg",
      publicUrl: "/images/hero/luxury-living-interior.jpg",
      type: "IMAGE",
      format: "jpg",
      mimeType: "image/jpeg",
      sizeBytes: 245000,
      width: 1600,
      height: 1066,
      altText: "",
      caption: null,
      description: null,
      purpose: "CMS_CONTENT_IMAGE",
      visibility: "PUBLIC",
      status: "AVAILABLE",
      provider: "LOCAL",
      isDemoAsset: false,
      usageCount: 2,
      folderId: null,
      tags: [],
      createdAt: "2026-11-24T00:00:00.000Z",
      updatedAt: "2026-11-24T00:00:00.000Z",
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("/api/media/assets?")) {
        return new Response(
          JSON.stringify({
            data: { items: [sampleAsset], totalCount: 1, totalPages: 1 },
          }),
          { status: 200 }
        );
      }
      if (url === "/api/media/assets/asset_1") {
        return new Response(JSON.stringify({ data: sampleAsset }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          data: {
            items: [],
            storageStatus: { modeLabel: "Local Storage", cloudinaryConfigured: false },
          },
        }),
        { status: 200 }
      );
    });

    render(<MediaLibraryWorkspace canPermanentDelete={true} />);

    await waitFor(() => {
      expect(screen.getByText("Luxury Villa Exterior")).toBeInTheDocument();
    });

    // Switch to List View and verify Missing alt text indicator
    fireEvent.click(screen.getByRole("button", { name: /List view/i }));
    expect(screen.getByText(/Missing alt text/i)).toBeInTheDocument();

    // Change sort option and confirm request parameter
    fireEvent.change(screen.getByLabelText(/Sort media assets/i), {
      target: { value: "size" },
    });
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("sortBy=size"),
        expect.anything()
      );
    });

    // Open Edit inspector drawer & close with Escape
    fireEvent.click(
      await screen.findByRole("button", { name: /Edit Luxury Villa Exterior/i })
    );
    expect(screen.getByTestId("media-inspector-drawer")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("media-inspector-drawer")).not.toBeInTheDocument();
    });
  });

  it("renders Mobile Header preview and tracks dirty state in BrandingStudio", () => {
    const config = {
      primaryLogoUrl: BRAND_ASSETS.primaryLogo,
      darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
      headerLogoUrl: BRAND_ASSETS.primaryLogo,
      footerLogoUrl: BRAND_ASSETS.primaryLogo,
      faviconUrl: BRAND_ASSETS.faviconSvg,
      appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
      ogShareImageUrl: BRAND_ASSETS.ogImage,
      defaultPropertyCoverUrl: BRAND_ASSETS.defaultPropertyCover,
    };

    render(
      <BrandingStudio
        initialPublished={config}
        initialDraft={config}
        initialVersion={2}
        initialPublishedVersion={2}
      />
    );

    expect(screen.getByTestId("branding-mobile-header-preview")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Restore Official Defaults/i }));
    expect(screen.getByTestId("cms-save-status-pill")).toHaveTextContent("Unsaved Changes");
  });

  it("supports Clear Filters and Escape-to-close governance confirmation modal in FeatureManagementConsole", async () => {
    const overview: FeatureManagementOverviewDto = {
      environment: "production",
      publicLaunchMode: true,
      summary: {
        total: 2,
        active: 1,
        locked: 1,
        readyToEnable: 1,
        inDevelopment: 0,
        protectedCore: 1,
      },
      features: [
        {
          ...FEATURE_REGISTRY_MAP.get("public_website_core")!,
          currentState: "ACTIVE",
          effectiveReadiness: "CORE_PROTECTED",
          isLocked: false,
          canEnable: false,
          canLock: false,
          canMarkReady: false,
          blockReason: "Core platform module cannot be locked.",
          lastUpdatedAt: null,
          lastUpdatedBy: null,
          lastUpdateReason: null,
          environment: "production",
        },
        {
          ...FEATURE_REGISTRY_MAP.get("owner_dashboard")!,
          currentState: "READY_TO_ENABLE",
          effectiveReadiness: "READY_TO_ENABLE",
          isLocked: true,
          canEnable: true,
          canLock: false,
          canMarkReady: false,
          blockReason: null,
          lastUpdatedAt: null,
          lastUpdatedBy: null,
          lastUpdateReason: null,
          environment: "production",
        },
      ],
      recentAuditLogs: [],
    };

    render(<FeatureManagementConsole initialOverview={overview} />);

    // Filter via search then clear
    const search = screen.getByPlaceholderText(
      /Search by module name, feature key, or description/i
    );
    fireEvent.change(search, { target: { value: "owner" } });
    expect(screen.queryByTestId("feature-row-public_website_core")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Clear Filters/i }));
    expect(screen.getByTestId("feature-row-public_website_core")).toBeInTheDocument();

    // Open governance confirmation modal and dismiss via Escape
    fireEvent.click(screen.getByRole("button", { name: /Enable Module/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("supports editorial article search and live SEO metadata preview in EditorialContentStudio", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            items: [
              {
                id: "art_1",
                contentType: "BLOG",
                slug: "rera-checklist-2026",
                title: "RERA Verification Checklist 2026",
                excerpt: "Essential legal checks before booking an apartment.",
                status: "PUBLISHED",
                isFeatured: false,
                isDemoContent: false,
                readingTimeMinutes: 6,
                categoryId: "cat_1",
                categoryName: "Buying Guides",
                categorySlug: "buying-guides",
                coverImageUrl: "/images/cities/mumbai.jpg",
                version: 2,
                publishedAt: "2026-11-24T00:00:00.000Z",
                updatedAt: "2026-11-24T00:00:00.000Z",
              },
            ],
            categories: [
              {
                id: "cat_1",
                contentType: "BLOG",
                name: "Buying Guides",
                slug: "buying-guides",
                description: null,
                displayOrder: 1,
                isVisible: true,
              },
            ],
            tags: [],
          },
        }),
        { status: 200 }
      )
    );

    render(<EditorialContentStudio />);

    await waitFor(() => {
      expect(screen.getByText("RERA Verification Checklist 2026")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Search editorial articles/i), {
      target: { value: "nonexistent" },
    });
    expect(screen.getByText(/No articles match your filter/i)).toBeInTheDocument();
  });
});
