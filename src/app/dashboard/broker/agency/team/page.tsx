import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, MailPlus } from "lucide-react";
import { AgencyTeamConsole } from "@/components/broker/agency-team-console";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getBrokerAgencyContext,
  listAgencyTeamAndInvitations,
  requireVerifiedBrokerOrOnboardingUser,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export default async function BrokerAgencyTeamPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fagency%2Fteam");
  }

  try {
    await requireVerifiedBrokerOrOnboardingUser(actor);
    const agency = await getBrokerAgencyContext(actor);

    if (!agency) {
      return (
        <EmptyState
          icon={Building2}
          title="No Active Real Estate Agency Workspace"
          description="You are currently operating as an independent broker. Establish an agency profile or accept a team invitation to manage multi-agent members and invitations."
          actions={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="accent">
                <Link href="/dashboard/broker/agency">
                  Create Real Estate Agency
                </Link>
              </Button>
              <Button asChild variant="outline" className="gap-1.5">
                <Link href="/dashboard/broker/agency/invitations">
                  <MailPlus className="h-4 w-4" />
                  <span>Check Invitations</span>
                </Link>
              </Button>
            </div>
          }
        />
      );
    }

    const team = await listAgencyTeamAndInvitations(actor, agency.id);
    return <AgencyTeamConsole initialTeam={team} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/broker");
    }
    throw error;
  }
}
