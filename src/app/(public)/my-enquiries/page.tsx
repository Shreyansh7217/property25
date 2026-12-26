import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuyerEnquiriesPageContent } from "@/components/buyer/buyer-enquiries-page";
import { Container } from "@/components/layout/primitives";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const metadata: Metadata = {
  title: "My enquiries",
  description: "Enquiries, callback requests and visit requests you have sent.",
  robots: { index: false, follow: false },
};

export default async function MyEnquiriesPage({ searchParams }: { searchParams: Promise<{ purpose?: string }> }) {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated) redirect("/login?redirectTo=%2Fmy-enquiries");

  const enabled = await Promise.all([
    isFeatureEnabledServer("buyer_dashboard"),
    isFeatureEnabledServer("tenant_dashboard"),
  ]);
  if (!enabled.includes(true)) notFound();

  return (
    <Container width="standard" className="py-8 [&>div]:max-w-none">
      <BuyerEnquiriesPageContent actor={actor} purpose={(await searchParams).purpose} />
    </Container>
  );
}
