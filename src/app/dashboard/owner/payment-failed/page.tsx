import { requireOwner } from "@/app/dashboard/owner/access";
import { assertRole } from "@/lib/auth/session";
import { requireListingCustomer } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import { getListingPayment } from "@/modules/listing-payments/service";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const actor = await requireOwner("/dashboard/owner/payments");
  assertRole(actor,["OWNER"]);
  await requireListingCustomer(actor);
  const { order } = await searchParams;
  if (!order) redirect("/dashboard/owner/payments");
  return (
    <ListingPaymentDetail
      workspace="owner"
      viewContext="failed"
      initialOrder={JSON.parse(
        JSON.stringify(await getListingPayment(actor, order)),
      )}
    />
  );
}
