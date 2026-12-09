import type { Metadata } from "next";
import { GuidesLandingView } from "@/components/website/editorial-hub-views";
import {
  listPublicEditorialArticles,
  listPublicEditorialCategories,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Buying, Renting, Selling & NRI Guides",
  description:
    "Step-by-step Indian property guides and transaction checklists for homebuyers, tenants, owners, and NRI buyers.",
  alternates: { canonical: "/guides" },
};

export default async function GuidesIndexPage() {
  const [guidesData, categories] = await Promise.all([
    listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 24 }),
    listPublicEditorialCategories("GUIDE"),
  ]);

  return <GuidesLandingView guides={guidesData.items} categories={categories} />;
}
