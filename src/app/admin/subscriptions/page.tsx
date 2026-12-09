import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import { AdminSubscriptionsConsole } from "@/components/admin/admin-subscriptions-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminSubscriptions } from "@/modules/billing/checkout-and-subscription";
import { BillingRolloutLockedError } from "@/modules/billing/errors";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage() {
  try {
    const subscriptions = await listAdminSubscriptions(await getCurrentActor());
    return (
      <AdminSubscriptionsConsole
        initialSubscriptions={JSON.parse(JSON.stringify(subscriptions))}
      />
    );
  } catch (error) {
    if (error instanceof BillingRolloutLockedError) {
      return (
        <AdminMonetizationLockedScreen
          areaTitle="Subscription Management"
          featureKey="subscriptions_management"
        />
      );
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Subscription Management" />;
    }
    throw error;
  }
}
