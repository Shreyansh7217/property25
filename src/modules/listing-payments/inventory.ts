import type { AuthorizationActor } from "@/lib/auth/session";
import { listManagedProperties } from "@/modules/properties/posting-service";
import { ListingItem, ListingOrder } from "./models";
import { requireListingBroker } from "./service";
import { prisma } from "@/lib/db/client";
export async function brokerInventory(
  actor: AuthorizationActor,
  query: URLSearchParams,
) {
  await requireListingBroker(actor);
  const paymentFilter = query.get("status");
  const listingStatus =
    paymentFilter === "PUBLISHED" || paymentFilter === "APPROVED"
      ? "ACTIVE"
      : paymentFilter === "PENDING_APPROVAL"
        ? "PENDING_MODERATION"
        : paymentFilter;
  let paymentPropertyIds: string[] | undefined;
  if (
    ["PENDING_PAYMENT", "PAYMENT_FAILED", "PAYMENT_COMPLETED"].includes(
      listingStatus ?? "",
    )
  ) {
    const statuses: ("FAILED" | "CAPTURED" | "CREATING" | "PENDING")[] =
      listingStatus === "PAYMENT_FAILED"
        ? ["FAILED"]
        : listingStatus === "PAYMENT_COMPLETED"
          ? ["CAPTURED"]
          : ["CREATING", "PENDING"];
    const orders = await ListingOrder.find({
      brokerId: actor.userId!,
      status: { $in: statuses },
    })
      .select("_id")
      .lean();
    paymentPropertyIds = (
      await ListingItem.find({
        orderId: { $in: orders.map((o) => o._id) },
        status: listingStatus === "PAYMENT_COMPLETED" ? "PAID" : "PENDING",
      })
        .select("propertyId")
        .lean()
    ).map((i) => i.propertyId);
  }
  const data = await listManagedProperties(actor, {
    ids: paymentPropertyIds,
    statuses:
      query.get("eligible") === "true"
        ? ["DRAFT", "REJECTED", "CHANGES_REQUESTED"]
        : undefined,
    status:
      query.get("eligible") === "true"
        ? undefined
        : ["PENDING_PAYMENT", "PAYMENT_FAILED", "PAYMENT_COMPLETED"].includes(
              listingStatus ?? "",
            )
          ? undefined
          : (listingStatus ?? undefined),
    q: query.get("q") ?? undefined,
    page: Number(query.get("page") ?? 1),
    pageSize: 20,
    sort: query.get("sort") ?? undefined,
  });
  const ids = data.items.map((p) => p.id);
  const items = await ListingItem.find({ propertyId: { $in: ids } }).lean();
  const orders = await ListingOrder.find({
    _id: { $in: items.map((i) => i.orderId) },
  }).lean();
  const created = await prisma.property.findMany({
    where: { id: { in: ids } },
    select: { id: true, createdAt: true },
  });
  const rows = data.items.map((p) => {
    const item = items.find((i) => i.propertyId === p.id);
    const order = orders.find((o) => o._id === item?.orderId);
    const paymentStatus =
      order?.status === "FAILED"
        ? "PAYMENT_FAILED"
        : item?.status === "PAID"
          ? "PAYMENT_COMPLETED"
          : item?.status === "PENDING"
            ? "PENDING_PAYMENT"
            : null;
    return {
      ...p,
      paymentStatus,
      paymentOrderId: order?._id ?? null,
      createdAt:
        created.find((r) => r.id === p.id)?.createdAt.toISOString() ?? null,
    };
  });
  return { ...data, items: rows };
}
