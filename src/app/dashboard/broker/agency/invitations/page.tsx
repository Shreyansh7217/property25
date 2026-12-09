import { redirect } from "next/navigation";
import { AgencyInvitationsConsole } from "@/components/broker/agency-invitations-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listIncomingInvitationsForActor } from "@/modules/agency/service";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function BrokerAgencyInvitationsPage({
  searchParams,
}: PageProps) {
  const { token } = await searchParams;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    const nextUrl = token
      ? `/dashboard/broker/agency/invitations?token=${encodeURIComponent(token)}`
      : "/dashboard/broker/agency/invitations";
    redirect(`/login?redirectTo=${encodeURIComponent(nextUrl)}`);
  }

  try {
    const [incoming, cms] = await Promise.all([
      listIncomingInvitationsForActor(actor),
      getPublishedBrokerDashboardCmsConfig(),
    ]);

    return (
      <AgencyInvitationsConsole
        initialIncoming={incoming}
        initialToken={typeof token === "string" ? token : ""}
        invitationGuidance={cms.config.invitationGuidance}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
