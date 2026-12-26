import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicOwnerProfileCard } from "@/components/owner/public-owner-profile-card";
import { getPublicOwnerAdvertiserProfile } from "@/modules/owner/service";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ publicIdentifier: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { publicIdentifier } = await params;
  const profile = await getPublicOwnerAdvertiserProfile(publicIdentifier);
  if (!profile) {
    return { title: { absolute: "Owner Profile Unavailable | property25" }, robots: { index: false, follow: false } };
  }
  return {
    title: {
      absolute: `${profile.displayName} — ${profile.isVerifiedOwner ? "Verified Property Owner" : "Property Owner"} | property25`,
    },
    description:
      profile.bio ??
      `Inspect residential and commercial listings shared by ${profile.displayName} on property25.`,
  };
}

export default async function PublicOwnerProfilePage({ params }: PageProps) {
  const { publicIdentifier } = await params;
  const profile = await getPublicOwnerAdvertiserProfile(publicIdentifier);
  if (!profile) {
    notFound();
  }
  return <PublicOwnerProfileCard profile={profile} />;
}
