import mongoose from "mongoose";
import { prisma } from "@/lib/db/client";
import { getMongoTransactionSession } from "@/lib/db/mongoose-adapter";
import { ListingPeriod } from "./models";
import { ListingPaymentError, listingPeriodEnd } from "./rules";

/** Called within the same transaction as capture/publication. Every grant is immutable by order/property. */
export async function grantListingPeriods(order: { _id: string; propertyIds: string[]; accountType?: string; purchaseKind?: string }, now = new Date()) {
  const session = getMongoTransactionSession();
  for (const propertyId of order.propertyIds) {
    const property = await prisma.property.findUniqueOrThrow({ where: { id: propertyId } });
    const renewal = order.purchaseKind === "RENEWAL";
    const startsAt = renewal && property.publishedAt && ["ACTIVE", "PAUSED", "EXPIRED", "UNDER_OFFER"].includes(property.status)
      ? new Date(Math.max(now.getTime(), property.expiresAt?.getTime() ?? 0)) : null;
    const expiresAt = startsAt ? listingPeriodEnd(startsAt) : null;
    await ListingPeriod.create([{ orderId: order._id, propertyId, accountType: order.accountType === "OWNER" ? "OWNER" : "BROKER", status: startsAt ? "ACTIVE" : "READY", startsAt, expiresAt, previousExpiresAt: property.expiresAt ?? null }], { session });
    if (expiresAt) await prisma.property.update({ where: { id: propertyId }, data: { expiresAt, ...(property.status === "EXPIRED" ? { status: "ACTIVE" } : {}) } });
  }
}

export async function activateListingPeriod(propertyId: string, now = new Date()) {
  if (mongoose.connection.readyState !== 1) return {};
  const session = getMongoTransactionSession();
  const period = await ListingPeriod.findOne({ propertyId, status: "READY" }).sort({ createdAt: 1 }).session(session ?? null).lean();
  if (!period) return {};
  const startsAt = now;
  const expiresAt = listingPeriodEnd(startsAt);
  const claimed = await ListingPeriod.updateOne({ _id: period._id, status: "READY" }, { $set: { status: "ACTIVE", startsAt, expiresAt } }, { session });
  if (!claimed.modifiedCount) throw new ListingPaymentError("Listing period changed. Retry publication.", 409);
  return { expiresAt };
}

export async function listingPeriodState(propertyId: string, now = new Date()) {
  const session = getMongoTransactionSession();
  const period = await ListingPeriod.findOne({propertyId,status:"READY"}).sort({createdAt:1}).session(session ?? null).lean()
    ?? await ListingPeriod.findOne({propertyId,status:"ACTIVE"}).sort({expiresAt:-1,createdAt:-1}).session(session ?? null).lean();
  return { period, paid: Boolean(period && (period.status === "READY" || (period.expiresAt && period.expiresAt > now))), expired: Boolean(period?.expiresAt && period.expiresAt <= now) };
}

export async function refundListingPeriods(orderId: string) {
  const session = getMongoTransactionSession();
  const periods = await ListingPeriod.find({ orderId, status: { $ne: "REVOKED" } }).session(session ?? null).lean();
  for (const period of periods) {
    if (period.expiresAt) await prisma.property.updateMany({ where: { id: period.propertyId, expiresAt: period.expiresAt }, data: { expiresAt: period.previousExpiresAt ?? new Date(0) } });
  }
  await ListingPeriod.updateMany({ orderId }, { $set: { status: "REVOKED" } }, { session });
}

export async function assertCurrentListingPayment(propertyId: string) {
  const state = await listingPeriodState(propertyId);
  if (!state.paid) throw new ListingPaymentError("This property needs a new 30-day listing payment. Open listing checkout to renew.", 402, "LISTING_PAYMENT_REQUIRED");
}
