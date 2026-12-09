import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CustomerBillingPanel } from "@/components/billing/pricing-and-checkout-ui";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getCustomerBillingAccountOverview } from "@/modules/billing/checkout-and-subscription";
import { BillingRolloutLockedError } from "@/modules/billing/errors";
import { isMonetizationFeatureEnabled } from "@/modules/billing/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account Billing & Subscriptions | property25",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardBillingPage() {
  const enabled = await isMonetizationFeatureEnabled("subscriptions_management");
  if (!enabled) {
    notFound();
  }

  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbilling");
  }

  const defaultOrgId =
    actor.organizations.find((o) => o.isActive)?.organizationId ?? null;

  try {
    const overview = await getCustomerBillingAccountOverview(actor, defaultOrgId);
    return (
      <CustomerBillingPanel
        subscriptions={JSON.parse(JSON.stringify(overview.subscriptions))}
        entitlements={JSON.parse(JSON.stringify(overview.entitlements))}
        purchases={JSON.parse(JSON.stringify(overview.purchases))}
        invoices={JSON.parse(JSON.stringify(overview.invoices))}
      />
    );
  } catch (error) {
    if (
      error instanceof BillingRolloutLockedError ||
      error instanceof AuthorizationError
    ) {
      notFound();
    }
    throw error;
  }
}
