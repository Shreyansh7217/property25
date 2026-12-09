import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentActor } from "@/lib/auth/session";
import { manageListingPricing } from "@/modules/listing-payments/admin";
import { ListingPricingEditor } from "@/components/admin/listing-pricing-editor";
export const dynamic = "force-dynamic";
export default async function Page() {
  const config = await manageListingPricing(await getCurrentActor());
  return (
    <AdminShell
      title="Broker Listing Pricing"
      description="Configure listing fees and explicitly disclosed taxes."
    >
      <ListingPricingEditor
        initial={{
          unitAmountPaise: config!.unitAmountPaise,
          maxProperties: config!.maxProperties,
          taxBasisPoints: config!.taxBasisPoints,
          taxLabel: config!.taxLabel,
        }}
      />
    </AdminShell>
  );
}
