import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandLogo, BrandSymbol } from "@/components/brand/brand-logo";
import {
  ArchitecturalEyebrow,
  ArchitecturalMetricStrip,
  ArchitecturalSection,
} from "@/components/brand/architectural-primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PriceDisplay } from "@/components/property/price-display";

export const metadata: Metadata = {
  title: "Architectural Clarity — Design System | property25",
  robots: { index: false, follow: false },
};

const COLOR_TOKENS = [
  { name: "Pitch Noir", hex: "#110D10", token: "bg-primary", text: "text-white" },
  { name: "Deep Noir", hex: "#0A0709", token: "bg-navy-deep", text: "text-white" },
  { name: "Brand Blue", hex: "#2563EB", token: "bg-accent", text: "text-white" },
  { name: "Strong Blue", hex: "#1D4ED8", token: "bg-accent-hover", text: "text-white" },
  { name: "Slate Ink", hex: "#475569", token: "bg-ink-slate", text: "text-white" },
  { name: "Muted Copy", hex: "#64748B", token: "bg-muted-foreground", text: "text-white" },
  { name: "Canvas White", hex: "#FFFFFF", token: "bg-background border border-border", text: "text-primary" },
  { name: "Soft Slate", hex: "#F8FAFC", token: "bg-section border border-border", text: "text-primary" },
  { name: "Warm Stone", hex: "#F5F3EF", token: "bg-warm border border-[#E7E2D8]", text: "text-primary" },
] as const;

/**
 * Development-only internal Design System Style Guide & Component Showcase (UI-09).
 * Automatically returns 404 in production builds so it never exposes internal docs publicly.
 */
export default function DesignSystemShowcasePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="min-h-screen bg-background">
      <ArchitecturalSection surface="warm" spacing="compact">
        <div className="space-y-4">
          <ArchitecturalEyebrow>Internal Design System · Dev Only</ArchitecturalEyebrow>
          <h1 className="lsf-page-display">property25 — Architectural Clarity</h1>
          <p className="lsf-body-lg max-w-2xl">
            Live component and token reference governing public property discovery, editorial guides,
            and the Super Admin enterprise console.
          </p>
        </div>
      </ArchitecturalSection>

      <ArchitecturalSection surface="white" spacing="compact">
        <div className="space-y-8">
          <div className="space-y-3">
            <ArchitecturalEyebrow>01 · Brand Marks</ArchitecturalEyebrow>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lsf-card flex items-center justify-center p-6">
                <BrandLogo variant="header" />
              </div>
              <div className="lsf-card flex items-center justify-center bg-primary p-6">
                <BrandLogo variant="dark" />
              </div>
              <div className="lsf-card flex items-center justify-center p-6">
                <BrandLogo variant="admin-sidebar" />
              </div>
              <div className="lsf-card flex items-center justify-center gap-4 p-6">
                <BrandSymbol framed className="h-10 w-10" />
                <BrandSymbol tone="monochrome" className="h-9 w-9" />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <ArchitecturalEyebrow>02 · Color &amp; Surface Tokens</ArchitecturalEyebrow>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {COLOR_TOKENS.map((swatch) => (
                <div key={swatch.name} className="lsf-card overflow-hidden">
                  <div className={`h-16 w-full ${swatch.token}`} />
                  <div className="p-3">
                    <p className="text-xs font-bold text-primary">{swatch.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{swatch.hex}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <ArchitecturalEyebrow>03 · Typography &amp; INR Numerals</ArchitecturalEyebrow>
            <div className="lsf-card space-y-4 p-6">
              <p className="lsf-hero-display text-primary">Architectural Clarity Display</p>
              <p className="lsf-section-heading">Section Heading — Manrope Bold</p>
              <p className="lsf-body">
                Body typography uses Inter with crisp 1.68 line-height and #475569 slate ink for
                effortless scanning across long property specifications and editorial articles.
              </p>
              <div className="flex flex-wrap items-end gap-8 border-t border-border pt-4">
                <PriceDisplay amountInr={24_500_000} pricePerSqft={14_250} size="lg" />
                <PriceDisplay amountInr={65_000} transactionType="RENT" maintenanceMonthly={4500} size="md" />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <ArchitecturalEyebrow>04 · Interactive Controls</ArchitecturalEyebrow>
            <div className="lsf-card space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="accent">Primary Brand Action</Button>
                <Button variant="default">Architectural Ink</Button>
                <Button variant="outline">Secondary Outline</Button>
                <Button variant="ghost">Quiet Ghost</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="accent" isLoading loadingText="Saving..." />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Featured</Badge>
                <Badge variant="accent">RERA Registered</Badge>
                <Badge variant="success">Verified</Badge>
                <Badge variant="warning">Under Construction</Badge>
                <Badge variant="info">New Launch</Badge>
                <Badge variant="warm">Curated</Badge>
                <Badge variant="outline">Apartment</Badge>
              </div>
              <div className="grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
                <Input placeholder="Default text input" aria-label="Default input specimen" />
                <Input
                  placeholder="Invalid input state"
                  aria-invalid="true"
                  aria-label="Invalid input specimen"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <ArchitecturalEyebrow>05 · Metric Strip Primitive</ArchitecturalEyebrow>
            <ArchitecturalMetricStrip
              surface="warm"
              items={[
                { label: "States & UTs", value: "36", detail: "28 States + 8 UTs" },
                { label: "Districts", value: "790", detail: "Authoritative coverage" },
                { label: "Cities & Towns", value: "5,055", detail: "Searchable nationwide" },
                { label: "Mode", value: "Light", detail: "Architectural Clarity" },
              ]}
            />
          </div>
        </div>
      </ArchitecturalSection>
    </main>
  );
}
