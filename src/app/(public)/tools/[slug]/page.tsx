import { permanentRedirect } from "next/navigation";

const VALID_TOOL_SLUGS = new Set([
  "emi-calculator",
  "affordability-calculator",
  "down-payment-calculator",
  "buying-cost-calculator",
  "stamp-duty-calculator",
  "area-converter",
  "rental-yield-calculator",
  "home-loan-comparison",
]);

export default async function ToolsSlugRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (VALID_TOOL_SLUGS.has(slug)) {
    permanentRedirect(`/resources/${slug}`);
  }
  permanentRedirect("/resources");
}
