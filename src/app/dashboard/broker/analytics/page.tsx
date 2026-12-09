import { redirect } from "next/navigation";
import { BrokerAnalyticsView } from "@/components/broker/broker-analytics-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBrokerAnalyticsOverview } from "@/modules/broker/service";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";
import { getBrokerCrmAnalytics } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export default async function BrokerAnalyticsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fanalytics");
  }

  try {
    const [initialData, crmAnalytics, cms] = await Promise.all([
      getBrokerAnalyticsOverview(actor, { rangeDays: 30 }),
      getBrokerCrmAnalytics(actor, 30),
      getPublishedBrokerDashboardCmsConfig(),
    ]);

    return (
      <BrokerAnalyticsView
        initialData={initialData}
        initialCrmAnalytics={crmAnalytics}
        heading={cms.config.analyticsHeading}
        metricsNote={cms.config.analyticsMetricsNote}
        emptyDescription={cms.config.analyticsEmptyDescription}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
