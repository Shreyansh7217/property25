import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DiscoveryBreadcrumb } from "@/components/discovery/discovery-primitives";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { getPublicProjectDetailBySlug } from "@/modules/discovery/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getPublicProjectDetailBySlug(slug);
  if (!detail) {
    return {
      title: "Project Not Found | property25",
      robots: { index: false, follow: false },
    };
  }

  const { project, siteName, canonicalBaseUrl } = detail;
  const canonicalUrl = `${canonicalBaseUrl}/projects/${encodeURIComponent(project.slug)}`;
  const title = `${project.name} in ${project.location.locality}, ${project.location.city} | ${siteName}`;
  const description =
    project.description?.slice(0, 155) ||
    `Explore ${project.name} by ${project.builderName} in ${project.location.locality}, ${project.location.city}. Inspect configurations, RERA disclosures, and active units.`;

  const ogImage = project.coverImageUrl
    ? project.coverImageUrl.startsWith("http")
      ? project.coverImageUrl
      : `${canonicalBaseUrl}${project.coverImageUrl}`
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName,
      type: "website",
      locale: "en_IN",
      ...(ogImage ? { images: [{ url: ogImage, alt: project.name }] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const detail = await getPublicProjectDetailBySlug(slug);

  if (!detail) {
    notFound();
  }

  const { project, canonicalBaseUrl } = detail;
  const citySlug = project.location.city.toLowerCase().replace(/\s+/g, "-");
  const canonicalUrl = `${canonicalBaseUrl}/projects/${encodeURIComponent(project.slug)}`;

  // Honest structured data strictly reflecting recorded fields (ZERO fake ratings/reviews)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: canonicalBaseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "New Projects",
            item: `${canonicalBaseUrl}/projects`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.location.city,
            item: `${canonicalBaseUrl}/cities/${encodeURIComponent(citySlug)}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: project.name,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "Residence",
        name: project.name,
        url: canonicalUrl,
        description: project.description || undefined,
        ...(project.coverImageUrl
          ? {
              image: project.coverImageUrl.startsWith("http")
                ? project.coverImageUrl
                : `${canonicalBaseUrl}${project.coverImageUrl}`,
            }
          : {}),
        address: {
          "@type": "PostalAddress",
          addressLocality: project.location.locality,
          addressRegion: project.location.state,
          postalCode: project.location.pincode ?? undefined,
          addressCountry: "IN",
        },
        ...(typeof project.location.latitude === "number" &&
        typeof project.location.longitude === "number"
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: project.location.latitude,
                longitude: project.location.longitude,
              },
            }
          : {}),
      },
    ],
  };

  return (
    <article className="min-h-screen bg-section pb-16 pt-6 sm:pt-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6 lg:px-8">
        <DiscoveryBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "New Projects", href: "/projects" },
            { label: project.location.city, href: `/cities/${encodeURIComponent(citySlug)}` },
            { label: project.name },
          ]}
        />

        <ProjectDetailClient detail={detail} />
      </div>
    </article>
  );
}
