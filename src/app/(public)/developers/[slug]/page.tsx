import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DiscoveryBreadcrumb } from "@/components/discovery/discovery-primitives";
import { DeveloperProjectInventory } from "@/components/projects/developer-project-inventory";
import { PropertyCard } from "@/components/property/property-card";
import { getPublicDeveloperProfileBySlug } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

interface DeveloperProfilePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: DeveloperProfilePageProps): Promise<Metadata> {
  const { slug } = await params;
  const [profile, globalSeo] = await Promise.all([
    getPublicDeveloperProfileBySlug(slug),
    getPublishedSeoGlobalConfig(),
  ]);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  if (!profile) {
    return {
      title: { absolute: `Developer Profile Not Found | ${globalSeo.siteName}` },
      description:
        "The requested developer profile is not currently published on Property25.",
      robots: { index: false, follow: false },
    };
  }

  const { developer } = profile;
  const citySummary =
    developer.cities.length > 0
      ? developer.cities.join(", ")
      : developer.headquartersCity ?? "India";
  const title = `${developer.name} — Verified Real Estate Developer | ${profile.siteName}`;
  const description =
    developer.description ??
    `Explore ${developer.publishedProjectCount} published residential developments by ${developer.name} across ${citySummary}.`;
  const canonical = `${baseUrl}/developers/${encodeURIComponent(developer.slug)}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

export default async function DeveloperProfilePage({
  params,
}: DeveloperProfilePageProps) {
  const { slug } = await params;
  const profile = await getPublicDeveloperProfileBySlug(slug);
  if (!profile) {
    notFound();
  }

  const { developer } = profile;
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? profile.canonicalBaseUrl
  ).replace(/\/+$/, "");

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: developer.name,
    url: `${baseUrl}/developers/${encodeURIComponent(developer.slug)}`,
    ...(developer.description ? { description: developer.description } : {}),
    ...(developer.websiteUrl ? { sameAs: [developer.websiteUrl] } : {}),
    ...(developer.headquartersCity
      ? {
          address: {
            "@type": "PostalAddress",
            addressLocality: developer.headquartersCity,
            addressCountry: "IN",
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: "New Projects", item: `${baseUrl}/projects` },
      {
        "@type": "ListItem",
        position: 3,
        name: "Verified Developers",
        item: `${baseUrl}/developers`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: developer.name,
        item: `${baseUrl}/developers/${encodeURIComponent(developer.slug)}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-section pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(orgSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(breadcrumbSchema) }}
      />

      {/* Warm Editorial Developer Header */}
      <section className="border-b border-border bg-gradient-to-b from-warm/65 via-surface to-surface">
        <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DiscoveryBreadcrumb
              items={[
                { label: "Home", href: "/" },
                { label: "New Projects", href: "/projects" },
                { label: "Verified Developers", href: "/developers" },
                { label: developer.name },
              ]}
            />
            <Link
              href="/developers"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground transition-colors hover:text-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Verified Developers</span>
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-7">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="flex min-w-0 items-start gap-4">
                {developer.logoUrl ? (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-warm/40 sm:h-20 sm:w-20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={developer.logoUrl}
                      alt={developer.name}
                      className="h-full w-full object-contain p-2"
                    />
                  </div>
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-border bg-warm font-display text-2xl font-bold text-foreground sm:h-20 sm:w-20">
                    {developer.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="success" className="gap-1 text-xs">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      <span>Verified Developer Organization</span>
                    </Badge>
                    {developer.establishedYear ? (
                      <Badge
                        variant="outline"
                        className="gap-1 border-border bg-warm/45 text-xs font-semibold text-foreground"
                      >
                        <Calendar className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                        <span>Est. {developer.establishedYear}</span>
                      </Badge>
                    ) : null}
                  </div>

                  <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                    {developer.name}
                  </h1>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                    {developer.headquartersCity ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Operating Base: {developer.headquartersCity}</span>
                      </span>
                    ) : null}
                    {developer.cities.length > 0 ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Active Cities: {developer.cities.join(", ")}</span>
                      </span>
                    ) : null}
                    {developer.websiteUrl ? (
                      <a
                        href={developer.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                      >
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Official Website</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Documented Metrics Strip */}
              <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-xl border border-border bg-warm/50 px-5 py-3.5 lg:flex-col lg:items-end lg:text-right">
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Published Developments
                  </span>
                  <p className="mt-0.5 font-display text-2xl font-bold text-foreground tabular-nums">
                    {developer.publishedProjectCount}
                  </p>
                </div>
                {developer.reraRegistrationNo ? (
                  <div className="border-l border-border pl-3 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-2.5">
                    <span className="block text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Organization RERA Reference (Provided by Developer)
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-semibold text-slate-blue-700">
                      {developer.reraRegistrationNo}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            {developer.description ? (
              <p className="mt-5 border-t border-border/80 pt-5 text-sm leading-relaxed text-foreground/85">
                {developer.description}
              </p>
            ) : null}

            <p className="mt-4 text-xs text-muted-foreground">
              Profile details reflect verified organization records submitted on Property25. Verify individual project RERA validity directly on the applicable State RERA portal prior to booking.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-10 px-4 pt-7 sm:px-6 lg:px-8">
        {/* Status-Filterable Published Projects Portfolio */}
        <DeveloperProjectInventory
          developerName={developer.name}
          developerSlug={developer.slug}
          projects={profile.projects}
          linkedListingCounts={profile.linkedListingCounts}
        />

        {/* Linked Published Properties */}
        {profile.activeListings.length > 0 ? (
          <section aria-labelledby="developer-listings-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border/80 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Available Units
                </p>
                <h2
                  id="developer-listings-heading"
                  className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl tabular-nums"
                >
                  Active Properties in {developer.name} Projects ({profile.activeListings.length})
                </h2>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground"
              >
                <Link href="/properties">
                  <span>Browse All Properties</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {profile.activeListings.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
