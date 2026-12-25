import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogLandingView } from "@/components/website/editorial-hub-views";
import {
  listPublicEditorialArticles,
  listPublicEditorialCategories,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await listPublicEditorialCategories("BLOG");
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return { title: { absolute: "Category Not Found | property25 Blog" } };

  return {
    title: { absolute: `${cat.name} Articles & Guides | property25 Real Estate Blog` },
    description: cat.description,
    alternates: { canonical: `/blog/category/${cat.slug}` },
  };
}

export default async function BlogCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [articlesData, categories] = await Promise.all([
    listPublicEditorialArticles({ contentType: "BLOG", pageSize: 24 }),
    listPublicEditorialCategories("BLOG"),
  ]);

  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  return (
    <BlogLandingView
      articles={articlesData.items}
      categories={categories}
      activeCategorySlug={slug}
      heading={`${cat.name} — Real Estate Journal`}
      subheading={cat.description}
    />
  );
}
