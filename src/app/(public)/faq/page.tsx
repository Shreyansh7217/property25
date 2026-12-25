import type { Metadata } from "next";
import { FaqExplorerView } from "@/components/website/faq-explorer-view";
import {
  buildFaqPageJsonLd,
  serializeSafeJsonLd,
} from "@/modules/seo/structured-data";
import { getPublicFaqs } from "@/modules/website/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions (FAQ)",
  description:
    "Explore verified answers to common questions about buying, renting, posting property, broker agency teams, enquiries, and calculators on property25.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const faqData = await getPublicFaqs();
  const faqJsonLd = buildFaqPageJsonLd(faqData.items);

  return (
    <>
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeSafeJsonLd(faqJsonLd),
          }}
        />
      ) : null}
      <FaqExplorerView
        categories={faqData.categories}
        items={faqData.items}
        initialCategorySlug={sp?.category ?? "ALL"}
      />
    </>
  );
}
