import { redirect } from "next/navigation";
import { AgencyProfileManager } from "@/components/broker/agency-profile-manager";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getBrokerAgencyContext,
  requireVerifiedBrokerOrOnboardingUser,
} from "@/modules/agency/service";
import { getPropertyPostingSettings } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export default async function BrokerAgencyPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fagency");
  }

  try {
    await requireVerifiedBrokerOrOnboardingUser(actor);
    const [agency, settings] = await Promise.all([
      getBrokerAgencyContext(actor),
      getPropertyPostingSettings(),
    ]);

    return (
      <AgencyProfileManager
        initialAgency={agency}
        canCreateAgency={settings.allowAgencyCreation ?? true}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
