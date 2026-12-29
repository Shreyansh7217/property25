import { notFound, redirect } from "next/navigation";
import {
  BrokerLeadsConsole,
  type BrokerCrmTab,
  type BrokerLeadUrlFilters,
} from "@/components/broker/broker-leads-console";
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
  listBrokerCallbackRequests,
  listBrokerSiteVisits,
} from "@/modules/crm/broker-schedule-service";
import {
  listBrokerCrmLeads,
  listBrokerFollowUpsWorkspace,
} from "@/modules/crm/lead-crm-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { AGENCY_ROLE_LABELS } from "@/validations/broker-dashboard";
import { LEAD_PIPELINE_STATUSES, LEAD_PRIORITIES } from "@/validations/crm";

type SearchParams = Record<string, string | string[] | undefined>;

function readFilters(params: SearchParams): BrokerLeadUrlFilters {
  const text = (key: string, max: number) => {
    const value = params[key];
    return typeof value === "string" ? value.trim().slice(0, max) : "";
  };
  const oneOf = (key: string, allowed: readonly string[]) => {
    const value = text(key, 40).toUpperCase();
    return allowed.includes(value) ? value : "ALL";
  };
  return {
    q: text("q", 120),
    status: oneOf("status", LEAD_PIPELINE_STATUSES),
    priority: oneOf("priority", LEAD_PRIORITIES),
    followUpFilter: oneOf("followUpFilter", ["DUE_TODAY", "OVERDUE", "UPCOMING"]),
    assignedToUserId: text("assignedToUserId", 60) || "ALL",
    source: text("source", 60) || "ALL",
    city: text("city", 80),
  };
}

async function loadEligibleAgents(actor: Awaited<ReturnType<typeof getCurrentActor>>) {
  const agency = await getBrokerAgencyContext(actor);
  if (!agency || !isAgencyManagerRole(agency.callerMembership.role)) return [];
  const team = await listAgencyTeamAndInvitations(actor, agency.id).catch(() => null);
  return (team?.members ?? [])
    .filter((m) => m.status === "ACTIVE" && m.role !== "STAFF")
    .map((m) => ({
      userId: m.userId,
      fullName: m.fullName,
      roleLabel: AGENCY_ROLE_LABELS[m.role].label,
    }));
}

/** One loader for the four Lead CRM pages. Each page asks only for the records it shows. */
export async function renderBrokerCrmWorkspace({
  tab,
  path,
  searchParams = {},
}: {
  tab: BrokerCrmTab;
  path: string;
  searchParams?: SearchParams;
}) {
  if (!(await isFeatureEnabledServer("advanced_crm_modules"))) notFound();
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(path)}`);
  }

  const filters = readFilters(tab === "pipeline" ? searchParams : {});
  const board = tab === "pipeline" && searchParams.view === "board";
  const needsFollowUps = tab === "followups" || tab === "calendar";
  const needsVisits = tab === "visits" || tab === "calendar";

  try {
    const [crmData, followUps, visits, callbacks, eligibleAgents, brokerCms, crmPortalsCms] =
      await Promise.all([
        listBrokerCrmLeads(actor, {
          ...filters,
          page: 1,
          // The board and the "choose a lead" list need more than one table page.
          pageSize: tab === "pipeline" && !board ? 20 : 50,
        }),
        needsFollowUps ? listBrokerFollowUpsWorkspace(actor) : undefined,
        needsVisits ? listBrokerSiteVisits(actor) : undefined,
        tab === "visits" ? listBrokerCallbackRequests(actor) : undefined,
        loadEligibleAgents(actor),
        getPublishedBrokerDashboardCmsConfig(),
        getPublishedCrmPortalsCmsConfig(),
      ]);

    return (
      <BrokerLeadsConsole
        key={`${tab}:${board}:${JSON.stringify(filters)}`}
        routed
        initialWorkspaceTab={tab}
        initialViewMode={board ? "kanban" : "table"}
        initialFilters={filters}
        crmInitialData={crmData}
        initialFollowUps={followUps}
        visits={visits}
        callbacks={callbacks}
        eligibleAgents={eligibleAgents}
        crmHeading={brokerCms.config.crmHeading}
        crmIntro={brokerCms.config.crmIntro}
        crmEmptyTitle={brokerCms.config.crmEmptyTitle}
        crmEmptyDescription={brokerCms.config.crmEmptyDescription}
        crmPortalsCms={crmPortalsCms.config}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) redirect("/dashboard");
    throw error;
  }
}
