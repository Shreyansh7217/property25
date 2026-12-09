import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, MailPlus } from "lucide-react";
import { AgencyAssignmentsConsole } from "@/components/broker/agency-assignments-console";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getBrokerAgencyContext,
  listAgencyPropertyAssignments,
  requireVerifiedBrokerOrOnboardingUser,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export default async function BrokerAgencyAssignmentsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fagency%2Fassignments");
  }

  try {
    await requireVerifiedBrokerOrOnboardingUser(actor);
    const agency = await getBrokerAgencyContext(actor);

    if (!agency) {
      return (
        <EmptyState
          icon={Building2}
          title="No Agency Inventory to Assign"
          description="Property agent assignments are enabled once you belong to a real estate agency organization."
          actions={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="accent">
                <Link href="/dashboard/broker/agency">
                  Establish Agency Profile
                </Link>
              </Button>
              <Button asChild variant="outline" className="gap-1.5">
                <Link href="/dashboard/broker/agency/invitations">
                  <MailPlus className="h-4 w-4" />
                  <span>Accept Invitation</span>
                </Link>
              </Button>
            </div>
          }
        />
      );
    }

    const data = await listAgencyPropertyAssignments(actor, agency.id);
    return <AgencyAssignmentsConsole initialData={data} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/broker");
    }
    throw error;
  }
}
