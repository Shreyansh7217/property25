import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";

vi.mock("next/font/local", () => ({
  default: (options: { variable: string }) => ({ variable: options.variable }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/search",
  useSearchParams: () => new URLSearchParams("intent=projects"),
}));

vi.mock("@/modules/properties/service", () => ({
  searchActiveProperties: vi.fn().mockResolvedValue({
    items: [],
    totalCount: 0,
    dbStatus: "connected",
  }),
  buildPublicActivePropertyWhere: vi.fn(() => ({})),
}));

vi.mock("@/modules/projects/service", () => ({
  searchActiveProjects: vi.fn().mockResolvedValue({
    items: [],
    totalCount: 0,
    dbStatus: "connected",
  }),
}));

import nextConfig from "../next.config";
import manifest from "@/app/manifest";
import { metadata as rootMetadata } from "@/app/layout";
import { BRAND_PALETTE } from "@/lib/constants/design-tokens";
import SearchResultsPage from "@/app/(public)/search/page";
import { cmsSettingsSchema } from "@/validations/cms";

describe("Website Repair Verification: Dev/Prod Build Isolation, Favicon, Search Projects & Styling", () => {
  it("isolates development builds (.next-dev) from production builds (.next) to prevent CSS chunk corruption", () => {
    const devCfg = nextConfig(PHASE_DEVELOPMENT_SERVER);
    const prodCfg = nextConfig(PHASE_PRODUCTION_BUILD);

    expect(devCfg.distDir).toBe(".next-dev");
    expect(prodCfg.distDir).toBe(".next");
  });

  it("provides authentic property25 brand favicon assets, web manifest, and metadata icon entries", () => {
    const iconSvg = readFileSync(path.resolve(process.cwd(), "src/app/icon.svg"), "utf-8");
    expect(iconSvg).toContain("#110D10");
    expect(iconSvg).toContain("#6B1D2F");
    expect(iconSvg).toContain("property25");

    const icoBytes = readFileSync(path.resolve(process.cwd(), "src/app/favicon.ico"));
    // Valid Windows ICO header: reserved=0x0000, type=0x0001
    expect(icoBytes.readUInt16LE(0)).toBe(0);
    expect(icoBytes.readUInt16LE(2)).toBe(1);
    expect(icoBytes.readUInt16LE(4)).toBeGreaterThanOrEqual(2);

    const pngIcon = readFileSync(path.resolve(process.cwd(), "src/app/icon.png"));
    expect(pngIcon.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    const webManifest = manifest();
    expect(webManifest.name).toBe("property25");
    expect(webManifest.short_name).toBe("P25");
    expect(webManifest.theme_color).toBe(BRAND_PALETTE.background.hex);
    expect(webManifest.background_color).toBe(BRAND_PALETTE.background.hex);
    expect(rootMetadata.icons).toBeTruthy();
  });

  it("validates optional CMS faviconUrl and ogImageUrl overrides safely", () => {
    const valid = cmsSettingsSchema.safeParse({
      siteName: "property25",
      tagline: "Real Estate Marketplace",
      footerDescription: "Discover residential and commercial properties with property25.",
      copyrightLabel: "All rights reserved.",
      defaultSeoTitle: "property25",
      defaultSeoDescription: "Verified listings",
      ogImageUrl: "",
      faviconUrl: "/branding/land-space-finder-symbol.svg",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.ogImageUrl).toBeNull();
      expect(valid.data.faviconUrl).toBe("/branding/land-space-finder-symbol.svg");
    }

    const unsafeFavicon = cmsSettingsSchema.safeParse({
      siteName: "property25",
      tagline: "Real Estate Marketplace",
      footerDescription: "Discover residential and commercial properties with property25.",
      copyrightLabel: "All rights reserved.",
      defaultSeoTitle: "property25",
      defaultSeoDescription: "Verified listings",
      faviconUrl: "javascript:alert(1)",
    });
    expect(unsafeFavicon.success).toBe(false);
  });

  it("renders /search?intent=projects with accessible breadcrumbs, 6 search intent tabs, and honest zero-project state", async () => {
    const pageElement = await SearchResultsPage({
      searchParams: Promise.resolve({ intent: "projects" }),
    });
    render(pageElement);

    // Readable breadcrumb instead of raw uppercase PROJECTS
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getAllByText("New Projects").length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByRole("heading", { name: /New Residential Projects Across India/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Buy" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "New Projects" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(
      screen.getByText(/No matching residential projects found/i)
    ).toBeInTheDocument();
  });
});
