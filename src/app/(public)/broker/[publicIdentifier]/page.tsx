import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicBrokerProfileCard } from "@/components/broker/public-broker-agency-cards";
import { getPublicBrokerProfile } from "@/modules/broker/service";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ publicIdentifier: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { publicIdentifier } = await params;
  const profile = await getPublicBrokerProfile(publicIdentifier);
  if (!profile) {
    return {
      title: "Broker Profile Unavailable | property25",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${profile.displayName} — Real Estate Broker | property25`,
    description:
      profile.bio ??
      `Inspect verified residential and commercial listings curated by ${profile.displayName} on property25.`,
  };
}

export default async function PublicBrokerProfilePage({ params }: PageProps) {
  const { publicIdentifier } = await params;
  const profile = await getPublicBrokerProfile(publicIdentifier);
  if (!profile) {
    notFound();
  }
  return <PublicBrokerProfileCard profile={profile} />;
}
