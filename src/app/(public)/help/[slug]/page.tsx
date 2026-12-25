import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { EditorialArticleDetailView } from "@/components/website/editorial-hub-views";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getPublicEditorialArticleBySlug,
  resolveCmsRedirect,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

interface HelpArticlePageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ preview?: string }>;
}

export async function generateMetadata({ params }: HelpArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicEditorialArticleBySlug("HELP", slug);
  if (!article) return { title: { absolute: "Help Article Not Found | property25" } };

  const rawTitle = article.seoTitle ?? `${article.title} | property25 Help Center`;
  return {
    title: /property25/i.test(rawTitle) ? { absolute: rawTitle } : rawTitle,
    description: article.seoDescription ?? article.excerpt,
    alternates: { canonical: article.canonicalUrl ?? `/help/${article.slug}` },
    robots: article.noIndex ? { index: false, follow: false } : undefined,
  };
}

export default async function HelpArticleDetailPage({
  params,
  searchParams,
}: HelpArticlePageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};

  const redirectMatch = await resolveCmsRedirect(`/help/${slug}`);
  if (redirectMatch && redirectMatch.destinationPath !== `/help/${slug}`) {
    if (redirectMatch.statusCode === 308 || redirectMatch.statusCode === 301) {
      permanentRedirect(redirectMatch.destinationPath);
    }
    redirect(redirectMatch.destinationPath);
  }

  const actor = sp?.preview === "1" ? await getCurrentActor() : null;
  const article = await getPublicEditorialArticleBySlug("HELP", slug, {
    allowPreview: sp?.preview === "1",
    actor,
  });

  if (!article) notFound();
  return <EditorialArticleDetailView article={article} />;
}
