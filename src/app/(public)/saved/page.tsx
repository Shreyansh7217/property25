import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountSavedPage } from "@/components/dashboard/account-saved-page";
import { Container } from "@/components/layout/primitives";
import { DeviceSavedProperties, RefreshAfterMerge } from "@/components/property/device-saved-properties";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const metadata: Metadata = {
  title: "Saved properties",
  description: "Your saved properties, searches and recently viewed listings.",
  robots: { index: false, follow: false },
};

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ purpose?: string }> }) {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated) return <DeviceSavedProperties />;

  const enabled = await Promise.all([
    isFeatureEnabledServer("buyer_dashboard"),
    isFeatureEnabledServer("tenant_dashboard"),
  ]);
  if (!enabled.includes(true)) notFound();

  return (
    <Container width="standard" className="py-8 [&>div]:max-w-none">
      <RefreshAfterMerge />
      <AccountSavedPage actor={actor} purpose={(await searchParams).purpose} />
    </Container>
  );
}
