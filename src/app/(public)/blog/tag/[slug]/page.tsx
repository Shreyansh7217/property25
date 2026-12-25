import type { Metadata } from "next";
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
  return {
    title: { absolute: `#${slug} Articles | property25 Real Estate Blog` },
    description: `Browse property25 real estate blog articles tagged with #${slug}.`,
    alternates: { canonical: `/blog/tag/${slug}` },
  };
}

export default async function BlogTagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [articlesData, categories] = await Promise.all([
    listPublicEditorialArticles({ contentType: "BLOG", pageSize: 24 }),
    listPublicEditorialCategories("BLOG"),
  ]);

  return (
    <BlogLandingView
      articles={articlesData.items}
      categories={categories}
      activeTagSlug={slug}
      heading={`Topic Tag: #${slug}`}
      subheading={`Editorial articles and practical real estate guidance tagged with #${slug}.`}
    />
  );
}
