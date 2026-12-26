import * as React from "react";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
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
  { label: "Properties in Chennai", href: "/cities/chennai" },
  { label: "Properties in Kolkata", href: "/cities/kolkata" },
] as const;

const LEGAL_LINKS = [
  { label: "Privacy Policy", href: "/privacy-policy", always: true },
  { label: "Terms & Conditions", href: "/terms-and-conditions", always: true },
  { label: "Disclaimer", href: "/disclaimer", always: true },
  { label: "Cookie Policy", href: "/cookie-policy", always: false },
  { label: "Listing & Moderation Policy", href: "/listing-policy", always: false },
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

  // A footer menu published in the CMS may already carry its own legal column.
  const columnHrefs = new Set(columns.flatMap((column) => column.links.map((link) => link.href)));
  const legalLinks = LEGAL_LINKS.filter((link) => link.always || !columnHrefs.has(link.href));
  const linkClass =
    "inline-flex min-h-11 items-center rounded-sm underline-offset-4 transition-colors duration-fast hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 md:min-h-8";

  return (
    <footer className="p25-inverse border-t-[3px] border-primary bg-inverse text-inverse-foreground">
      <Container width="standard" className="py-10 lg:py-14">
        <div className="flex flex-col gap-6 pb-8 lg:flex-row lg:items-start lg:justify-between lg:gap-14 lg:pb-10">
          <div className="max-w-xl space-y-4">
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
            <p className="text-[15px] leading-relaxed text-inverse-foreground/85">{description}</p>
          </div>

          {hasSafeContactEmail || hasContactPhone ? (
            <address className="space-y-1 text-[15px] not-italic lg:text-right">
              {hasContactPhone ? (
                <a href={`tel:${contactPhone?.replace(/\s+/g, "")}`} className={`${linkClass} gap-2 font-semibold`}>
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  {contactPhone}
                </a>
              ) : null}
              {hasSafeContactEmail ? (
                <a href={`mailto:${contactEmail}`} className={`${linkClass} min-w-0 gap-2 break-all font-semibold lg:ml-6`}>
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  {contactEmail}
                </a>
              ) : null}
            </address>
          ) : null}
        </div>

        <FooterColumnsNav columns={columns} />

        <nav aria-label="Cities" className="mt-8 border-t border-inverse-foreground/15 pt-5 lg:mt-10">
          <ul className="flex flex-wrap items-center gap-x-5 text-sm text-inverse-foreground/85">
            {FOOTER_CITY_DESTINATIONS.map((city) => (
              <li key={city.href}>
                <Link href={city.href} prefetch={false} className={linkClass}>
                  {city.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/cities" prefetch={false} className={`${linkClass} font-semibold text-white`}>
                View all cities
              </Link>
            </li>
          </ul>
        </nav>

        <div className="mt-5 flex flex-col gap-x-8 gap-y-3 border-t border-inverse-foreground/15 pt-5 text-sm text-inverse-foreground/80 lg:flex-row lg:items-center lg:justify-between">
          <p>{copyrightSentence}</p>
          <ul className="flex flex-wrap items-center gap-x-5">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} prefetch={false} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
