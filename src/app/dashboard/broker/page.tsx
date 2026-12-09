import Link from "next/link";
import { listingPaymentHistory } from "@/modules/listing-payments/service";
import { listManagedProperties } from "@/modules/properties/posting-service";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BrokerOverviewView } from "@/components/broker/broker-overview-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBrokerDashboardOverview } from "@/modules/broker/service";
import { isFeatureEnabledServer } from "@/modules/features/service";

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
    const overview = await getBrokerDashboardOverview(actor);
    const [payments, added] = await Promise.all([
      listingPaymentHistory(actor),
      listManagedProperties(actor, { sort: "created_desc", pageSize: 4 }),
    ]);
    return (
      <div className="space-y-6">
        <BrokerOverviewView initialOverview={overview} />
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-2xl border bg-white p-6">
            <h2 className="mb-4 font-display text-lg font-semibold">
              Recently added properties
            </h2>
            {added.items.length ? (
              added.items.map((property) => (
                <Link
                  key={property.id}
                  href={`/dashboard/broker/properties/${property.id}`}
                  className="block border-t py-4 text-sm"
                >
                  <span className="font-medium">{property.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {property.locality}, {property.city}
                  </span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No properties added yet.
              </p>
            )}
          </section>
          <section className="rounded-2xl border bg-white p-6">
            <div className="mb-4 flex justify-between">
              <h2 className="font-display text-lg font-semibold">
                Recent payments
              </h2>
              <Link
                className="text-sm text-[#6B1D2F]"
                href="/dashboard/broker/payments"
              >
                View all
              </Link>
            </div>
            {payments.items.slice(0, 4).map((payment) => (
              <Link
                key={payment._id}
                href={`/dashboard/broker/payments/${payment._id}`}
                className="flex justify-between gap-3 border-t py-4 text-sm"
              >
                <span>
                  {payment.propertyIds.length} listings ·{" "}
                  {payment.status.toLowerCase()}
                </span>
                <span className="font-semibold">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                  }).format(payment.totalPaise / 100)}
                </span>
              </Link>
            ))}
            {!payments.items.length && (
              <p className="text-sm text-muted-foreground">
                No listing payments yet.
              </p>
            )}
          </section>
        </div>
      </div>
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
