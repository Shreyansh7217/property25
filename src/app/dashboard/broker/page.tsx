import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BrokerOverviewView } from "@/components/broker/broker-overview-view";
import type { BrokerRecentPaymentSummary } from "@/components/broker/broker-dashboard-primitives";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import type { BrokerOverviewAgenda } from "@/components/broker/broker-overview-sections";
import {
  getBrokerDashboardOverview,
  listBrokerExpiringListings,
} from "@/modules/broker/service";
import {
  listBrokerCallbackRequests,
  listBrokerSiteVisits,
} from "@/modules/crm/broker-schedule-service";
import {
  listBrokerCrmLeads,
  listBrokerFollowUpsWorkspace,
} from "@/modules/crm/lead-crm-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listingPaymentHistory } from "@/modules/listing-payments/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker & Agency Dashboard | property25",
  robots: { index: false, follow: false },
};

/** CRM part of the overview. A failure here must not take the rest of the dashboard down. */
async function loadAgenda(
  actor: Awaited<ReturnType<typeof getCurrentActor>>
): Promise<BrokerOverviewAgenda | null> {
  if (!(await isFeatureEnabledServer("advanced_crm_modules"))) return null;
  try {
    const [leads, followUps, visits, callbacks] = await Promise.all([
      listBrokerCrmLeads(actor, { page: 1, pageSize: 1 }),
      listBrokerFollowUpsWorkspace(actor),
      listBrokerSiteVisits(actor),
      listBrokerCallbackRequests(actor),
    ]);
    const slim = (item: (typeof followUps.overdue)[number]) => ({
      id: item.id,
      leadId: item.leadId,
      contactName: item.contactName,
      propertyTitle: item.propertyTitle,
      dueAt: item.dueAt,
      note: item.note,
      assignedToName: item.assignedToName,
    });
    return {
      followUps: {
        overdue: followUps.overdue.map(slim),
        today: followUps.today.map(slim),
        upcomingCount: followUps.upcoming.length,
      },
      visits,
      callbacks,
      stageCounts: leads.statusCounts,
    };
  } catch (error) {
    if (error instanceof AuthorizationError) throw error;
    console.error("[broker-overview] CRM agenda could not be loaded", error);
    return null;
  }
}

export default async function BrokerDashboardPage() {
  if (!(await isFeatureEnabledServer("broker_agency_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker");
  }

  try {
    const [overview, payments, agenda, expiring] = await Promise.all([
      getBrokerDashboardOverview(actor),
      listingPaymentHistory(actor),
      loadAgenda(actor),
      listBrokerExpiringListings(actor),
    ]);

    const recentPayments: BrokerRecentPaymentSummary[] = payments.items
      .slice(0, 4)
      .map((payment) => ({
        id: String(payment._id),
        propertyCount: Array.isArray(payment.propertyIds)
          ? payment.propertyIds.length
          : 0,
        status: String(payment.status),
        totalPaise: Number(payment.totalPaise ?? 0),
        createdAt:
          payment.createdAt instanceof Date
            ? payment.createdAt.toISOString()
            : typeof payment.createdAt === "string"
              ? payment.createdAt
              : null,
      }));

    return (
      <BrokerOverviewView
        initialOverview={overview}
        recentPayments={recentPayments}
        agenda={agenda}
        expiring={expiring}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
