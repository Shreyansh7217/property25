import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BrokerOverviewView } from "@/components/broker/broker-overview-view";
import type { BrokerRecentPaymentSummary } from "@/components/broker/broker-dashboard-primitives";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBrokerDashboardOverview } from "@/modules/broker/service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listingPaymentHistory } from "@/modules/listing-payments/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker & Agency Dashboard | property25",
  robots: { index: false, follow: false },
};

export default async function BrokerDashboardPage() {
  if (!(await isFeatureEnabledServer("broker_agency_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker");
  }

  try {
    const [overview, payments] = await Promise.all([
      getBrokerDashboardOverview(actor),
      listingPaymentHistory(actor),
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
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
