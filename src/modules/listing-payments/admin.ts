import { z } from "zod";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import {
  withMongoTransaction,
  getMongoTransactionSession,
} from "@/lib/db/mongoose-adapter";
import { ListingPricing, ListingOrder, ListingPeriod, OwnerEntitlement } from "./models";
import { initializeListingPayments, getListingPricing } from "./service";
import Razorpay from "razorpay";
import { ListingPaymentError } from "./rules";
export const listingPricingUpdateSchema = z
  .object({
    unitAmountPaise: z.literal(2500),
    maxProperties: z.literal(100),
    taxBasisPoints: z.number().int().min(0).max(10000),
    taxLabel: z.string().trim().min(3).max(100),
  })
  .strict()
  .refine(
    (v) => !v.taxBasisPoints || v.taxLabel !== "No additional tax configured",
    { message: "Disclose the configured tax with an appropriate label." },
  );
export async function manageListingPricing(
  actor: AuthorizationActor,
  input?: unknown,
) {
  assertPermission(actor, "admin:manage_system_settings");
  if (input === undefined) return getListingPricing();
  const update = listingPricingUpdateSchema.parse(input);
  await initializeListingPayments();
  return withMongoTransaction(async () => {
    const before = await ListingPricing.findById("default")
      .session(getMongoTransactionSession() ?? null)
      .lean();
    const result = await ListingPricing.findByIdAndUpdate(
      "default",
      { $set: update },
      {
        upsert: true,
        returnDocument: "after",
        session: getMongoTransactionSession(),
      },
    ).lean();
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "listing_pricing.updated",
        entityType: "ListingPricing",
        entityId: "default",
        previousState: before,
        nextState: update,
      },
    });
    return result;
  });
}
export async function recoverListingGatewayOrder(
  actor: AuthorizationActor,
  input: unknown,
) {
  assertPermission(actor, "admin:manage_system_settings");
  const data = z
    .object({
      localOrderId: z.string().uuid(),
      razorpayOrderId: z.string().regex(/^order_[A-Za-z0-9]+$/),
    })
    .strict()
    .parse(input);
  await initializeListingPayments();
  const order = await ListingOrder.findOne({
    _id: data.localOrderId,
    status: "CREATING",
  }).lean();
  if (!order)
    throw new ListingPaymentError(
      "Only an order awaiting gateway reconciliation can be attached.",
      409,
    );
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || keyId !== order.keyId)
    throw new ListingPaymentError(
      "Matching merchant credentials are required.",
      503,
    );
  const remote = await new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  }).orders.fetch(data.razorpayOrderId);
  if (
    remote.receipt !== order._id ||
    Number(remote.amount) !== order.totalPaise ||
    remote.currency !== "INR" ||
    remote.notes?.localOrderId !== order._id
  )
    throw new ListingPaymentError(
      "Gateway order receipt, amount, currency, or metadata does not match.",
      409,
    );
  return withMongoTransaction(async () => {
    const result = await ListingOrder.findOneAndUpdate(
      { _id: order._id, status: "CREATING" },
      {
        $set: { razorpayOrderId: remote.id, status: "PENDING" },
        $unset: { failureReason: 1 },
      },
      { returnDocument: "after", session: getMongoTransactionSession() },
    ).lean();
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "listing_payment.gateway_order_recovered",
        entityType: "ListingPaymentOrder",
        entityId: order._id,
        nextState: { razorpayOrderId: remote.id },
      },
    });
    return result;
  });
}

export interface AdminListingPaymentsOverviewDto {
  summary: {
    totalOrders: number;
    capturedOrders: number;
    pendingOrCreatingOrders: number;
    failedOrders: number;
    capturedBrokerPaise: number;
    capturedOwnerPaise: number;
    activeListingPeriods: number;
    reusableOwnerEntitlements: number;
  };
  recentOrders: Array<{
    id: string;
    brokerId: string;
    accountType: string;
    purchaseKind: string;
    listingDays: number;
    propertyCount: number;
    totalPaise: number;
    taxPaise: number;
    status: string;
    razorpayOrderId: string | null;
    paymentId: string | null;
    failureReason: string | null;
    createdAt: string;
    capturedAt: string | null;
  }>;
}

export async function getAdminListingPaymentsOverview(
  actor: AuthorizationActor,
): Promise<AdminListingPaymentsOverviewDto> {
  assertPermission(actor, "admin:manage_system_settings");
  try {
    await initializeListingPayments();
    const [orders, activeListingPeriods, reusableOwnerEntitlements] = await Promise.all([
      ListingOrder.find({}).sort({ createdAt: -1 }).limit(100).lean(),
      ListingPeriod.countDocuments({ status: "ACTIVE" }),
      OwnerEntitlement.countDocuments({ status: { $in: ["AVAILABLE", "ALLOCATED"] } }),
    ]);

    let capturedOrders = 0;
    let pendingOrCreatingOrders = 0;
    let failedOrders = 0;
    let capturedBrokerPaise = 0;
    let capturedOwnerPaise = 0;

    for (const o of orders) {
      if (o.status === "CAPTURED") {
        capturedOrders += 1;
        if (o.accountType === "OWNER") capturedOwnerPaise += o.totalPaise;
        else capturedBrokerPaise += o.totalPaise;
      } else if (o.status === "PENDING" || o.status === "CREATING") {
        pendingOrCreatingOrders += 1;
      } else if (o.status === "FAILED") {
        failedOrders += 1;
      }
    }

    return {
      summary: {
        totalOrders: orders.length,
        capturedOrders,
        pendingOrCreatingOrders,
        failedOrders,
        capturedBrokerPaise,
        capturedOwnerPaise,
        activeListingPeriods,
        reusableOwnerEntitlements,
      },
      recentOrders: orders.slice(0, 30).map((o) => ({
        id: String(o._id),
        brokerId: String(o.brokerId),
        accountType: String(o.accountType ?? "BROKER"),
        purchaseKind: String(o.purchaseKind ?? "INITIAL"),
        listingDays: Number(o.listingDays ?? 30),
        propertyCount: Array.isArray(o.propertyIds) ? o.propertyIds.length : 0,
        totalPaise: Number(o.totalPaise ?? 0),
        taxPaise: Number(o.taxPaise ?? 0),
        status: String(o.status),
        razorpayOrderId: o.razorpayOrderId ? String(o.razorpayOrderId) : null,
        paymentId: o.paymentId ? String(o.paymentId) : null,
        failureReason: o.failureReason ? String(o.failureReason) : null,
        createdAt: o.createdAt ? new Date(o.createdAt).toISOString() : new Date().toISOString(),
        capturedAt: o.capturedAt ? new Date(o.capturedAt).toISOString() : null,
      })),
    };
  } catch {
    return {
      summary: {
        totalOrders: 0,
        capturedOrders: 0,
        pendingOrCreatingOrders: 0,
        failedOrders: 0,
        capturedBrokerPaise: 0,
        capturedOwnerPaise: 0,
        activeListingPeriods: 0,
        reusableOwnerEntitlements: 0,
      },
      recentOrders: [],
    };
  }
}
