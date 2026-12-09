import type { Metadata } from "next";
import { ToolsHubClient } from "@/components/calculators/tools-hub-client";
import { getPublicFaqs, listPublicEditorialArticles } from "@/modules/website/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Financial Tools & Real Estate Calculators | property25",
  description:
    "Home Loan EMI & Prepayment Calculator, Affordability Planner, Down Payment Planner, Buying Cost Breakdown, Verified State Stamp Duty Estimator, Area Converter, Rental Yield Calculator, and Home Loan Comparison.",
  alternates: { canonical: "/resources" },
};

export default async function ResourcesIndexPage() {
  let guides: Awaited<ReturnType<typeof listPublicEditorialArticles>>["items"] = [];
  let faqs: Array<{ id: string; question: string; answer: string }> = [];

  try {
    const [guidesRes, faqsRes] = await Promise.all([
      listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
      getPublicFaqs({ featuredOnly: true }),
    ]);
    guides = guidesRes.items;
    faqs = faqsRes.items.slice(0, 5).map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
    }));
  } catch {
    guides = [];
    faqs = [];
  }

  return <ToolsHubClient cms={{ guides, faqs }} />;
}
