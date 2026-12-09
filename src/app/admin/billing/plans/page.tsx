import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminBillingPlansConsole } from "@/components/admin/admin-billing-plans-console";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { BillingRolloutLockedError } from "@/modules/billing/errors";
import { listAdminCommercialPlans } from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

export default async function AdminBillingPlansPage() {
  try {
    const plans = await listAdminCommercialPlans(await getCurrentActor());
    return (
      <AdminBillingPlansConsole
        initialPlans={JSON.parse(JSON.stringify(plans))}
        mode="list"
      />
    );
  } catch (error) {
    if (error instanceof BillingRolloutLockedError) {
      return (
        <AdminMonetizationLockedScreen
          areaTitle="Commercial Plan Management"
          featureKey="subscriptions_management"
        />
      );
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Commercial Plan Management" />;
    }
    throw error;
  }
}
