import { AdminShell } from "@/components/admin/admin-shell";
import { ListingPricingEditor } from "@/components/admin/listing-pricing-editor";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getAdminListingPaymentsOverview,
  manageListingPricing,
} from "@/modules/listing-payments/admin";

export const dynamic = "force-dynamic";

export default async function Page() {
  const actor = await getCurrentActor();
  const [config, overview] = await Promise.all([
    manageListingPricing(actor),
    getAdminListingPaymentsOverview(actor),
  ]);
  return (
    <AdminShell
      title="Paid Listing Pricing & Orders"
      eyebrow="Monetization Control Center · Listing Fees"
      description="Inspect fixed Broker ₹25 / Owner ₹99 listing fee schedules, configure explicitly disclosed tax labels, monitor paid listing periods, and recover interrupted gateway orders."
    >
      <ListingPricingEditor
        initial={{
          unitAmountPaise: config!.unitAmountPaise,
          maxProperties: config!.maxProperties,
          taxBasisPoints: config!.taxBasisPoints,
          taxLabel: config!.taxLabel,
        }}
        overview={overview}
      />
    </AdminShell>
  );
}
