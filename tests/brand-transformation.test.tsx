import * as React from "react";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({
  default: (options: { variable: string }) => ({ variable: options.variable }),
}));

import manifest from "@/app/manifest";
import { metadata as rootMetadata } from "@/app/layout";
import { BrandLogo, BrandSymbol, BrandWordmark } from "@/components/brand/brand-logo";
import { BrandingStudio } from "@/components/admin/branding-studio";
import { SiteFooter } from "@/components/layout/site-footer";
import { BRAND_ASSETS, BRAND_MONOGRAM, BRAND_NAME } from "@/lib/constants/brand";
import { renderBrandedEmailHtml } from "@/modules/auth/email";
import { renderBrandedNotificationEmail } from "@/modules/notifications/event-registry";
import { buildOrganizationAndWebSiteJsonLd } from "@/modules/seo/structured-data";
import { DEFAULT_SEO_GLOBAL_CONFIG } from "@/validations/seo";

const ROOT = process.cwd();

describe("Complete Brand Transformation: BhumiSetu -> property25", () => {
  it("Test B — verifies every required property25 SVG, PNG, ICO, Apple Touch Icon, and Open Graph asset exists and is valid", () => {
    const svgFiles = [
      "public/branding/land-space-finder-logo.svg",
      "public/branding/land-space-finder-logo-white.svg",
      "public/branding/land-space-finder-logo-monochrome.svg",
      "public/branding/land-space-finder-symbol.svg",
      "public/branding/land-space-finder-symbol-white.svg",
      "public/branding/land-space-finder-symbol-monochrome.svg",
      "public/branding/land-space-finder-favicon.svg",
      "src/app/icon.svg",
    ];
    for (const rel of svgFiles) {
      const full = path.resolve(ROOT, rel);
      expect(existsSync(full), `Missing SVG asset: ${rel}`).toBe(true);
      const raw = readFileSync(full, "utf8");
      expect(raw).toContain("<svg");
      expect(raw).toContain("viewBox=");
      expect(raw.toLowerCase()).not.toContain("bhumisetu");
      expect(raw.toLowerCase()).not.toContain("<script");
    }

    const pngFiles = [
      "public/branding/favicon-16x16.png",
      "public/branding/favicon-32x32.png",
      "public/branding/icon-192x192.png",
      "public/branding/icon-512x512.png",
      "public/branding/land-space-finder-og.png",
      "public/apple-touch-icon.png",
      "src/app/apple-icon.png",
      "src/app/icon.png",
    ];
    for (const rel of pngFiles) {
      const full = path.resolve(ROOT, rel);
      expect(existsSync(full), `Missing PNG asset: ${rel}`).toBe(true);
      const buf = readFileSync(full);
      expect(buf.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      expect(buf.length).toBeGreaterThan(200);
    }

    for (const rel of ["public/favicon.ico", "src/app/favicon.ico"]) {
      const full = path.resolve(ROOT, rel);
      expect(existsSync(full), `Missing ICO asset: ${rel}`).toBe(true);
      const buf = readFileSync(full);
      expect(buf.readUInt16LE(0)).toBe(0);
      expect(buf.readUInt16LE(2)).toBe(1);
      expect(buf.readUInt16LE(4)).toBeGreaterThanOrEqual(3);
    }

    // Legacy brand SVG should no longer exist in public/images/brand
    expect(existsSync(path.resolve(ROOT, "public/images/brand/bhumisetu-icon.svg"))).toBe(false);
  });

  it("Test B — renders BrandLogo across header, footer, admin-sidebar, admin-login, dark, and icon-only variants with zero old branding", () => {
    const { container } = render(
      <div>
        <BrandLogo variant="header" />
        <BrandLogo variant="footer" subtitle="Real Estate Marketplace" />
        <BrandLogo variant="admin-sidebar" />
        <BrandLogo variant="admin-sidebar" compact />
        <BrandLogo variant="admin-login" />
        <BrandLogo variant="dark" />
        <BrandLogo variant="icon-only" />
        <BrandSymbol framed />
        <BrandWordmark />
      </div>
    );

    expect(container.textContent).toContain("property25");
    expect(container.textContent).toContain("Admin Console");
    expect(container.textContent?.toLowerCase()).not.toContain("bhumisetu");
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(8);
  });

  it("Test C — renders Footer & BrandingStudio with property25 defaults and Restore Official Defaults action", () => {
    render(
      <>
        <SiteFooter />
        <BrandingStudio
          initialPublished={{
            primaryLogoUrl: BRAND_ASSETS.primaryLogo,
            darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
            headerLogoUrl: BRAND_ASSETS.primaryLogo,
            footerLogoUrl: BRAND_ASSETS.primaryLogo,
            faviconUrl: BRAND_ASSETS.faviconSvg,
            appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
            ogShareImageUrl: BRAND_ASSETS.ogImage,
            defaultPropertyCoverUrl: BRAND_ASSETS.defaultPropertyCover,
          }}
          initialDraft={{
            primaryLogoUrl: BRAND_ASSETS.primaryLogo,
            darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
            headerLogoUrl: BRAND_ASSETS.primaryLogo,
            footerLogoUrl: BRAND_ASSETS.primaryLogo,
            faviconUrl: BRAND_ASSETS.faviconSvg,
            appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
            ogShareImageUrl: BRAND_ASSETS.ogImage,
            defaultPropertyCoverUrl: BRAND_ASSETS.defaultPropertyCover,
          }}
          initialVersion={2}
          initialPublishedVersion={2}
        />
      </>
    );

    expect(screen.getByText(/About property25/i)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`© ${new Date().getFullYear()} property25\\. All rights reserved\\.`, "i"))
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Restore Official Defaults/i }));
    expect(screen.getByText(/Loaded official property25 default logos/i)).toBeInTheDocument();
  });

  it("Test D — verifies SEO global config, Root Metadata, Web Manifest, and Organization JSON-LD use property25 with zero fabricated details", () => {
    expect(DEFAULT_SEO_GLOBAL_CONFIG.siteName).toBe(BRAND_NAME);
    expect(DEFAULT_SEO_GLOBAL_CONFIG.defaultOgImageUrl).toBe(BRAND_ASSETS.ogImage);
    expect(DEFAULT_SEO_GLOBAL_CONFIG.organizationLegalName).toBe(BRAND_NAME);
    expect(DEFAULT_SEO_GLOBAL_CONFIG.propertyTitleTemplate).toContain("property25");
    expect(DEFAULT_SEO_GLOBAL_CONFIG.propertyTitleTemplate.toLowerCase()).not.toContain("bhumisetu");

    const m = manifest();
    expect(m.name).toBe(BRAND_NAME);
    expect(m.short_name).toBe(BRAND_MONOGRAM);

    const orgJsonLd = buildOrganizationAndWebSiteJsonLd(
      DEFAULT_SEO_GLOBAL_CONFIG,
      "http://localhost:3000"
    );
    const serialized = JSON.stringify(orgJsonLd);
    expect(serialized).toContain("property25");
    expect(serialized.toLowerCase()).not.toContain("bhumisetu");
    expect(serialized).not.toContain("Pvt. Ltd.");
    expect(rootMetadata.openGraph?.siteName).toBe(BRAND_NAME);
  });

  it("Test E — verifies Auth & Notification HTML email templates render with property25 branding and zero old brand references", () => {
    const authHtml = renderBrandedEmailHtml({
      heading: "Verify your email address",
      bodyHtml: "<p>Welcome to property25.</p>",
      actionLabel: "Verify Account",
      actionUrl: "http://localhost:3000/verify-email?token=demo",
      baseUrl: "http://localhost:3000",
    });
    expect(authHtml).toContain("property<span");
    expect(authHtml).toContain(">25</span>");
    expect(authHtml).toContain("/branding/icon-192x192.png");
    expect(authHtml.toLowerCase()).not.toContain("land space");
    expect(authHtml.toLowerCase()).not.toContain("finder");
    expect(authHtml.toLowerCase()).not.toContain("bhumisetu");

    const notif = renderBrandedNotificationEmail({
      subjectTemplate: "New Enquiry on {{propertyTitle}} | property25",
      headingTemplate: "Enquiry received for {{propertyTitle}}",
      bodyTemplate: "A prospective buyer enquired about {{propertyTitle}}.",
      variables: { propertyTitle: "3 BHK Residence in Gurugram" },
    });
    expect(notif.subject).toContain("property25");
    expect(notif.html).toContain("property25");
    expect(notif.html).toContain("/branding/icon-192x192.png");
    expect(notif.html.toLowerCase()).not.toContain("bhumisetu");
    expect(notif.text.toLowerCase()).not.toContain("bhumisetu");
  });
});
