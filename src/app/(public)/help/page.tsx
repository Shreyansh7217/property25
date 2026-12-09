import type { Metadata } from "next";
import { HelpCenterLandingView } from "@/components/website/editorial-hub-views";
import {
  getPublicFaqs,
  listPublicEditorialArticles,
  listPublicEditorialCategories,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Help & Knowledge Center",
  description:
    "Search step-by-step Help Center guides for property buyers, tenants, owners, and broker agencies on property25.",
  alternates: { canonical: "/help" },
};

export default async function HelpCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const [articlesData, categories, faqsData] = await Promise.all([
    listPublicEditorialArticles({ contentType: "HELP", pageSize: 40 }),
    listPublicEditorialCategories("HELP"),
    getPublicFaqs({ pageScope: "help" }),
  ]);

  return (
    <HelpCenterLandingView
      articles={articlesData.items}
      categories={categories}
      faqs={faqsData.items}
      initialQuery={sp?.q ?? ""}
    />
  );
}
