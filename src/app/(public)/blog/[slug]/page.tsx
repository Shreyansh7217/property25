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

interface BlogArticlePageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ preview?: string }>;
}

export async function generateMetadata({ params }: BlogArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicEditorialArticleBySlug("BLOG", slug);
  if (!article) return { title: { absolute: "Article Not Found | property25 Blog" } };

  const rawTitle = article.seoTitle ?? `${article.title} | property25 Blog`;
  return {
    title: /property25/i.test(rawTitle) ? { absolute: rawTitle } : rawTitle,
    description: article.seoDescription ?? article.excerpt,
    alternates: { canonical: article.canonicalUrl ?? `/blog/${article.slug}` },
    openGraph: {
      title: article.seoTitle ?? article.title,
      description: article.seoDescription ?? article.excerpt,
      type: "article",
      images: article.coverImageUrl ? [{ url: article.coverImageUrl }] : undefined,
    },
    robots: article.noIndex ? { index: false, follow: false } : undefined,
  };
}

export default async function BlogArticleDetailPage({
  params,
  searchParams,
}: BlogArticlePageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};

  const redirectMatch = await resolveCmsRedirect(`/blog/${slug}`);
  if (redirectMatch && redirectMatch.destinationPath !== `/blog/${slug}`) {
    if (redirectMatch.statusCode === 308 || redirectMatch.statusCode === 301) {
      permanentRedirect(redirectMatch.destinationPath);
    }
    redirect(redirectMatch.destinationPath);
  }

  const actor = sp?.preview === "1" ? await getCurrentActor() : null;
  const article = await getPublicEditorialArticleBySlug("BLOG", slug, {
    allowPreview: sp?.preview === "1",
    actor,
  });

  if (!article) notFound();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const jsonLd = buildEditorialArticleJsonLd({
    slug: article.slug,
    contentType: "BLOG",
    title: article.title,
    excerpt: article.excerpt,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    authorName: article.authorName,
    coverImageUrl: article.coverImageUrl,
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
      <EditorialArticleDetailView article={article} />
    </>
  );
}
