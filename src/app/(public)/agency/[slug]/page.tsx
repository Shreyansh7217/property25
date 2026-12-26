import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicAgencyProfileCard } from "@/components/broker/public-broker-agency-cards";
import { getPublicAgencyProfile } from "@/modules/agency/service";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const agency = await getPublicAgencyProfile(slug);
  if (!agency) {
    return {
      title: { absolute: "Agency Profile Unavailable | property25" },
      robots: { index: false, follow: false },
    };
  }
  return {
    title: { absolute: `${agency.name} — Verified Real Estate Agency | property25` },
    description:
      agency.description ??
      `Explore residential and commercial listings represented by ${agency.name} on property25.`,
  };
}

export default async function PublicAgencyProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const agency = await getPublicAgencyProfile(slug);
  if (!agency) {
    notFound();
  }
  return <PublicAgencyProfileCard agency={agency} />;
}
