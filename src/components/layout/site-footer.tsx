import * as React from "react";
import Link from "next/link";
import { Mail, Phone, Shield } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  isOfficialBuiltInBrandAsset,
} from "@/lib/constants/brand";
import { FOOTER_COLUMNS } from "@/lib/constants/navigation";
import type { CmsNavigationInput } from "@/validations/cms";

/**
 * Premium Deep-Navy Architectural Marketplace Footer (MainFooter / SiteFooter — UI-05)
 * - Deep navy (#101F34) architectural surface matching property25 primary brand tone.
 * - Uses white brand wordmark natively for built-in mark and crisp light badge if a custom CMS logo is uploaded.
 * - Renders 5 structured columns (Explore, Company, Services, Help, Legal) with genuine active routes only.
 * - Displays verified contact details only when configured — never invents phone numbers, addresses, or social profiles.
 */
type FooterColumns = Extract<CmsNavigationInput, { placement: "FOOTER" }>["columns"];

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
            link.href !== "/register" &&
            link.href !== "/api/health"
        ),
      }))
    : rawColumns;

  const hasCustomLogo = Boolean(logoUrl && !isOfficialBuiltInBrandAsset(logoUrl));
  const hasSafeContactEmail = Boolean(
    contactEmail && !/bhumisetu/i.test(contactEmail) && contactEmail.includes("@")
  );
  const hasContactPhone = Boolean(contactPhone && contactPhone.trim().length >= 7);

  return (
    <footer className="relative border-t border-white/10 bg-primary text-slate-200">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/55 to-transparent"
      />
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Brand Introduction & Verified Contact */}
          <div className="space-y-5 lg:col-span-4">
            {hasCustomLogo ? (
              <div className="inline-flex rounded-xl bg-white px-3.5 py-2.5 shadow-subtle">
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

            <p className="max-w-sm text-sm leading-relaxed text-slate-300">
              {description}
            </p>

            {hasSafeContactEmail || hasContactPhone ? (
              <div className="space-y-2 pt-1 text-sm text-slate-300">
                {hasSafeContactEmail ? (
                  <p className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                    <a
                      href={`mailto:${contactEmail}`}
                      className="font-medium text-white transition-colors hover:text-[#E6CC80]"
                    >
                      {contactEmail}
                    </a>
                  </p>
                ) : null}
                {hasContactPhone ? (
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                    <a
                      href={`tel:${contactPhone?.replace(/\s+/g, "")}`}
                      className="font-medium text-white transition-colors hover:text-[#E6CC80]"
                    >
                      {contactPhone}
                    </a>
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="inline-flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-xs leading-relaxed text-slate-300">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
              <span>
                Listings display available RERA disclosures, verified location hierarchy, and structured area details.
              </span>
            </div>
          </div>

          {/* 5 Structured Navigation Columns: Explore, Company, Services, Help, Legal */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-5">
            {columns.map((column) => (
              <div key={column.id} className="space-y-3.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
                  {column.title}
                </h3>
                <ul className="space-y-2.5 text-[13px]">
                  {column.links.map((item) => (
                    <li key={item.label}>
                      {item.isImplemented && item.href ? (
                        <Link
                          href={item.href}
                          prefetch={false}
                          className="text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:underline"
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <span
                          title={
                            item.plannedPhase
                              ? `Scheduled for ${item.plannedPhase}`
                              : "Scheduled for upcoming phase"
                          }
                          className="inline-flex flex-wrap items-center gap-1.5 text-slate-400"
                        >
                          <span>{item.label}</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Copyright & Quick Legal Bar */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 md:flex-row md:items-center">
          <div className="space-y-1">
            <p className="font-medium text-slate-200">{copyrightSentence}</p>
            <p className="text-[11px] text-slate-400">
              Residential, Commercial, New Projects, PG &amp; Plotted Real Estate Across India
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <Link href="/privacy-policy" className="text-slate-300 hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="text-slate-300 hover:text-white">
              Terms of Use
            </Link>
            <Link href="/disclaimer" className="text-slate-300 hover:text-white">
              Disclaimer
            </Link>
            <Link href="/contact" className="text-slate-300 hover:text-white">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
