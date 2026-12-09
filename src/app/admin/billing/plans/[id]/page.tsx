import { notFound } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminBillingPlansConsole } from "@/components/admin/admin-billing-plans-console";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  BillingNotFoundError,
  BillingRolloutLockedError,
} from "@/modules/billing/errors";
import {
  getAdminCommercialPlanDetail,
  listAdminCommercialPlans,
} from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

export default async function AdminBillingPlanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const actor = await getCurrentActor();

  try {
    const [detail, plans] = await Promise.all([
      getAdminCommercialPlanDetail(actor, id),
      listAdminCommercialPlans(actor),
    ]);
    return (
      <AdminBillingPlansConsole
        initialPlans={JSON.parse(JSON.stringify(plans))}
        mode="detail"
        initialSelectedPlan={JSON.parse(JSON.stringify(detail))}
      />
    );
  } catch (error) {
    if (error instanceof BillingRolloutLockedError) {
      return (
        <AdminMonetizationLockedScreen
          areaTitle="Commercial Plan Detail"
          featureKey="subscriptions_management"
        />
      );
    }
    if (error instanceof BillingNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Commercial Plan Detail" />;
    }
    throw error;
  }
}
