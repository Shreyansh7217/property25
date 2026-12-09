import { notFound, redirect } from "next/navigation";
import { BrokerPropertyCockpit } from "@/components/broker/broker-property-cockpit";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAgencyTeamAndInvitations } from "@/modules/agency/service";
import { getBrokerPropertyDetail } from "@/modules/broker/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import { AGENCY_ROLE_LABELS } from "@/validations/broker-dashboard";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function BrokerPropertyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/dashboard/broker/properties/${id}`)}`,
    );
  }

  try {
    const detail = await getBrokerPropertyDetail(actor, id);
    let eligibleAgents: Array<{
      userId: string;
      fullName: string;
      roleLabel: string;
    }> = [];

    if (detail.canReassign && detail.organization) {
      const team = await listAgencyTeamAndInvitations(
        actor,
        detail.organization.id,
      ).catch(() => null);
      if (team) {
        eligibleAgents = team.members
          .filter((m) => m.status === "ACTIVE" && m.role !== "STAFF")
          .map((m) => ({
            userId: m.userId,
            fullName: m.fullName,
            roleLabel: AGENCY_ROLE_LABELS[m.role].label,
          }));
      }
    }

    return (
      <BrokerPropertyCockpit
        initialDetail={detail}
        eligibleAgents={eligibleAgents}
      />
    );
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/broker");
    }
    throw error;
  }
}
