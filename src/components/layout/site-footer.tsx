import * as React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, Shield } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { FooterColumnsNav } from "@/components/layout/footer-columns-nav";
import { Container } from "@/components/layout/primitives";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  isOfficialBuiltInBrandAsset,
} from "@/lib/constants/brand";
import { FOOTER_COLUMNS } from "@/lib/constants/navigation";
import type { CmsNavigationInput } from "@/validations/cms";

type FooterColumns = Extract<CmsNavigationInput, { placement: "FOOTER" }>["columns"];

const FOOTER_CITY_DESTINATIONS = [
  { label: "Properties in Delhi", href: "/cities/delhi" },
  { label: "Properties in Gurugram", href: "/cities/gurugram" },
  { label: "Properties in Noida", href: "/cities/noida" },
  { label: "Properties in Mumbai", href: "/cities/mumbai" },
  { label: "Properties in Bengaluru", href: "/cities/bengaluru" },
  { label: "Properties in Hyderabad", href: "/cities/hyderabad" },
  { label: "Properties in Pune", href: "/cities/pune" },
] as const;

export function SiteFooter({
  footerColumns,
  siteName = BRAND_NAME,
  tagline = BRAND_TAGLINE,
  logoUrl,
  description = "Discover residential and commercial properties across India with property25. Compare structured specifications and connect directly with property advertisers.",
  copyrightLabel = "All rights reserved.",
  contactEmail,
  contactPhone,
  publicLaunchMode = false,
}: {
  footerColumns?: FooterColumns;
  siteName?: string;
  tagline?: string;
  logoUrl?: string | null;
  description?: string;
  copyrightLabel?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  publicLaunchMode?: boolean;
}) {
  const currentYear = new Date().getFullYear();
  const displayName =
    siteName && !/bhumisetu/i.test(siteName) ? siteName : BRAND_NAME;
  const displayTagline =
    tagline && !/bhumisetu/i.test(tagline) ? tagline : BRAND_TAGLINE;
  const cleanCopyright =
    copyrightLabel && !/bhumisetu/i.test(copyrightLabel)
      ? copyrightLabel.replace(/^All rights reserved\.?$/i, "All rights reserved.")
      : "All rights reserved.";
  const copyrightSentence = cleanCopyright.toLowerCase().startsWith("all rights")
    ? `© ${currentYear} ${displayName}. ${cleanCopyright}`
    : `© ${currentYear} ${displayName} — ${cleanCopyright}`;

  const rawColumns =
    footerColumns?.map((column) => ({
      ...column,
      links: column.links.map((link) => ({
        ...link,
        isImplemented: link.enabled,
        plannedPhase: undefined,
      })),
    })) ?? FOOTER_COLUMNS;

  const columns = publicLaunchMode
    ? rawColumns.map((column) => ({
        ...column,
        links: column.links.filter(
          (link) =>
            !link.href?.startsWith("/dashboard") &&
            !/^\/(?:login|register|broker\/login|broker\/onboarding|post-property)(?:[/?#]|$)/i.test(
              link.href ?? ""
            ) &&
            link.href !== "/api/health"
        ),
      }))
    : rawColumns.map((column) => ({
        ...column,
        links: column.links.filter((link) => link.href !== "/api/health"),
      }));

  const hasCustomLogo = Boolean(logoUrl && !isOfficialBuiltInBrandAsset(logoUrl));
  const hasSafeContactEmail = Boolean(
    contactEmail && !/bhumisetu/i.test(contactEmail) && contactEmail.includes("@")
  );
  const hasContactPhone = Boolean(contactPhone && contactPhone.trim().length >= 7);

  return (
    <footer className="p25-inverse border-t-2 border-primary bg-inverse text-inverse-foreground">
      <Container width="standard" className="py-10 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Brand Introduction & Verified Contact */}
          <div className="space-y-5 lg:col-span-4">
            {hasCustomLogo ? (
              <div className="inline-flex rounded-lg bg-surface px-3.5 py-2.5 [--ring:var(--primary)]">
                <BrandIdentity
                  href="/"
                  variant="footer"
                  siteName={displayName}
                  subtitle={displayTagline}
                  customLogoUrl={logoUrl}
                />
              </div>
            ) : (
              <BrandIdentity
                href="/"
                variant="dark"
                siteName={displayName}
                subtitle={displayTagline}
                customLogoUrl={logoUrl}
              />
            )}

            <p className="max-w-sm text-sm leading-relaxed text-inverse-foreground/85">
              {description}
            </p>

            {hasSafeContactEmail || hasContactPhone ? (
              <div className="space-y-2 pt-1 text-sm">
                {hasSafeContactEmail ? (
                  <p className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-warm" aria-hidden="true" />
                    <a
                      href={`mailto:${contactEmail}`}
                      className="min-w-0 break-words font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                    >
                      {contactEmail}
                    </a>
                  </p>
                ) : null}
                {hasContactPhone ? (
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-warm" aria-hidden="true" />
                    <a
                      href={`tel:${contactPhone?.replace(/\s+/g, "")}`}
                      className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                    >
                      {contactPhone}
                    </a>
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="inline-flex items-start gap-2.5 rounded-xl border border-inverse-foreground/15 bg-white/5 px-4 py-3 text-xs leading-relaxed text-inverse-foreground/85">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-warm" aria-hidden="true" />
              <span>
                Listings display available RERA disclosures, canonical location hierarchy, and structured area details.
              </span>
            </div>
          </div>

          {/* 5 Structured Navigation Columns: Explore, Company, Services, Help, Legal */}
          <FooterColumnsNav columns={columns} />
        </div>

        {/* Concise Crawlable City Discovery Strip (Real Supported City Destinations Only) */}
        <div className="mt-10 border-t border-inverse-foreground/15 pt-6">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-display font-bold uppercase tracking-[0.12em] text-warm">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Explore Cities</span>
            </span>
            {FOOTER_CITY_DESTINATIONS.map((city) => (
              <Link
                key={city.href}
                href={city.href}
                prefetch={false}
                className="rounded-sm text-inverse-foreground/80 underline-offset-4 transition-colors duration-fast hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                {city.label}
              </Link>
            ))}
            <Link
              href="/cities"
              prefetch={false}
              className="rounded-sm font-semibold text-warm underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              View All Cities →
            </Link>
          </div>
        </div>

        {/* Bottom Copyright & Quick Legal Bar */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-inverse-foreground/15 pt-6 text-xs text-inverse-foreground/75 md:flex-row md:items-center">
          <div className="space-y-1">
            <p className="font-medium text-inverse-foreground">{copyrightSentence}</p>
            <p>
              Residential, Commercial, New Projects, PG &amp; Plotted Real Estate Across India
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <Link
              href="/privacy-policy"
              className="rounded-sm text-inverse-foreground/85 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="rounded-sm text-inverse-foreground/85 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              Terms of Use
            </Link>
            <Link
              href="/disclaimer"
              className="rounded-sm text-inverse-foreground/85 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              Disclaimer
            </Link>
            <Link
              href="/contact"
              className="rounded-sm text-inverse-foreground/85 underline-offset-4 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
