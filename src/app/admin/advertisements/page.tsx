import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminAdvertisementsConsole } from "@/components/admin/admin-advertisements-console";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  listAdCampaignsForActor,
  listAdSlots,
} from "@/modules/advertisements/service";
import { BillingRolloutLockedError } from "@/modules/billing/errors";

export const dynamic = "force-dynamic";

export default async function AdminAdvertisementsPage() {
  const actor = await getCurrentActor();
  try {
    const [slots, campaigns] = await Promise.all([
      listAdSlots(actor),
      listAdCampaignsForActor(actor),
    ]);
    return (
      <AdminAdvertisementsConsole
        initialSlots={JSON.parse(JSON.stringify(slots))}
        initialCampaigns={JSON.parse(JSON.stringify(campaigns))}
      />
    );
  } catch (error) {
    if (error instanceof BillingRolloutLockedError) {
      return (
        <AdminMonetizationLockedScreen
          areaTitle="Advertisement Management"
          featureKey="advertisement_management"
        />
      );
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Advertisement Management" />;
    }
    throw error;
  }
}
