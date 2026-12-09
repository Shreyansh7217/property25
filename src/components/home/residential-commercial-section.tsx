import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, Home } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";

export interface ResidentialCommercialSectionProps {
  selectedCity?: string;
}

function buildFilteredHref(basePath: string, city?: string): string {
  if (!city || city === "ALL_INDIA") return basePath;
  const joiner = basePath.includes("?") ? "&" : "?";
  return `${basePath}${joiner}city=${encodeURIComponent(city)}`;
}

const RESIDENTIAL_LINKS = [
  { label: "Apartments", href: "/properties?purpose=buy&category=residential&type=apartment" },
  { label: "Villas & Houses", href: "/properties?purpose=buy&category=residential&type=villa" },
  { label: "Residential Plots", href: "/properties?purpose=buy&category=land-plots&type=residential-plot" },
  { label: "Homes for Rent", href: "/properties?purpose=rent&category=residential" },
] as const;

const COMMERCIAL_LINKS = [
  { label: "Grade-A Offices", href: "/properties?purpose=lease&category=commercial&type=office-space" },
  { label: "Retail & Showrooms", href: "/properties?purpose=lease&category=commercial&type=commercial-shop" },
  { label: "Coworking Hubs", href: "/properties?purpose=lease&category=coworking" },
  { label: "Warehouses", href: "/properties?purpose=lease&category=industrial" },
] as const;

/**
 * Residential vs Commercial Dual-Editorial Discovery (UI-10 Phase 15)
 * - Side-by-side full-bleed architectural photography split contrasting residential homes
 *   and commercial workspaces with strictly category-appropriate filter links.
 */
export function ResidentialCommercialSection({
  selectedCity,
}: ResidentialCommercialSectionProps = {}) {
  const cityContext =
    selectedCity && selectedCity !== "ALL_INDIA" ? ` in ${selectedCity}` : "";

  return (
    <section
      id="residential-commercial-discovery"
      className="lsf-section-white"
    >
      <div className="container space-y-8">
        <SectionHeading
          eyebrow="Two Worlds of Real Estate"
          title="Residential Living & Commercial Spaces"
          description="Navigate dedicated search workspaces with asset-specific filters — never mixing residential BHK controls with commercial floorplate attributes."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* RESIDENTIAL PANEL */}
          <article className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-primary shadow-architectural sm:min-h-[420px]">
            <div aria-hidden="true" className="absolute inset-0">
              <Image
                src="/images/categories/independent-villas.jpg"
                alt="Contemporary Indian residential villa architecture with landscaped lawn"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-slow ease-architectural group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-[#091425]/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#091425]/95 via-[#0F1E34]/75 to-[#091425]/25" />
            </div>

            <div className="relative flex items-center justify-between p-6 sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#091425]/70 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white shadow-subtle backdrop-blur-md">
                <Home className="h-3.5 w-3.5 text-[#E6CC80]" aria-hidden="true" />
                <span>Residential Collection</span>
              </span>
            </div>

            <div className="relative space-y-5 p-6 sm:p-8">
              <div className="space-y-2">
                <h3 className="font-display text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.35)] sm:text-[28px]">
                  Homes Designed Around Everyday Life
                </h3>
                <p className="max-w-lg text-sm leading-relaxed text-slate-100/95">
                  Compare apartments, independent houses, gated villas, builder floors, and residential plots with carpet area, floor position, and possession clarity.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {RESIDENTIAL_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    href={buildFilteredHref(item.href, selectedCity)}
                    className="rounded-lg border border-white/25 bg-[#091425]/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors duration-fast hover:border-white/45 hover:bg-[#091425]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div>
                <Button asChild variant="accent" size="default" className="gap-2">
                  <Link
                    href={buildFilteredHref(
                      "/properties?purpose=buy&category=residential",
                      selectedCity
                    )}
                  >
                    <span>Browse Residential{cityContext}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </article>

          {/* COMMERCIAL PANEL */}
          <article className="group relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-primary shadow-architectural sm:min-h-[420px]">
            <div aria-hidden="true" className="absolute inset-0">
              <Image
                src="/images/categories/commercial-offices.jpg"
                alt="Grade-A commercial corporate glass tower and pedestrian plaza"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-slow ease-architectural group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-[#091425]/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#091425]/95 via-[#0F1E34]/75 to-[#091425]/25" />
            </div>

            <div className="relative flex items-center justify-between p-6 sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#091425]/70 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white shadow-subtle backdrop-blur-md">
                <Building2 className="h-3.5 w-3.5 text-[#E6CC80]" aria-hidden="true" />
                <span>Commercial &amp; Enterprise</span>
              </span>
            </div>

            <div className="relative space-y-5 p-6 sm:p-8">
              <div className="space-y-2">
                <h3 className="font-display text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.35)] sm:text-[28px]">
                  Workspaces, Retail &amp; Industrial Assets
                </h3>
                <p className="max-w-lg text-sm leading-relaxed text-slate-100/95">
                  Evaluate fitted corporate floorplates, high-street showrooms, coworking hubs, and logistics warehouses filtered by seating capacity, lease terms, and floor area.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {COMMERCIAL_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    href={buildFilteredHref(item.href, selectedCity)}
                    className="rounded-lg border border-white/25 bg-[#091425]/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors duration-fast hover:border-white/45 hover:bg-[#091425]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div>
                <Button
                  asChild
                  variant="outline"
                  size="default"
                  className="gap-2 border-white/30 bg-white text-primary hover:bg-slate-100"
                >
                  <Link
                    href={buildFilteredHref(
                      "/properties?purpose=lease&category=commercial",
                      selectedCity
                    )}
                  >
                    <span>Browse Commercial{cityContext}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
