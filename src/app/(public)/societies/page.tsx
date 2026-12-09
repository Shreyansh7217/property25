import type { Metadata } from "next";
import { isSocietyEngineRolloutEnabled } from "@/lib/societies/rollout-gate";
import { searchPublicSocieties } from "@/modules/societies/service";
import { PublicSocietyRolloutLockedScreen } from "@/components/societies/society-rollout-locked";
import { SocietyDirectoryView } from "@/components/societies/society-public-views";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const enabled = isSocietyEngineRolloutEnabled();
  return {
    title: "Housing Societies & Residential Communities | property25",
    description:
      "Explore verified residential housing societies, amenities, and active published listings across India on property25.",
    robots: enabled
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default async function PublicSocietiesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isSocietyEngineRolloutEnabled()) {
    return <PublicSocietyRolloutLockedScreen />;
  }

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const city = typeof sp.city === "string" ? sp.city : undefined;
  const locality = typeof sp.locality === "string" ? sp.locality : undefined;

  const data = await searchPublicSocieties({ q, city, locality, page: 1, pageSize: 24 });
  return <SocietyDirectoryView items={data.items} totalCount={data.totalCount} />;
}
