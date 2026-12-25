import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { EditorialArticleDetailView } from "@/components/website/editorial-hub-views";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getPublicEditorialArticleBySlug,
  resolveCmsRedirect,
} from "@/modules/website/service";
import {
  buildEditorialArticleJsonLd,
  serializeSafeJsonLd,
} from "@/modules/seo/structured-data";

export const dynamic = "force-dynamic";

interface GuideDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ preview?: string }>;
}

export async function generateMetadata({ params }: GuideDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getPublicEditorialArticleBySlug("GUIDE", slug);
  if (!guide) return { title: { absolute: "Guide Not Found | property25" } };

  const rawTitle = guide.seoTitle ?? `${guide.title} | property25 Property Guides`;
  return {
    title: /property25/i.test(rawTitle) ? { absolute: rawTitle } : rawTitle,
    description: guide.seoDescription ?? guide.excerpt,
    alternates: { canonical: guide.canonicalUrl ?? `/guides/${guide.slug}` },
    robots: guide.noIndex ? { index: false, follow: false } : undefined,
  };
}

export default async function GuideDetailPage({
  params,
  searchParams,
}: GuideDetailPageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};

  const redirectMatch = await resolveCmsRedirect(`/guides/${slug}`);
  if (redirectMatch && redirectMatch.destinationPath !== `/guides/${slug}`) {
    if (redirectMatch.statusCode === 308 || redirectMatch.statusCode === 301) {
      permanentRedirect(redirectMatch.destinationPath);
    }
    redirect(redirectMatch.destinationPath);
  }

  const actor = sp?.preview === "1" ? await getCurrentActor() : null;
  const guide = await getPublicEditorialArticleBySlug("GUIDE", slug, {
    allowPreview: sp?.preview === "1",
    actor,
  });

  if (!guide) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const jsonLd = buildEditorialArticleJsonLd({
    slug: guide.slug,
    contentType: "GUIDE",
    title: guide.title,
    excerpt: guide.excerpt,
    publishedAt: guide.publishedAt,
    updatedAt: guide.updatedAt,
    authorName: guide.authorName,
    coverImageUrl: guide.coverImageUrl,
    baseUrl,
  });
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeSafeJsonLd(jsonLd),
        }}
      />
      <EditorialArticleDetailView article={guide} />
    </>
  );
}
