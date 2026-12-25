import { redirect } from "next/navigation";
import { BrokerAnalyticsView } from "@/components/broker/broker-analytics-view";
import {
  computeCommercialExpenditureSummary,
  type BrokerCommercialExpenditureSummary,
} from "@/lib/analytics/broker-metric-dictionary";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBrokerAnalyticsOverview } from "@/modules/broker/service";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";
import { getBrokerCrmAnalytics } from "@/modules/crm/lead-crm-service";
import { ListingOrder } from "@/modules/listing-payments/models";
import { initializeListingPayments } from "@/modules/listing-payments/service";

export const dynamic = "force-dynamic";

async function loadOptionalBrokerExpenditureByRange(
  userId: string
): Promise<Record<7 | 30 | 90, BrokerCommercialExpenditureSummary> | null> {
  try {
    await initializeListingPayments();
    const orders = await ListingOrder.find({
      brokerId: userId,
      status: { $in: ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"] },
    })
      .select("status purchaseKind totalPaise createdAt capturedAt")
      .lean();
    const now = new Date();
    return {
      7: computeCommercialExpenditureSummary(orders, 7, now),
      30: computeCommercialExpenditureSummary(orders, 30, now),
      90: computeCommercialExpenditureSummary(orders, 90, now),
    };
  } catch {
    // Gracefully return null when MongoDB or billing store is unavailable
    return null;
  }
}

export default async function BrokerAnalyticsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fanalytics");
  }

  try {
    const [initialData, crmAnalytics, cms, expenditureByRange] =
      await Promise.all([
        getBrokerAnalyticsOverview(actor, { rangeDays: 30 }),
        getBrokerCrmAnalytics(actor, 30),
        getPublishedBrokerDashboardCmsConfig(),
        loadOptionalBrokerExpenditureByRange(actor.userId),
      ]);

    return (
      <BrokerAnalyticsView
        initialData={initialData}
        initialCrmAnalytics={crmAnalytics}
        initialExpenditureByRange={expenditureByRange}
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
