import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrokerUpcomingFeaturesDirectory } from "@/components/broker/broker-upcoming-features-directory";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { requireVerifiedBrokerOrOnboardingUser } from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Upcoming Features | Property25 Broker Workspace",
  robots: { index: false, follow: false },
};

export default async function BrokerUpcomingFeaturesPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fupcoming-features");
  }

  try {
    await requireVerifiedBrokerOrOnboardingUser(actor);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }

  return <BrokerUpcomingFeaturesDirectory />;
}
