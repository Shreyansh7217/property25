import type { Metadata } from "next";
import { BlogLandingView } from "@/components/website/editorial-hub-views";
import {
  listPublicEditorialArticles,
  listPublicEditorialCategories,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Real Estate Blog & Market Insights",
  description:
    "Read Indian real estate guides on homebuying, RERA verification, rental agreements, home loan planning, and commercial property leasing.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const [articlesData, categories] = await Promise.all([
    listPublicEditorialArticles({ contentType: "BLOG", pageSize: 24 }),
    listPublicEditorialCategories("BLOG"),
  ]);

  return (
    <BlogLandingView
      articles={articlesData.items}
      categories={categories}
      initialQuery={sp?.q ?? ""}
    />
  );
}
