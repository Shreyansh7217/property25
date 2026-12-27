import Link from "next/link";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import {
  ListingOrder,
  ListingItem,
  OwnerEntitlementEvent,
} from "@/modules/listing-payments/models";
import { initializeListingPayments } from "@/modules/listing-payments/service";
import { formatCodeWords } from "@/lib/property/listing-words";
export async function PropertyListingPaymentPanel({
  propertyId,
}: {
  propertyId: string;
}) {
  assertPermission(await getCurrentActor(), "property:moderate");
  await initializeListingPayments();
  const item = await ListingItem.findOne({ propertyId }).lean();
  const history = await OwnerEntitlementEvent.find({ propertyId })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const orderIds = [
    ...new Set([
      ...(item ? [item.orderId] : []),
      ...history
        .map((event) => event.orderId)
        .filter((id): id is string => Boolean(id)),
    ]),
  ];
  if (!orderIds.length) return null;
  const orders = await ListingOrder.find({ _id: { $in: orderIds } }).lean();
  return (
    <section className="mt-6 space-y-3 rounded-2xl border bg-white p-6">
      <h2 className="text-lg font-semibold">
        Listing payment & entitlement history
      </h2>
      {orders.map((order) => (
        <p key={order._id} className="break-words text-sm">
          {order.accountType === "OWNER"
            ? "Self Owner reusable entitlement"
            : "Broker listing allocation"}{" "}
          · {order.status} · ₹{(order.totalPaise / 100).toFixed(2)}
          <br />
          Original order: {order._id}
          <br />
          Payment: {order.paymentId ?? "Awaiting confirmation"}
        </p>
      ))}
      {history.map((event) => (
        <p key={event._id} className="text-xs text-muted-foreground">
          {formatCodeWords(event.action)} ·{" "}
          {event.createdAt.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
          })}
        </p>
      ))}
      <Link
        className="text-sm underline"
        href="/admin/settings/listing-pricing"
      >
        Listing payment administration
      </Link>
    </section>
  );
}
