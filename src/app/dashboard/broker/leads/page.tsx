import { notFound, redirect } from "next/navigation";
import { BrokerLeadsConsole } from "@/components/broker/broker-leads-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getBrokerAgencyContext,
  isAgencyManagerRole,
  listAgencyTeamAndInvitations,
} from "@/modules/agency/service";
import {
  getPublishedBrokerDashboardCmsConfig,
  getPublishedCrmPortalsCmsConfig,
} from "@/modules/cms/service";
import {
  listBrokerCrmLeads,
  listBrokerFollowUpsWorkspace,
} from "@/modules/crm/lead-crm-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { AGENCY_ROLE_LABELS } from "@/validations/broker-dashboard";

export const dynamic = "force-dynamic";

export default async function BrokerLeadsPage() {
  if (!(await isFeatureEnabledServer("advanced_crm_modules"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fleads");
  }

  try {
    const [crmData, followUpsData, agency, brokerCms, crmPortalsCms] =
      await Promise.all([
        listBrokerCrmLeads(actor, { page: 1, pageSize: 20 }),
        listBrokerFollowUpsWorkspace(actor),
        getBrokerAgencyContext(actor),
        getPublishedBrokerDashboardCmsConfig(),
        getPublishedCrmPortalsCmsConfig(),
      ]);

    let eligibleAgents: Array<{
      userId: string;
      fullName: string;
      roleLabel: string;
    }> = [];
    if (agency && isAgencyManagerRole(agency.callerMembership.role)) {
      const team = await listAgencyTeamAndInvitations(actor, agency.id).catch(
        () => null,
      );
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
      <BrokerLeadsConsole
        crmInitialData={crmData}
        initialFollowUps={followUpsData}
        eligibleAgents={eligibleAgents}
        crmHeading={brokerCms.config.crmHeading}
        crmIntro={brokerCms.config.crmIntro}
        crmEmptyTitle={brokerCms.config.crmEmptyTitle}
        crmEmptyDescription={brokerCms.config.crmEmptyDescription}
        crmPortalsCms={crmPortalsCms.config}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
