import * as React from "react";
import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BrandLogo, BrandSymbol } from "@/components/brand/brand-logo";
import {
  ArchitecturalCtaBand,
  ArchitecturalEyebrow,
  ArchitecturalMetricStrip,
  ArchitecturalSection,
  EditorialSplitPanel,
} from "@/components/brand/architectural-primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PriceDisplay } from "@/components/property/price-display";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyMediaShowcase } from "@/components/property/detail/property-media-showcase";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import type { PropertySummary } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const sampleProperty: PropertySummary = {
  id: "prop-ui09-1",
  slug: "4-bhk-architectural-residence-worli",
  referenceCode: "LSF-2026-901",
  title: "4 BHK Architectural Sky Residence with Terrace",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment / Flat",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 85_000_000,
  pricePerSqft: 34_000,
  isPriceNegotiable: true,
  bedrooms: 4,
  bathrooms: 4,
  carpetAreaSqft: 2500,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 28,
  totalFloors: 45,
  coveredParkingCount: 2,
  openParkingCount: 0,
  reraRegistrationNo: "P51900012345",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-11-20T09:00:00Z",
  location: {
    id: "loc-worli",
    slug: "worli-mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    locality: "Worli",
  },
  media: [
    {
      id: "m-1",
      url: "/images/categories/residential-apartments.jpg",
      altText: "Worli residence exterior",
      isPrimary: true,
    },
  ],
  amenities: [
    { code: "LIFT", name: "High-Speed Lift" },
    { code: "CLUB", name: "Clubhouse" },
    { code: "POOL", name: "Infinity Pool" },
  ],
  listerName: "Avenue Realty Partners",
  listerType: "BROKER",
};

describe("UI-09 — Architectural Clarity Design System & Component Integrity", () => {
  it("defines centralized Architectural Clarity tokens in globals.css and tailwind.config.ts", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/styles/globals.css"), "utf8");
    const tw = fs.readFileSync(path.join(process.cwd(), "tailwind.config.ts"), "utf8");

    expect(css).toContain("--surface-warm:");
    expect(css).toContain("--ink-slate:");
    expect(css).toContain("--info:");
    expect(css).toContain("--motion-fast:");
    expect(css).toContain(".lsf-hero-display");
    expect(css).toContain(".lsf-price-figure");
    expect(css).toContain(".lsf-kpi-number");
    expect(css).toContain(".lsf-section-warm");
    expect(css).toContain(".lsf-eyebrow-rule");
    expect(css).toContain(".lsf-prose");
    expect(css).toContain("overflow-x: clip");

    expect(tw).toContain('warm: "hsl(var(--surface-warm))"');
    expect(tw).toContain('"ink-slate": "hsl(var(--ink-slate))"');
    expect(tw).toContain("architectural:");
  });

  it("supports accessible loading state, disabled behavior, and semantic variants on Button, Badge & Input", () => {
    render(
      <div>
        <Button variant="accent" isLoading loadingText="Publishing...">
          Publish
        </Button>
        <Button variant="warm">Warm Action</Button>
        <Badge variant="info">New Launch</Badge>
        <Badge variant="warm">Curated</Badge>
        <Input aria-label="Property Title" aria-invalid="true" />
      </div>
    );

    const loadingBtn = screen.getByRole("button", { name: /Publishing\.\.\./i });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Warm Action" })).toBeEnabled();
    expect(screen.getByText("New Launch")).toBeInTheDocument();
    expect(screen.getByText("Curated")).toBeInTheDocument();
    expect(screen.getByLabelText("Property Title")).toHaveAttribute("aria-invalid", "true");
  });

  it("renders BrandLogo and BrandSymbol cleanly across header, dark, admin, and monochrome lockups", () => {
    render(
      <div>
        <BrandLogo variant="header" />
        <BrandLogo variant="dark" />
        <BrandLogo variant="admin-sidebar" />
        <BrandSymbol framed alt="Framed property25 Mark" />
      </div>
    );

    expect(screen.getAllByText("25").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole("img", { name: "Framed property25 Mark" })).toBeInTheDocument();
  });

  it("renders PriceDisplay with tabular INR formatting and per-sq.ft. clarity", () => {
    const { container } = render(
      <PriceDisplay
        amountInr={85_000_000}
        pricePerSqft={34_000}
        isNegotiable
        size="lg"
      />
    );

    expect(screen.getByText(/₹8\.5 Cr/)).toBeInTheDocument();
    expect(screen.getByText(/Negotiable/)).toBeInTheDocument();
    expect(container.querySelector(".lsf-price-figure")).not.toBeNull();
  });

  it("supports all 4 PropertyCard variants (grid, list, featured, compact) with unified DNA", () => {
    const variants = ["grid", "list", "featured", "compact"] as const;
    for (const variant of variants) {
      const { container, unmount } = render(
        <PropertyCard property={sampleProperty} variant={variant} />
      );
      const card = container.querySelector(`[data-variant="${variant}"]`);
      expect(card).not.toBeNull();
      expect(screen.getByText(sampleProperty.title)).toBeInTheDocument();
      unmount();
    }
  });

  it("renders reusable Architectural Clarity composition primitives cleanly for UI-10 readiness", () => {
    render(
      <ArchitecturalSection surface="warm">
        <ArchitecturalEyebrow>Architectural Clarity</ArchitecturalEyebrow>
        <EditorialSplitPanel
          eyebrow="Featured Story"
          title="Curated Residences Across India"
          description="Structured property disclosures built for confident comparisons."
          media={<div data-testid="split-media">Media Frame</div>}
        />
        <ArchitecturalMetricStrip
          items={[
            { label: "States & UTs", value: 36 },
            { label: "Cities & Towns", value: "5,055" },
          ]}
        />
        <ArchitecturalCtaBand
          eyebrow="Direct Listing"
          title="List your property with transparent specs"
          primaryAction={{ label: "Submit Property", href: "/post-property" }}
          tone="navy"
        />
      </ArchitecturalSection>
    );

    expect(screen.getByText("Curated Residences Across India")).toBeInTheDocument();
    expect(screen.getByTestId("split-media")).toBeInTheDocument();
    expect(screen.getByText("5,055")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Submit Property/i })).toHaveAttribute(
      "href",
      "/post-property"
    );
  });

  it("anchors PropertyMediaShowcase primary button with absolute inset-0 to prevent height collapse", () => {
    render(
      <PropertyMediaShowcase
        title={sampleProperty.title}
        categorizedMedia={{
          photos: [
            {
              id: "p-1",
              url: "/images/categories/residential-apartments.jpg",
              altText: "Primary exterior",
              mediaType: "IMAGE",
              mediaCategory: "Exterior",
              caption: "Tower Facade",
              isPrimary: true,
              sortOrder: 0,
            },
          ],
          floorPlans: [],
          videos: [],
          virtualTours: [],
          brochures: [],
          photoCategories: ["Exterior"],
          totalCount: 1,
        }}
        mediaPolicy={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy}
      />
    );

    const galleryTrigger = screen.getByRole("button", {
      name: new RegExp(`Open full-screen photo gallery for ${sampleProperty.title}`, "i"),
    });
    expect(galleryTrigger.className).toContain("absolute");
    expect(galleryTrigger.className).toContain("inset-0");
  });
});
