import { grantListingPeriods, listingPeriodState, refundListingPeriods } from "./periods";
import { LISTING_FEES, assertCheckoutCount } from "./rules";
import {
  assertSingleListingAccount,
  ownerEntitlementState,
  assertOwnerSubmission,
} from "./owner-entitlement";
import { OwnerEntitlement, ownerEntitlementModels } from "./models";
import Razorpay from "razorpay";
import { createHash, randomUUID } from "node:crypto";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  getMongoTransactionSession,
  withMongoTransaction,
} from "@/lib/db/mongoose-adapter";
import { prisma } from "@/lib/db/client";
import {
  assertRole,
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { isFeatureEnabledServer } from "@/modules/features/service";
import {
  getEditablePropertyDraft,
  saveOrSubmitPropertyListing,
} from "@/modules/properties/posting-service";
import { propertyPostingMutationSchema } from "@/validations/property-posting";
import {
  getRazorpayConfigStatus,
  verifyRazorpayCheckoutSignatureHmac,
  verifyRazorpayWebhookSignatureHmac,
} from "@/modules/billing/razorpay-adapter";
import {
  ListingPeriod,
  ListingBatch,
  ListingItem,
  ListingOrder,
  ListingPayment,
  ListingPricing,
  ListingSubmission,
  ListingWebhookEvent,
  listingModels,
} from "./models";
import {
  assertCapturedPayment,
  batchInputSchema,
  calculateListingPrice,
  createOrderSchema,
  ListingPaymentError,
  propertyIdsSchema,
  verifyListingPaymentSchema,
} from "./rules";

let initialized: Promise<void> | undefined;
export async function initializeListingPayments() {
  await connectToMongoDB();
  initialized ??= (async () => {
    // Not model.init(): Mongoose starts that by itself when the model is defined and keeps its result.
    // On a cold start the definition can run while the connection is still opening, and the stored
    // failure would then break every payment page until the server restarts.
    for (const model of [...listingModels, ...ownerEntitlementModels]) {
      await model.createCollection();
      await model.ensureIndexes();
    }
  })().catch((error) => {
    initialized = undefined;
    throw error;
  });
  await initialized;
}
export async function requireListingBroker(actor: AuthorizationActor) {
  assertRole(actor, ["BROKER", "AGENCY_ADMIN"]);
  await assertSingleListingAccount(actor);
  assertFutureModuleAvailable(actor, "Broker property listings");
  if (!hasPermission(actor, "property:create_draft"))
    throw new AuthorizationError("Property posting permission is required.");
  if (!(await isFeatureEnabledServer("broker_agency_dashboard")))
    throw new AuthorizationError("The broker workspace is currently disabled.");
  await initializeListingPayments();
  return actor.userId!;
}
export async function requireListingCustomer(actor: AuthorizationActor) {
  if (!actor.roles.includes("OWNER")) return requireListingBroker(actor);
  assertRole(actor, ["OWNER"]);
  assertFutureModuleAvailable(actor, "Self Owner listings");
  await assertSingleListingAccount(actor);
  if (!(await isFeatureEnabledServer("owner_dashboard")))
    throw new AuthorizationError("Self Owner workspace is disabled.");
  await initializeListingPayments();
  return actor.userId!;
}
export async function getListingPricing(
  accountType: "BROKER" | "OWNER" = "BROKER",
) {
  await initializeListingPayments();
  const pricing = await ListingPricing.findByIdAndUpdate(
    accountType === "OWNER" ? "owner" : "default",
    {
      $setOnInsert: {
        _id: accountType === "OWNER" ? "owner" : "default",
        unitAmountPaise: LISTING_FEES[accountType].initial,
        currency: "INR",
        maxProperties: accountType === "OWNER" ? 1 : 100,
        taxBasisPoints: 0,
        taxLabel: "No additional tax configured",
      },
    },
    { upsert: true, returnDocument: "after" },
  ).lean();
  if (!pricing)
    throw new ListingPaymentError("Listing pricing is unavailable.", 503);
  calculateListingPrice(
    1,
    pricing.unitAmountPaise,
    pricing.taxBasisPoints,
    pricing.maxProperties,
  );
  return { ...pricing, unitAmountPaise: LISTING_FEES[accountType].initial, maxProperties: accountType === "OWNER" ? 1 : 100 };
}
function gateway() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret || !process.env.RAZORPAY_WEBHOOK_SECRET?.trim())
    throw new ListingPaymentError(
      "Listing payments are unavailable until Razorpay credentials and webhook secret are configured.",
      503,
      "PAYMENTS_NOT_CONFIGURED",
    );
  if (getRazorpayConfigStatus().status === "LIVE_MODE_BLOCKED")
    throw new ListingPaymentError(
      "Razorpay live mode has not been enabled in merchant configuration.",
      503,
    );
  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    keySecret,
  };
}
export async function listingPurchaseKind(ids: string[]) {
  const kinds = await Promise.all(ids.map(async propertyId => {
    if (await ListingPeriod.exists({propertyId}).session(getMongoTransactionSession() ?? null)) return "RENEWAL";
    const item = await ListingItem.findOne({propertyId,status:"SUBMITTED"}).session(getMongoTransactionSession() ?? null).lean();
    return item && await ListingOrder.exists({_id:item.orderId,status:"CAPTURED"}).session(getMongoTransactionSession() ?? null) ? "RENEWAL" : "INITIAL";
  }));
  if (new Set(kinds).size > 1) throw new ListingPaymentError("New listings and renewals need separate payments.");
  return (kinds[0] ?? "INITIAL") as "INITIAL" | "RENEWAL";
}
export async function eligibleListing(
  actor: AuthorizationActor,
  propertyId: string,
) {
  const draft = await getEditablePropertyDraft(actor, propertyId);
  if (actor.roles.includes("OWNER")) {
    const own = await prisma.property.findFirst({
      where: { id: propertyId, ownerId: actor.userId!, deletedAt: null },
      select: { id: true },
    });
    if (!own)
      throw new AuthorizationError(
        "Self Owners may submit only their own property.",
      );
    if(await prisma.property.findFirst({where:{ownerId:actor.userId!,id:{not:propertyId},deletedAt:null,status:{in:["ACTIVE","UNDER_OFFER","PAUSED","PENDING_MODERATION"]},OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]},select:{id:true}}))throw new ListingPaymentError("Only one active or pending property is allowed. Complete or remove your current listing before checkout.",409);
    if (!["BUY", "RENT", "LEASE"].includes(draft.listingPurposeCode))
      throw new ListingPaymentError(
        "Self Owner listings support sale or rent.",
      );
  }
  const renewal = await listingPurchaseKind([propertyId]) === "RENEWAL";
  if (!["DRAFT", "REJECTED", "CHANGES_REQUESTED", ...(renewal ? ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED"] : [])].includes(draft.status))
    throw new ListingPaymentError(
      `“${draft.title}” is not eligible for a new submission.`,
      409,
    );
  const payload = propertyPostingMutationSchema.parse({
    ...draft,
    mode: "SUBMIT",
    expectedVersion: draft.version,
  });
  return { draft, payload };
}
export async function saveListingBatch(
  actor: AuthorizationActor,
  input: unknown,
  batchId?: string,
) {
  const brokerId = await requireListingCustomer(actor);
  // An empty batch is a valid saved work in progress; checkout requires at least one.
  const propertyIds =
    input &&
    typeof input === "object" &&
    "propertyIds" in input &&
    Array.isArray(input.propertyIds) &&
    input.propertyIds.length === 0
      ? []
      : batchInputSchema.parse(input).propertyIds;
  if (actor.roles.includes("OWNER") && propertyIds.length > 1)
    throw new ListingPaymentError("Self Owners can select only one property.");
  for (const id of propertyIds) await getEditablePropertyDraft(actor, id);
  return withMongoTransaction(async () => {
    const session = getMongoTransactionSession();
    if (batchId) {
      if (await ListingOrder.exists({ batchId }).session(session ?? null))
        throw new ListingPaymentError(
          "This batch has an order. Continue its payment or create a separate batch.",
          409,
        );
      const batch = await ListingBatch.findOneAndUpdate(
        { _id: batchId, brokerId },
        { $set: { propertyIds } },
        { returnDocument: "after", session },
      ).lean();
      if (!batch) throw new ListingPaymentError("Batch not found.", 404);
      return batch;
    }
    const [batch] = await ListingBatch.create([{ brokerId, propertyIds }], {
      session,
    });
    return batch!.toObject();
  });
}
export async function getListingBatch(
  actor: AuthorizationActor,
  batchId: string,
) {
  const brokerId = await requireListingCustomer(actor);
  const batch = await ListingBatch.findOne({ _id: batchId, brokerId }).lean();
  if (!batch) throw new ListingPaymentError("Batch not found.", 404);
  const properties = [];
  for (const id of batch.propertyIds) {
    const draft = await getEditablePropertyDraft(actor, id);
    const validation = propertyPostingMutationSchema.safeParse({
      ...draft,
      mode: "SUBMIT",
    });
    properties.push({
      id: draft.id,
      title: draft.title,
      location: [draft.localityName, draft.cityName].filter(Boolean).join(", "),
      type: draft.listingPurposeCode,
      propertyType:
        (
          await prisma.propertyTypeDefinition.findUnique({
            where: { id: draft.propertyTypeDefinitionId! },
            select: { name: true },
          })
        )?.name ?? "Property",
      price: draft.price,
      thumbnail:
        draft.media.find((m) => m.isPrimary)?.url ??
        draft.media[0]?.url ??
        null,
      valid: validation.success,
      issues: validation.success
        ? []
        : validation.error.issues.map((i) => i.message),
    });
  }
  const pricing = await getListingPricing(
    actor.roles.includes("OWNER") ? "OWNER" : "BROKER",
  );
  const order = await ListingOrder.findOne({ batchId, brokerId }).lean();
  const purchaseKind = order?.purchaseKind ?? await listingPurchaseKind(batch.propertyIds);
  const accountType = actor.roles.includes("OWNER") ? "OWNER" : "BROKER";
  const unitAmount = LISTING_FEES[accountType][purchaseKind === "RENEWAL" ? "renewal" : "initial"];
  const quote = order
    ? {
        unitAmountPaise: order.unitAmountPaise,
        subtotalPaise: order.subtotalPaise,
        taxPaise: order.taxPaise,
        totalPaise: order.totalPaise,
        currency: order.currency,
      }
    : batch.propertyIds.length
      ? calculateListingPrice(
          batch.propertyIds.length,
          unitAmount,
          pricing.taxBasisPoints,
          pricing.maxProperties,
        )
      : null;
  return {
    ...batch,
    purchaseKind,
    minimumProperties: accountType === "OWNER" || purchaseKind === "RENEWAL" ? 1 : 5,
    properties,
    pricing: { ...pricing, taxLabel: order?.taxLabel ?? pricing.taxLabel },
    quote,
    order,
  };
}
export async function createListingOrder(
  actor: AuthorizationActor,
  input: unknown,
) {
  const brokerId = await requireListingCustomer(actor);
  const { batchId } = createOrderSchema.parse(input);
  const prior = await ListingOrder.findOne({ batchId, brokerId }).lean();
  if (prior) return checkoutOrder(prior);
  if (process.env.PROPERTY25_LISTING_PAYMENTS_PAUSED === "true")
    throw new ListingPaymentError(
      "New listing payments are temporarily paused. Your drafts are safe.",
      503,
    );
  const batch = await ListingBatch.findOne({ _id: batchId, brokerId }).lean();
  if (!batch) throw new ListingPaymentError("Batch not found.", 404);
  const ids = propertyIdsSchema.parse(batch.propertyIds);
  const accountType = actor.roles.includes("OWNER") ? "OWNER" : "BROKER";
  if (accountType === "OWNER" && (await ownerEntitlementState(actor))?.status === "REVOKED") throw new ListingPaymentError("Contact support to resolve the refunded listing before another payment.",409);
  const purchaseKind = await listingPurchaseKind(ids);
  assertCheckoutCount(ids.length, accountType, purchaseKind === "RENEWAL");
  for (const propertyId of ids) {
    const state = await listingPeriodState(propertyId);
    if (state.period?.status === "READY") throw new ListingPaymentError("This listing is already paid and awaiting publication.",409);
  }
  for (const id of ids) await eligibleListing(actor, id);
  const pricing = await getListingPricing(
    actor.roles.includes("OWNER") ? "OWNER" : "BROKER",
  );
  const quote = calculateListingPrice(
    ids.length,
    LISTING_FEES[accountType][purchaseKind === "RENEWAL" ? "renewal" : "initial"],
    pricing.taxBasisPoints,
    pricing.maxProperties,
  );
  const { client, keyId } = gateway();
  const localId = randomUUID();
  await withMongoTransaction(async () => {
    const session = getMongoTransactionSession();
    // Touch batch to serialize an edit racing order creation.
    const locked = await ListingBatch.findOneAndUpdate(
      { _id: batchId, brokerId, propertyIds: ids },
      { $set: { updatedAt: new Date() } },
      { session, returnDocument: "after" },
    );
    if (!locked)
      throw new ListingPaymentError(
        "The selected properties changed. Refresh checkout.",
        409,
      );
    await ListingOrder.create(
      [
        {
          _id: localId,
          brokerId,
          batchId,
          accountType,
          purchaseKind,
          listingDays: 30,
          ...(purchaseKind === "RENEWAL" ? { renewalKeys: await Promise.all(ids.map(async id => {
            const state = await listingPeriodState(id);
            return `${id}:${state.period?.orderId ?? "legacy"}`;
          })) } : {}),
          ...(actor.roles.includes("OWNER") && purchaseKind === "INITIAL"
            ? { ownerPurchaseKey: `${brokerId}:${ids[0]}` }
            : {}),
          propertyIds: ids,
          keyId,
          ...quote,
          taxLabel: pricing.taxLabel,
        },
      ],
      { session },
    );
    for (const propertyId of purchaseKind === "RENEWAL" ? [] : ids) {
      if (await ListingItem.exists({ propertyId }).session(session ?? null))
        throw new ListingPaymentError(
          "A selected property already has a payment order. Open payment history to continue it.",
          409,
          "PROPERTY_ALREADY_ALLOCATED",
        );
      await ListingItem.create(
        [
          {
            propertyId,
            orderId: localId,
            brokerId,
            feePaise: quote.unitAmountPaise,
          },
        ],
        { session },
      );
    }
  });
  // The provider call stays outside MongoDB's retryable transaction. Never blindly
  // recreate an order after a timeout: its receipt identifies it for reconciliation.
  try {
    const remote = await client.orders.create({
      amount: quote.totalPaise,
      currency: "INR",
      receipt: localId,
      notes: {
        product: "property25_listings",
        localOrderId: localId,
        brokerId,
      },
    });
    if (Number(remote.amount) !== quote.totalPaise || remote.currency !== "INR")
      throw new ListingPaymentError(
        "Gateway returned an unexpected order amount.",
        502,
      );
    const order = await ListingOrder.findByIdAndUpdate(
      localId,
      { $set: { razorpayOrderId: remote.id, status: "PENDING" } },
      { returnDocument: "after" },
    ).lean();
    return checkoutOrder(order!);
  } catch {
    await ListingOrder.updateOne(
      { _id: localId, status: "CREATING" },
      {
        $set: {
          failureReason:
            "Gateway order creation needs reconciliation. Do not create another payment for these properties.",
        },
      },
    );
    throw new ListingPaymentError(
      "Order creation could not be confirmed. Your drafts are safe. Check payment history or contact support with reference " +
        localId +
        ".",
      503,
      "ORDER_RECONCILIATION_REQUIRED",
    );
  }
}
function checkoutOrder(order: {
  _id: string;
  status: string;
  razorpayOrderId?: string | null;
  totalPaise: number;
  currency: string;
  keyId: string;
  propertyIds: string[];
}) {
  if (order.status === "CREATING" || !order.razorpayOrderId)
    throw new ListingPaymentError(
      "This order is being reconciled. Check payment history before paying again.",
      409,
      "ORDER_RECONCILIATION_REQUIRED",
    );
  return {
    id: order._id,
    status: order.status,
    orderId: order.razorpayOrderId,
    amount: order.totalPaise,
    currency: order.currency,
    keyId: order.keyId,
    propertyCount: order.propertyIds.length,
  };
}
export async function verifyListingPayment(
  actor: AuthorizationActor,
  input: unknown,
) {
  const brokerId = await requireListingCustomer(actor);
  const payload = verifyListingPaymentSchema.parse(input);
  const order = await ListingOrder.findOne({
    brokerId,
    razorpayOrderId: payload.razorpay_order_id,
  }).lean();
  if (!order) throw new ListingPaymentError("Order not found.", 404);
  if (
    !verifyRazorpayCheckoutSignatureHmac({
      orderId: order.razorpayOrderId!,
      paymentId: payload.razorpay_payment_id,
      signature: payload.razorpay_signature,
      keySecret: gateway().keySecret,
    })
  )
    throw new ListingPaymentError(
      "Payment signature is invalid.",
      400,
      "INVALID_PAYMENT_SIGNATURE",
    );
  await reconcileListingOrder(order._id, payload.razorpay_payment_id, true);
  if ((await getListingPayment(actor, order._id)).status === "CAPTURED") {
    // Submission failures preserve captured allocations for the recovery action.
    await submitPaidListings(actor, order._id);
  }
  return getListingPayment(actor, order._id);
}
export async function reconcileListingOrder(
  localOrderId: string,
  paymentId?: string,
  signatureVerified = false,
) {
  await initializeListingPayments();
  const order = await ListingOrder.findById(localOrderId).lean();
  if (!order?.razorpayOrderId)
    throw new ListingPaymentError(
      "Order is not ready for reconciliation.",
      409,
    );
  const { client, keyId } = gateway();
  if (order.keyId !== keyId)
    throw new ListingPaymentError(
      "This order belongs to a different Razorpay account or mode.",
      409,
    );
  const remote = await client.orders.fetch(order.razorpayOrderId);
  const payments = paymentId
    ? [await client.payments.fetch(paymentId)]
    : (await client.orders.fetchPayments(order.razorpayOrderId)).items;
  const payment =
    payments.find((p) => p.status === "captured" || p.status === "refunded") ??
    payments[payments.length - 1];
  if (!payment) return;
  if (
    payment.order_id !== order.razorpayOrderId ||
    Number(payment.amount) !== order.totalPaise ||
    payment.currency !== "INR"
  )
    throw new ListingPaymentError(
      "Gateway payment does not match the local order.",
      409,
    );
  const refunded = Number(payment.amount_refunded ?? 0);
  const captured =
    payment.status === "captured" && payment.captured && refunded === 0;
  if (captured) assertCapturedPayment(order, payment, remote);
  await withMongoTransaction(async () => {
    const session = getMongoTransactionSession();
    const current = await ListingOrder.findById(localOrderId)
      .session(session ?? null)
      .lean();
    if (!current) throw new ListingPaymentError("Order not found.", 404);
    await ListingPayment.updateOne(
      { paymentId: payment.id },
      {
        $set: {
          orderId: order._id,
          status: payment.status,
          amountPaise: Number(payment.amount),
          currency: payment.currency,
          method: payment.method,
          ...(signatureVerified ? { signatureVerified: true } : {}),
          ...(captured
            ? { capturedAt: new Date(payment.created_at * 1000) }
            : {}),
        },
      },
      { upsert: true, session },
    );
    if (refunded > 0) {
      const status =
        refunded >= order.totalPaise ? "REFUNDED" : "PARTIALLY_REFUNDED";
      await ListingOrder.updateOne(
        { _id: order._id },
        { $set: { status } },
        { session },
      );
      if (order.accountType === "OWNER")
        await OwnerEntitlement.updateOne(
          { _id: order.brokerId, orderId: order._id },
          { $set: { status: "REVOKED" } },
          { session },
        );
      await refundListingPeriods(order._id);
      // Revoke all unconsumed allocations until refund allocation is reviewed.
      await ListingItem.updateMany(
        { orderId: order._id, status: { $ne: "SUBMITTED" } },
        { $set: { status: "REFUNDED" } },
        { session },
      );
    } else if (
      captured &&
      !["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(current.status)
    ) {
      await ListingOrder.updateOne(
        { _id: order._id },
        {
          $set: {
            status: "CAPTURED",
            paymentId: payment.id,
            capturedAt: new Date(payment.created_at * 1000),
          },
          $unset: { failureReason: 1 },
        },
        { session },
      );
      await grantListingPeriods(order);
      if (order.accountType === "OWNER")
        await OwnerEntitlement.updateOne(
          { _id: order.brokerId },
          {
            $setOnInsert: {
              orderId: order._id,
              paymentId: payment.id,
              amountPaise: order.totalPaise,
              status: "AVAILABLE",
              currentPropertyId: null,
            },
          },
          { upsert: true, session },
        );
      await ListingItem.updateMany(
        { orderId: order._id, status: "PENDING" },
        { $set: { status: "PAID" } },
        { session },
      );
      await prisma.auditLog.create({
        data: {
          actorId: order.brokerId,
          action: "listing_payment.captured",
          entityType: "ListingPaymentOrder",
          entityId: order._id,
          nextState: { amountPaise: order.totalPaise, paymentId: payment.id },
        },
      });
      await prisma.notification.create({
        data: {
          userId: order.brokerId,
          type: "SUBSCRIPTION_BILLING",
          title: "Listing payment confirmed",
          body: "Your paid listings are ready to submit for admin approval.",
          actionUrl: `/dashboard/${order.accountType === "OWNER" ? "owner" : "broker"}/payments/${order._id}`,
        },
      });
    } else if (
      payment.status === "failed" &&
      !["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(current.status)
    ) {
      await ListingOrder.updateOne(
        { _id: order._id },
        {
          $set: {
            status: "FAILED",
            failureReason:
              "The payment provider reported a failed attempt. You can retry this same order.",
          },
        },
        { session },
      );
    }
  });
}
export async function getListingPayment(actor: AuthorizationActor, id: string) {
  const brokerId = await requireListingCustomer(actor);
  const order = await ListingOrder.findOne({ _id: id, brokerId }).lean();
  if (!order) throw new ListingPaymentError("Payment not found.", 404);
  const periods = await ListingPeriod.find({orderId:id}).lean();
  return {
    ...order,
    periods,
    items: order.purchaseKind === "RENEWAL" ? periods.map(period => ({_id:period._id,propertyId:period.propertyId,orderId:id,brokerId,feePaise:order.unitAmountPaise,status:period.status === "READY" ? "PAID" : period.status === "REVOKED" ? "REFUNDED" : "SUBMITTED"})) : await ListingItem.find({ orderId: id, brokerId }).lean(),
    attempts: await ListingPayment.find({ orderId: id })
      .select("-signatureVerified")
      .lean(),
  };
}
export async function listingPaymentHistory(
  actor: AuthorizationActor,
  status?: string,
  page = 1,
) {
  const brokerId = await requireListingCustomer(actor);
  const allowed = [
    "CAPTURED",
    "FAILED",
    "PENDING",
    "CREATING",
    "REFUNDED",
    "PARTIALLY_REFUNDED",
  ];
  if (status && !allowed.includes(status))
    throw new ListingPaymentError("Invalid payment filter.");
  const filter = {
    brokerId,
    ...(status
      ? {
          status: status as
            | "CAPTURED"
            | "FAILED"
            | "PENDING"
            | "CREATING"
            | "REFUNDED"
            | "PARTIALLY_REFUNDED",
        }
      : {}),
  };
  const currentPage = Math.max(1, Math.min(10000, Math.floor(page) || 1));
  const items = await ListingOrder.find(filter)
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * 20)
    .limit(20)
    .lean();
  return {
    items,
    total: await ListingOrder.countDocuments(filter),
    page: currentPage,
    pageSize: 20,
  };
}
export async function assertPaidBrokerSubmission(
  actor: AuthorizationActor,
  propertyId?: string,
) {
  if (
    actor.roles.includes("OWNER") &&
    !actor.roles.some((r) => ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(r))
  ) {
    await assertOwnerSubmission(actor, propertyId);
    return;
  }
  if (!actor.roles.includes("BROKER") && !actor.roles.includes("AGENCY_ADMIN"))
    return;
  if (actor.roles.includes("SUPER_ADMIN") || actor.roles.includes("MODERATOR"))
    return;
  await initializeListingPayments();
  if (propertyId && (await listingPeriodState(propertyId)).paid) return;
  if (propertyId && (await listingPeriodState(propertyId)).expired) throw new ListingPaymentError("The 30-day listing period has expired. Renew for ₹49.",402,"LISTING_PAYMENT_REQUIRED");
  const item = propertyId
    ? await ListingItem.findOne({
        propertyId,
        status: { $in: ["PAID", "SUBMITTED"] },
      })
        .session(getMongoTransactionSession() ?? null)
        .lean()
    : null;
  if (!item)
    throw new ListingPaymentError(
      "Save this listing as a draft and complete listing checkout before submitting for approval.",
      402,
      "LISTING_PAYMENT_REQUIRED",
    );
  const order = await ListingOrder.findOne({
    _id: item.orderId,
    status: "CAPTURED",
  })
    .session(getMongoTransactionSession() ?? null)
    .lean();
  if (!order)
    throw new ListingPaymentError(
      "A captured listing payment is required.",
      402,
      "LISTING_PAYMENT_REQUIRED",
    );
}
export async function recordBrokerSubmission(
  actor: AuthorizationActor,
  propertyId: string,
) {
  if (
    actor.roles.includes("OWNER") &&
    !actor.roles.some((r) => ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(r))
  ) {
    await assertOwnerSubmission(actor, propertyId);
    return;
  }
  if (
    (!actor.roles.includes("BROKER") &&
      !actor.roles.includes("AGENCY_ADMIN")) ||
    actor.roles.includes("SUPER_ADMIN") ||
    actor.roles.includes("MODERATOR")
  )
    return;
  await assertPaidBrokerSubmission(actor, propertyId);
  const session = getMongoTransactionSession();
  const item = await ListingItem.findOneAndUpdate(
    { propertyId, status: { $in: ["PAID", "SUBMITTED"] } },
    { $set: { status: "SUBMITTED" } },
    { returnDocument: "after", session },
  );
  const periodState = await listingPeriodState(propertyId);
  if (!item && !periodState.paid)
    throw new ListingPaymentError(
      "Listing payment allocation changed. Refresh before submission.",
      409,
    );
  await ListingSubmission.updateOne(
    { propertyId },
    {
      $setOnInsert: {
        paymentItemId: item?._id ?? periodState.period!._id,
        brokerId: actor.userId!,
        status: "PENDING_MODERATION",
        submittedAt: new Date(),
      },
    },
    { upsert: true, session },
  );
  const moderators = await prisma.roleAssignment.findMany({
    where: {
      status: "ACTIVE",
      role: { in: ["SUPER_ADMIN", "MODERATOR", "ADMIN"] },
      user: { status: "ACTIVE", deletedAt: null },
    },
    select: { userId: true },
  });
  for (const userId of new Set(moderators.map((m) => m.userId))) {
    await prisma.notification.create({
      data: {
        userId,
        type: "LISTING_MODERATION",
        title: "Paid broker listing awaiting review",
        body: "A paid broker property submission is ready for moderation. Payment does not verify or publish the listing.",
        actionUrl: `/admin/properties/${propertyId}`,
      },
    });
  }
}
export async function submitPaidListings(
  actor: AuthorizationActor,
  orderId: string,
) {
  const order = await getListingPayment(actor, orderId);
  if (order.status !== "CAPTURED")
    throw new ListingPaymentError(
      "A captured payment is required before submission.",
      402,
    );
  if (order.purchaseKind === "RENEWAL") {
    const results = [];
    for (const propertyId of order.propertyIds) {
      try {
        await withMongoTransaction(async () => {
          const state = await listingPeriodState(propertyId);
          if (!state.paid) throw new ListingPaymentError("This renewal is not available.",409);
          if (state.period?.status === "READY") {
            const {payload} = await eligibleListing(actor,propertyId);
            await saveOrSubmitPropertyListing(actor,payload);
          }
        });
        results.push({propertyId,submitted:true,renewed:true});
      } catch { results.push({propertyId,submitted:false,message:"Review the property details and retry submission. Your renewal payment is preserved."}); }
    }
    return {orderId,results};
  }
  const results = [];
  for (const item of order.items) {
    try {
      await withMongoTransaction(async () => {
        const session = getMongoTransactionSession();
        const allocation = await ListingItem.findById(item._id)
          .session(session ?? null)
          .lean();
        if (allocation?.status === "SUBMITTED") return;
        if (allocation?.status !== "PAID")
          throw new ListingPaymentError(
            "Payment allocation is not available.",
            409,
          );
        const { payload } = await eligibleListing(actor, item.propertyId);
        const saved = await saveOrSubmitPropertyListing(actor, payload);
        await ListingSubmission.updateOne(
          { propertyId: item.propertyId },
          {
            $setOnInsert: {
              paymentItemId: item._id,
              brokerId: actor.userId!,
              status: "PENDING_MODERATION",
              submittedAt: new Date(),
            },
          },
          { upsert: true, session },
        );
        await ListingItem.updateOne(
          { _id: item._id, status: "PAID" },
          { $set: { status: "SUBMITTED" } },
          { session },
        );
        if (saved.status !== "PENDING_MODERATION")
          throw new ListingPaymentError(
            "Broker listings must enter admin approval.",
            409,
          );
      });
      results.push({ propertyId: item.propertyId, submitted: true });
    } catch (error) {
      results.push({
        propertyId: item.propertyId,
        submitted: false,
        message:
          error instanceof ListingPaymentError
            ? error.message
            : "Submission needs attention. Correct the listing and retry; its payment is preserved.",
      });
    }
  }
  return { orderId, results };
}
export async function processListingWebhook(
  rawBody: string,
  signature: string | null,
  eventId?: string | null,
): Promise<boolean> {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (
    !secret ||
    !verifyRazorpayWebhookSignatureHmac({
      rawBody,
      signatureHeader: signature,
      webhookSecret: secret,
    })
  )
    throw new ListingPaymentError(
      "Invalid webhook signature.",
      400,
      "INVALID_WEBHOOK_SIGNATURE",
    );
  const body = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string } };
      order?: { entity?: { id?: string } };
      refund?: { entity?: { payment_id?: string } };
    };
  };
  const supported = [
    "payment.captured",
    "payment.failed",
    "order.paid",
    "refund.processed",
  ];
  if (!body.event || !supported.includes(body.event)) return false;
  await initializeListingPayments();
  const id = eventId || createHash("sha256").update(rawBody).digest("hex");
  if (await ListingWebhookEvent.exists({ _id: id })) return true;
  const payment = body.payload?.payment?.entity;
  let razorpayOrderId = payment?.order_id ?? body.payload?.order?.entity?.id;
  const paymentId = payment?.id ?? body.payload?.refund?.entity?.payment_id;
  if (!razorpayOrderId && paymentId)
    razorpayOrderId = (await gateway().client.payments.fetch(paymentId))
      .order_id;
  const order = razorpayOrderId
    ? await ListingOrder.findOne({ razorpayOrderId }).lean()
    : null;
  if (!order) return false; // Shared endpoint: leave legacy plan events to its existing handler.
  await reconcileListingOrder(order._id, paymentId);
  // Settlement is independently idempotent. Mark the event only after successful
  // reconciliation so a crash remains retryable, including concurrent deliveries.
  await ListingWebhookEvent.updateOne(
    { _id: id },
    {
      $setOnInsert: {
        eventType: body.event,
        status: "PROCESSED",
        processedAt: new Date(),
      },
    },
    { upsert: true },
  );
  return true;
}

export async function getListingEntitlement(
  actor: AuthorizationActor,
  propertyId: string,
) {
  await requireListingCustomer(actor);
  await getEditablePropertyDraft(actor, propertyId);
  const state = await listingPeriodState(propertyId);
  if (state.period) return { paid: state.paid, expired: state.expired, expiresAt: state.period.expiresAt?.toISOString() ?? null };
  // Captured legacy allocations remain valid for their original property only.
  const item = await ListingItem.findOne({propertyId,status:{$in:["PAID","SUBMITTED"]}}).lean();
  return { paid: Boolean(item && await ListingOrder.exists({_id:item.orderId,status:"CAPTURED"})) };
}
