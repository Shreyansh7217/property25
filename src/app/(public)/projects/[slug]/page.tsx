import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DiscoveryBreadcrumb } from "@/components/discovery/discovery-primitives";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { getPublicProjectDetailBySlug } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";
import { formatIndianPrice } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [detail, globalSeo] = await Promise.all([
    getPublicProjectDetailBySlug(slug),
    getPublishedSeoGlobalConfig(),
  ]);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  if (!detail) {
    return {
      title: { absolute: `Project Not Found | ${globalSeo.siteName}` },
      description: "This residential project is not currently published on Property25.",
      robots: { index: false, follow: false },
    };
  }

  const { project } = detail;
  const priceText = project.priceRangeMin
    ? ` starting from ${formatIndianPrice(project.priceRangeMin).compactFormatted}`
    : "";
  const title = `${project.name} in ${project.location.locality}, ${project.location.city} by ${project.builderName} | ${globalSeo.siteName}`;
  const description =
    project.description ??
    `Explore ${project.name} in ${project.location.locality}, ${project.location.city} by ${project.builderName}${priceText}. View RERA disclosures, configurations, floor plans, and enquire directly.`;
  const canonical = `${baseUrl}/projects/${encodeURIComponent(project.slug)}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const [detail, globalSeo] = await Promise.all([
    getPublicProjectDetailBySlug(slug),
    getPublishedSeoGlobalConfig(),
  ]);

  if (!detail) {
    notFound();
  }

  const { project } = detail;
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ??
    detail.canonicalBaseUrl ??
    globalSeo.canonicalDomain
  ).replace(/\/+$/, "");
  const citySlug = project.location.city.toLowerCase().replace(/\s+/g, "-");

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ApartmentComplex",
    name: project.name,
    url: `${baseUrl}/projects/${encodeURIComponent(project.slug)}`,
    ...(project.description ? { description: project.description } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: project.location.locality,
      addressLocality: project.location.city,
      addressRegion: project.location.state,
      ...(project.location.pincode ? { postalCode: project.location.pincode } : {}),
      addressCountry: "IN",
    },
    ...(project.coverImageUrl
      ? {
          image: project.coverImageUrl.startsWith("http")
            ? project.coverImageUrl
            : `${baseUrl}${project.coverImageUrl}`,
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
        name: project.location.city,
        item: `${baseUrl}/projects?city=${encodeURIComponent(project.location.city)}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: project.name,
        item: `${baseUrl}/projects/${encodeURIComponent(project.slug)}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-section pb-16 pt-5 sm:pt-7">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(structuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(breadcrumbSchema) }}
      />

      <div className="mx-auto max-w-[1360px] space-y-5 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DiscoveryBreadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "New Projects", href: "/projects" },
              {
                label: project.location.city,
                href: `/cities/${encodeURIComponent(citySlug)}`,
              },
              { label: project.name },
            ]}
          />
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground transition-colors hover:text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to New Projects</span>
          </Link>
        </div>

        <ProjectDetailClient detail={detail} />
      </div>
    </div>
  );
}
