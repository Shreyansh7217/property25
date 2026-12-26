import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isSocietyEngineRolloutEnabled } from "@/lib/societies/rollout-gate";
import { getPublicSocietyBySlug } from "@/modules/societies/service";
import { PublicSocietyRolloutLockedScreen } from "@/components/societies/society-rollout-locked";
import { SocietyDetailView } from "@/components/societies/society-public-views";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  if (!isSocietyEngineRolloutEnabled()) {
    return {
      title: { absolute: "Housing Society | property25" },
      robots: { index: false, follow: false },
    };
  }
  const { slug } = await params;
  const detail = await getPublicSocietyBySlug(slug);
  if (!detail) {
    return {
      title: { absolute: "Society Not Found | property25" },
      robots: { index: false, follow: false },
    };
  }
  return {
    title: {
      absolute:
        detail.seoTitle ||
      `${detail.name}, ${detail.localityName}, ${detail.cityName} | property25`,
    },
    description:
      detail.seoDescription ||
      detail.description.slice(0, 155) ||
      `Explore ${detail.name} in ${detail.localityName}, ${detail.cityName} on property25.`,
    robots: { index: true, follow: true },
  };
}

export default async function PublicSocietyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!isSocietyEngineRolloutEnabled()) {
    return <PublicSocietyRolloutLockedScreen />;
  }
  const { slug } = await params;
  const detail = await getPublicSocietyBySlug(slug);
  if (!detail) notFound();
  return <SocietyDetailView society={detail} />;
}
