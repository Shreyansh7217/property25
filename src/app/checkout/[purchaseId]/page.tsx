import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CheckoutWorkspace } from "@/components/billing/pricing-and-checkout-ui";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getAuthorizedPurchaseDetail } from "@/modules/billing/checkout-and-subscription";
import {
  BillingNotFoundError,
  BillingRolloutLockedError,
} from "@/modules/billing/errors";
import { isTestGatewaySimulatorEnabled } from "@/modules/billing/razorpay-adapter";
import { isMonetizationFeatureEnabled } from "@/modules/billing/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout | property25",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ purchaseId: string }>;
}) {
  const enabled = await isMonetizationFeatureEnabled("payments_and_checkout");
  if (!enabled) {
    notFound();
  }

  const { purchaseId } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/checkout/${purchaseId}`)}`);
  }

  try {
    const detail = await getAuthorizedPurchaseDetail(actor, purchaseId);
    return (
      <CheckoutWorkspace
        initialPurchase={JSON.parse(JSON.stringify(detail.purchase))}
        initialEntitlements={JSON.parse(JSON.stringify(detail.entitlements))}
        initialInvoice={JSON.parse(JSON.stringify(detail.invoice))}
        testSimulatorEnabled={isTestGatewaySimulatorEnabled()}
        gatewayMode={detail.gatewayStatus.status}
      />
    );
  } catch (error) {
    if (
      error instanceof BillingRolloutLockedError ||
      error instanceof BillingNotFoundError ||
      error instanceof AuthorizationError
    ) {
      notFound();
    }
    throw error;
  }
}
