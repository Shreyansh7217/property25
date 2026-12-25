import { createHash, randomUUID } from "node:crypto";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  BillingInvoiceModel,
  BillingRefundModel,
  CommercialEntitlementModel,
  CommercialPlanModel,
  CommercialPlanVersionModel,
  CommercialPurchaseModel,
  CommercialSubscriptionMetaModel,
  FeaturedPromotionModel,
  PaymentWebhookEventModel,
  type BillingInvoiceDoc,
  type BillingRefundDoc,
  type CommercialAccountType,
  type CommercialEntitlementDoc,
  type CommercialPurchaseDoc,
  type CommercialSubscriptionMetaDoc,
  type FeaturedPromotionDoc,
  type PaymentWebhookEventDoc,
} from "@/models/Monetization";
import {
  adminSubscriptionAdjustSchema,
  cancelSubscriptionSchema,
  initiateCheckoutSchema,
  refundDecisionSchema,
  refundRequestSchema,
  verifyCheckoutPaymentSchema,
} from "@/validations/billing";
import { recordBillingAudit } from "@/modules/billing/audit";
import {
  grantEntitlementsForVerifiedPurchase,
  revokeEntitlementsForPurchase,
} from "@/modules/billing/entitlement-and-quota";
import {
  BillingConflictError,
  BillingDomainError,
  BillingNotFoundError,
  BillingValidationError,
} from "@/modules/billing/errors";
import {
  getPaymentGatewayAdapter,
  getRazorpayConfigStatus,
  type RazorpayConfigStatus,
} from "@/modules/billing/razorpay-adapter";
import {
  assertBillingAdminAccess,
  assertMonetizationFeatureEnabled,
} from "@/modules/billing/rollout-gate";
import {
  assertValidSubscriptionTransition,
  canTransitionRefundStatus,
  mapCommercialSubStatusToPrismaStatus,
  mapPurchaseStatusToPaymentRecordStatus,
  resolvePurchaseTransition,
} from "@/modules/billing/state-machine";
import {
  calculateIndianGstTotals,
  getDefaultAccountingConfig,
  issueCreditNoteForRefund,
  issueInvoiceForVerifiedPurchase,
} from "@/modules/billing/tax-and-invoice";

/**
 * property25 — BE-09 Checkout, Payment Verification, Webhooks,
 * Subscriptions Lifecycle, Refunds, Reconciliation & Factual Revenue Reporting
 * (Phases 19–31, 43–44, 49–52).
 */

async function resolvePurchaserAccountContext(
  actor: AuthorizationActor,
  requestedOrgId?: string | null
): Promise<{
  accountType: CommercialAccountType;
  organizationId: string | null;
  organizationName: string | null;
  buyerName: string;
  buyerEmail: string | null;
}> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }

  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: { id: true, fullName: true, email: true },
  });
  const buyerName = user?.fullName || "Registered Account";
  const buyerEmail = user?.email ?? null;

  if (requestedOrgId) {
    const isSuperAdmin = actor.roles.includes("SUPER_ADMIN");
    const membership = actor.organizations.find(
      (o) => o.organizationId === requestedOrgId && o.isActive
    );
    if (!isSuperAdmin && !membership) {
      throw new AuthorizationError(
        "Cannot initiate billing for an organization you do not belong to.",
        403,
        "FORBIDDEN"
      );
    }
    if (
      !isSuperAdmin &&
      !hasPermission(actor, "organization:manage_billing", requestedOrgId)
    ) {
      throw new AuthorizationError(
        "Organization billing permission (OWNER / AGENCY_ADMIN / BUILDER) is required to make purchases.",
        403,
        "FORBIDDEN"
      );
    }
    const org = await prisma.organization.findUnique({
      where: { id: requestedOrgId },
      select: { id: true, name: true, type: true },
    });
    if (!org) {
      throw new BillingNotFoundError("Specified organization not found.");
    }
    const accountType: CommercialAccountType =
      org.type === "BUILDER_DEVELOPER" ? "BUILDER_DEVELOPER" : "BROKER_AGENCY";
    return {
      accountType,
      organizationId: org.id,
      organizationName: org.name,
      buyerName,
      buyerEmail,
    };
  }

  if (actor.roles.includes("BUILDER")) {
    return {
      accountType: "BUILDER_DEVELOPER",
      organizationId: null,
      organizationName: null,
      buyerName,
      buyerEmail,
    };
  }
  if (actor.roles.includes("AGENCY_ADMIN") || actor.roles.includes("BROKER")) {
    return {
      accountType: "BROKER",
      organizationId: null,
      organizationName: null,
      buyerName,
      buyerEmail,
    };
  }
  if (actor.roles.includes("OWNER") || actor.roles.includes("SUPER_ADMIN")) {
    return {
      accountType: "OWNER",
      organizationId: null,
      organizationName: null,
      buyerName,
      buyerEmail,
    };
  }

  throw new AuthorizationError(
    "Your current account role is not eligible to purchase commercial listing packages.",
    403,
    "FORBIDDEN"
  );
}

/**
 * Phase 19 — Server-Authoritative Checkout Order Creation:
 * - Strictly ignores any client-supplied amount or entitlements.
 * - Rejects DRAFT, ARCHIVED, or non-existent plans.
 * - Verifies account/organization eligibility & billing permission.
 * - Enforces idempotency via unique `idempotencyKey` (double-click / retry safe!).
 * - Syncs an INITIATED payment row in existing `payments` collection.
 */
export async function initiateCheckoutOrder(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<{
  purchase: CommercialPurchaseDoc;
  gatewayPublicKeyId: string | null;
  testMode: boolean;
  reusedIdempotent: boolean;
}> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Checkout & Payments");
  await connectToMongoDB();

  const input = initiateCheckoutSchema.parse(rawInput);
  const ctx = await resolvePurchaserAccountContext(actor, input.organizationId ?? null);

  // 1. Idempotency lookup: double-click or retry returns existing non-terminal purchase safely
  const existing = await CommercialPurchaseModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    if (
      existing.purchaserUserId !== actor.userId &&
      (!existing.organizationId || existing.organizationId !== ctx.organizationId)
    ) {
      throw new AuthorizationError(
        "Idempotency key belongs to another account.",
        403,
        "FORBIDDEN"
      );
    }
    const adapter = getPaymentGatewayAdapter();
    const status = adapter.getConfigStatus();
    return {
      purchase: existing as CommercialPurchaseDoc,
      gatewayPublicKeyId: status.keyIdPrefix?.startsWith("rzp_")
        ? (process.env.RAZORPAY_KEY_ID?.trim() ?? status.keyIdPrefix)
        : null,
      testMode: status.mode === "test",
      reusedIdempotent: true,
    };
  }

  // 2. Authoritative Plan & Current Version lookup (NEVER trust client price!)
  const plan = await CommercialPlanModel.findOne({
    internalCode: input.planCode,
  }).lean();
  if (!plan) {
    throw new BillingNotFoundError(
      `Commercial plan "${input.planCode}" does not exist.`,
      "PLAN_NOT_FOUND"
    );
  }
  if (plan.publicationStatus !== "APPROVED_FOR_PUBLIC") {
    throw new BillingValidationError(
      `Plan "${plan.internalCode}" is in "${plan.publicationStatus}" state and cannot be purchased.`,
      "PLAN_NOT_APPROVED"
    );
  }
  if (!plan.eligibleAccountTypes.includes(ctx.accountType)) {
    throw new AuthorizationError(
      `Plan "${plan.publicName}" is not eligible for "${ctx.accountType}" accounts.`,
      403,
      "FORBIDDEN"
    );
  }

  const version = plan.currentVersionId
    ? await CommercialPlanVersionModel.findById(plan.currentVersionId).lean()
    : null;
  if (!version || version.status !== "ACTIVE") {
    throw new BillingValidationError(
      "Plan has no active commercial version available for checkout.",
      "PLAN_VERSION_UNAVAILABLE"
    );
  }

  const now = new Date();
  if (
    version.effectiveFrom > now ||
    (version.effectiveUntil && version.effectiveUntil <= now)
  ) {
    throw new BillingValidationError(
      "This plan version is outside its effective commercial window.",
      "PLAN_VERSION_EXPIRED"
    );
  }

  // 3. Server-side tax & payable calculation
  const sellerConfig = await getDefaultAccountingConfig();
  const taxCalc = calculateIndianGstTotals({
    baseAmountPaise: version.baseAmountPaise,
    quantity: input.quantity,
    taxTreatment: version.taxTreatment,
    gstRateBps: version.gstRateBps,
    sacCode: version.sacCode,
    sellerConfig,
    buyerStateCode: input.buyerBillingStateCode ?? null,
  });

  if (taxCalc.totalAmountPaise < 100 && plan.billingModel !== "FREE_LISTING_POLICY") {
    throw new BillingValidationError(
      "Paid plan checkout total must be at least INR 1.00 (100 paise)."
    );
  }

  const purchaseId = `pur_${randomUUID()}`;
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1000); // 30-minute checkout window

  // 4. Create Razorpay Order on server
  const adapter = getPaymentGatewayAdapter();
  let gatewayOrderId: string | null = null;
  let gatewayPublicKeyId: string | null = null;
  let testMode = true;
  let providerName: "RAZORPAY" | "TEST_SIMULATOR" = "RAZORPAY";

  if (taxCalc.totalAmountPaise > 0) {
    const order = await adapter.createOrder({
      amountPaise: taxCalc.totalAmountPaise,
      currency: "INR",
      receipt: purchaseId,
      notes: {
        purchaseId,
        planCode: plan.internalCode,
        planVersionNumber: String(version.versionNumber),
        accountType: ctx.accountType,
        ...(ctx.organizationId ? { organizationId: ctx.organizationId } : {}),
      },
    });
    gatewayOrderId = order.orderId;
    gatewayPublicKeyId = order.publicKeyId;
    testMode = order.testMode;
    providerName = order.provider;
  }

  // 5. Persist matching INITIATED Payment record in existing `payments` collection
  let paymentRecordId: string | null = null;
  if (taxCalc.totalAmountPaise > 0) {
    const paymentRow = await prisma.payment.create({
      data: {
        userId: actor.userId!,
        organizationId: ctx.organizationId,
        amount: taxCalc.taxableAmountPaise / 100,
        taxAmount: taxCalc.totalTaxPaise / 100,
        totalAmount: taxCalc.totalAmountPaise / 100,
        currency: "INR",
        gateway: "RAZORPAY",
        gatewayOrderId,
        status: "INITIATED",
        metadata: {
          purchaseId,
          planCode: plan.internalCode,
          planVersionId: version.id,
          idempotencyKey: input.idempotencyKey,
        },
      },
    });
    paymentRecordId = paymentRow.id;
  }

  const purchaseDoc: CommercialPurchaseDoc = {
    _id: purchaseId,
    id: purchaseId,
    idempotencyKey: input.idempotencyKey,
    purchaserUserId: actor.userId!,
    organizationId: ctx.organizationId,
    accountType: ctx.accountType,
    planId: plan.id,
    planCode: plan.internalCode,
    planVersionId: version.id,
    planVersionNumber: version.versionNumber,
    planSnapshot: {
      publicName: plan.publicName,
      description: plan.description,
      billingModel: plan.billingModel,
      billingInterval: version.billingInterval,
      durationDays: version.durationDays,
      entitlementSpec: version.entitlementSpec,
    },
    quantity: input.quantity,
    currency: "INR",
    baseAmountPaise: taxCalc.baseAmountPaise,
    discountAmountPaise: 0,
    taxableAmountPaise: taxCalc.taxableAmountPaise,
    taxAmountPaise: taxCalc.totalTaxPaise,
    totalAmountPaise: taxCalc.totalAmountPaise,
    taxSnapshot: taxCalc.taxSnapshot,
    buyerBillingStateCode: input.buyerBillingStateCode ?? null,
    buyerGstin: input.buyerGstin ?? null,
    status: taxCalc.totalAmountPaise === 0 ? "CREATED" : "PENDING_PAYMENT",
    provider: providerName,
    providerOrderId: gatewayOrderId,
    providerPaymentId: null,
    paymentId: paymentRecordId,
    subscriptionId: null,
    invoiceId: null,
    failureReason: null,
    expiresAt,
    paidAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await CommercialPurchaseModel.create(purchaseDoc);

  // If this is a recurring subscription plan, create a PENDING subscription shell immediately
  if (plan.billingModel === "SUBSCRIPTION") {
    await createPendingSubscriptionForPurchase({
      purchase: purchaseDoc,
      actorId: actor.userId!,
    });
  }

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.checkout.initiated",
    entityType: "CommercialPurchase",
    entityId: purchaseId,
    nextState: {
      planCode: plan.internalCode,
      planVersionNumber: version.versionNumber,
      totalAmountPaise: purchaseDoc.totalAmountPaise,
      providerOrderId: gatewayOrderId,
      organizationId: ctx.organizationId,
    },
  });

  const refreshed = (await CommercialPurchaseModel.findById(
    purchaseId
  ).lean()) as CommercialPurchaseDoc;

  return {
    purchase: refreshed,
    gatewayPublicKeyId,
    testMode,
    reusedIdempotent: false,
  };
}

/**
 * Phase 26 & 27 — Creates a PENDING subscription shell linked to existing `subscriptions`
 * collection & `commercial_subscription_records` before verified payment confirmation.
 */
async function createPendingSubscriptionForPurchase(params: {
  purchase: CommercialPurchaseDoc;
  actorId: string | null;
}): Promise<CommercialSubscriptionMetaDoc> {
  await connectToMongoDB();

  const now = new Date();
  const periodEnd = new Date(
    now.getTime() + params.purchase.planSnapshot.durationDays * 86_400_000
  );

  const prismaSub = await prisma.subscription.create({
    data: {
      userId: params.purchase.purchaserUserId,
      organizationId: params.purchase.organizationId,
      planCode: params.purchase.planCode,
      planName: params.purchase.planSnapshot.publicName,
      status: "TRIALING", // existing Prisma enum has TRIALING for pending activation
      activeListingsLimit:
        params.purchase.planSnapshot.entitlementSpec.activeListingSlots,
      featuredListingsLimit:
        params.purchase.planSnapshot.entitlementSpec.featuredListingCredits,
      startsAt: now,
      endsAt: periodEnd,
      autoRenew: false, // NEVER auto-renew without explicit approved mandate!
    },
  });

  const metaDoc: CommercialSubscriptionMetaDoc = {
    _id: prismaSub.id,
    id: prismaSub.id,
    subscriptionId: prismaSub.id,
    purchaserUserId: params.purchase.purchaserUserId,
    organizationId: params.purchase.organizationId,
    accountType: params.purchase.accountType,
    planId: params.purchase.planId,
    planCode: params.purchase.planCode,
    planName: params.purchase.planSnapshot.publicName,
    planVersionId: params.purchase.planVersionId,
    planVersionNumber: params.purchase.planVersionNumber,
    provider: params.purchase.provider,
    providerSubscriptionId: null,
    billingInterval: params.purchase.planSnapshot.billingInterval,
    status: "PENDING",
    currentPeriodStart: now,
    currentPeriodEnd: periodEnd,
    autoRenew: false,
    mandateAuthorized: false,
    cancelAtPeriodEnd: false,
    cancelledAt: null,
    cancellationReason: null,
    failedRenewalCount: 0,
    lastRenewalError: null,
    gracePeriodEndsAt: null,
    pendingPlanChange: null,
    entitlementSnapshot: params.purchase.planSnapshot.entitlementSpec,
    latestPurchaseId: params.purchase.id,
    createdAt: now,
    updatedAt: now,
  };

  await CommercialSubscriptionMetaModel.create(metaDoc);
  await CommercialPurchaseModel.updateOne(
    { _id: params.purchase.id },
    { $set: { subscriptionId: prismaSub.id, updatedAt: now } }
  );
  if (params.purchase.paymentId) {
    await prisma.payment.update({
      where: { id: params.purchase.paymentId },
      data: { subscriptionId: prismaSub.id },
    });
  }

  await recordBillingAudit({
    actorId: params.actorId,
    action: "billing.subscription.created",
    entityType: "Subscription",
    entityId: prismaSub.id,
    nextState: {
      status: "PENDING",
      planCode: metaDoc.planCode,
      planVersionNumber: metaDoc.planVersionNumber,
      purchaseId: params.purchase.id,
    },
  });

  return metaDoc;
}

/**
 * Shared authoritative settlement finalizer called ONLY after server-side signature +
 * gateway CAPTURED verification (from Checkout Verify or Authenticated Webhook).
 * Completely idempotent under concurrent calls & duplicate webhooks!
 */
async function finalizeVerifiedCapturedPurchase(params: {
  purchase: CommercialPurchaseDoc;
  providerPaymentId: string;
  actorId: string | null;
  source: "CHECKOUT_VERIFY" | "WEBHOOK";
}): Promise<{
  purchase: CommercialPurchaseDoc;
  entitlements: CommercialEntitlementDoc[];
  invoice: BillingInvoiceDoc | null;
  subscription: CommercialSubscriptionMetaDoc | null;
}> {
  await connectToMongoDB();

  const transition = resolvePurchaseTransition(params.purchase.status, "PAID");
  if (transition.outcome === "INVALID") {
    throw new BillingConflictError(
      `Cannot mark purchase "${params.purchase.id}" paid from status "${params.purchase.status}".`
    );
  }

  const now = new Date();
  if (transition.outcome === "TRANSITION") {
    // Atomic CAS update prevents race condition double-settlement
    await CommercialPurchaseModel.findOneAndUpdate(
      { _id: params.purchase.id, status: { $in: ["CREATED", "PENDING_PAYMENT", "AUTHORIZED", "DISPUTED"] } },
      {
        $set: {
          status: "PAID",
          providerPaymentId: params.providerPaymentId,
          paidAt: params.purchase.paidAt ?? now,
          failureReason: null,
          updatedAt: now,
        },
      }
    );

    if (params.purchase.paymentId) {
      await prisma.payment.update({
        where: { id: params.purchase.paymentId },
        data: {
          status: "CAPTURED",
          gatewayPaymentId: params.providerPaymentId,
          paidAt: params.purchase.paidAt ?? now,
          failureReason: null,
        },
      });
    }
  }

  const updatedPurchase = (await CommercialPurchaseModel.findById(
    params.purchase.id
  ).lean()) as CommercialPurchaseDoc;

  // Idempotently activate subscription if this purchase belongs to one
  let subscription: CommercialSubscriptionMetaDoc | null = null;
  if (updatedPurchase.subscriptionId) {
    const subMeta = await CommercialSubscriptionMetaModel.findById(
      updatedPurchase.subscriptionId
    ).lean();
    if (subMeta && (subMeta.status === "PENDING" || subMeta.status === "PAST_DUE" || subMeta.status === "TRIALING")) {
      const periodStart = now;
      const periodEnd = new Date(
        now.getTime() + updatedPurchase.planSnapshot.durationDays * 86_400_000
      );
      await CommercialSubscriptionMetaModel.updateOne(
        { _id: subMeta.id },
        {
          $set: {
            status: "ACTIVE",
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
            failedRenewalCount: 0,
            lastRenewalError: null,
            gracePeriodEndsAt: null,
            updatedAt: now,
          },
        }
      );
      await prisma.subscription.update({
        where: { id: subMeta.id },
        data: {
          status: "ACTIVE",
          startsAt: periodStart,
          endsAt: periodEnd,
        },
      });
      await recordBillingAudit({
        actorId: params.actorId,
        action: "billing.subscription.activated",
        entityType: "Subscription",
        entityId: subMeta.id,
        previousState: { status: subMeta.status },
        nextState: { status: "ACTIVE", source: params.source, purchaseId: updatedPurchase.id },
      });
    }
    subscription = (await CommercialSubscriptionMetaModel.findById(
      updatedPurchase.subscriptionId
    ).lean()) as CommercialSubscriptionMetaDoc | null;
  }

  // Idempotently grant entitlements (unique `entitlementCode` prevents duplicates!)
  const entitlements = await grantEntitlementsForVerifiedPurchase({
    purchase: updatedPurchase,
    subscriptionId: updatedPurchase.subscriptionId,
    actorId: params.actorId,
  });

  // Idempotently issue invoice/draft document (unique `purchaseId` prevents duplicates!)
  const [user, org] = await Promise.all([
    prisma.user.findUnique({
      where: { id: updatedPurchase.purchaserUserId },
      select: { fullName: true, email: true },
    }),
    updatedPurchase.organizationId
      ? prisma.organization.findUnique({
          where: { id: updatedPurchase.organizationId },
          select: { name: true },
        })
      : null,
  ]);

  const invoice = await issueInvoiceForVerifiedPurchase({
    purchase: updatedPurchase,
    buyerName: user?.fullName ?? "Account Holder",
    buyerEmail: user?.email ?? null,
    buyerOrganizationName: org?.name ?? null,
    buyerBillingAddress: null,
    actorId: params.actorId,
  });

  if (!updatedPurchase.invoiceId) {
    await CommercialPurchaseModel.updateOne(
      { _id: updatedPurchase.id },
      { $set: { invoiceId: invoice.id, updatedAt: new Date() } }
    );
    if (updatedPurchase.paymentId) {
      await prisma.payment.update({
        where: { id: updatedPurchase.paymentId },
        data: { invoiceNumber: invoice.invoiceNumber },
      });
    }
  }

  if (transition.outcome === "TRANSITION") {
    await recordBillingAudit({
      actorId: params.actorId,
      action: "billing.payment.verified",
      entityType: "CommercialPurchase",
      entityId: updatedPurchase.id,
      previousState: { status: params.purchase.status },
      nextState: {
        status: "PAID",
        providerPaymentId: params.providerPaymentId,
        invoiceNumber: invoice.invoiceNumber,
        entitlementCount: entitlements.length,
        source: params.source,
      },
    });
  }

  const finalPurchase = (await CommercialPurchaseModel.findById(
    updatedPurchase.id
  ).lean()) as CommercialPurchaseDoc;

  return {
    purchase: finalPurchase,
    entitlements,
    invoice,
    subscription,
  };
}

/**
 * Phase 19, 20 & 24 — Server-Side Checkout Payment Verification:
 * - Never trusts browser callback alone!
 * - Verifies HMAC-SHA256(`order_id|payment_id`) signature using backend key secret.
 * - Fetches authoritative payment state from gateway adapter.
 * - If payment is only `authorized` (not yet captured), records `AUTHORIZED` and DOES NOT
 *   grant entitlements or issue a paid invoice!
 * - Only when gateway confirms `captured` does it grant entitlements & issue invoice.
 */
export async function verifyCheckoutPayment(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<{
  verified: boolean;
  status: CommercialPurchaseDoc["status"];
  purchase: CommercialPurchaseDoc;
  entitlements: CommercialEntitlementDoc[];
  invoice: BillingInvoiceDoc | null;
  subscription: CommercialSubscriptionMetaDoc | null;
  message: string;
}> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Payment Verification");
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await connectToMongoDB();

  const input = verifyCheckoutPaymentSchema.parse(rawInput);

  const purchase = await CommercialPurchaseModel.findById(input.purchaseId).lean();
  if (!purchase) {
    throw new BillingNotFoundError("Purchase record not found.");
  }

  assertPurchaseAccess(actor, purchase as CommercialPurchaseDoc);

  if (purchase.providerOrderId !== input.razorpayOrderId) {
    throw new BillingValidationError(
      "Submitted Razorpay order ID does not match the server-created purchase order.",
      "ORDER_ID_MISMATCH"
    );
  }

  // Already paid: safe idempotent return (browser refresh / duplicate callback)
  if (purchase.status === "PAID") {
    const [entitlements, invoice, subscription] = await Promise.all([
      CommercialEntitlementModel.find({ purchaseId: purchase.id }).lean(),
      purchase.invoiceId
        ? BillingInvoiceModel.findById(purchase.invoiceId).lean()
        : null,
      purchase.subscriptionId
        ? CommercialSubscriptionMetaModel.findById(purchase.subscriptionId).lean()
        : null,
    ]);
    return {
      verified: true,
      status: "PAID",
      purchase: purchase as CommercialPurchaseDoc,
      entitlements: entitlements as CommercialEntitlementDoc[],
      invoice: (invoice as BillingInvoiceDoc | null) ?? null,
      subscription: (subscription as CommercialSubscriptionMetaDoc | null) ?? null,
      message: "Payment already verified and settled.",
    };
  }

  if (purchase.expiresAt <= new Date() && purchase.status === "PENDING_PAYMENT") {
    throw new BillingValidationError(
      "This checkout session has expired. Please initiate a fresh checkout.",
      "CHECKOUT_EXPIRED"
    );
  }

  // 1. Cryptographic HMAC-SHA256 signature verification
  const adapter = getPaymentGatewayAdapter();
  const validSig = adapter.verifyCheckoutSignature({
    orderId: input.razorpayOrderId,
    paymentId: input.razorpayPaymentId,
    signature: input.razorpaySignature,
  });
  if (!validSig) {
    throw new BillingValidationError(
      "Payment signature verification failed. Entitlements were not granted.",
      "INVALID_PAYMENT_SIGNATURE"
    );
  }

  // 2. Authoritative provider status fetch
  const gatewayPayment = await adapter.fetchPayment(input.razorpayPaymentId);

  if (
    gatewayPayment.amountPaise > 0 &&
    gatewayPayment.amountPaise !== purchase.totalAmountPaise
  ) {
    throw new BillingConflictError(
      "Gateway payment amount does not match server purchase total.",
      "AMOUNT_MISMATCH",
      {
        expectedPaise: purchase.totalAmountPaise,
        receivedPaise: gatewayPayment.amountPaise,
      }
    );
  }

  if (gatewayPayment.status === "failed") {
    const failRes = resolvePurchaseTransition(purchase.status, "FAILED");
    if (failRes.outcome === "TRANSITION") {
      await CommercialPurchaseModel.updateOne(
        { _id: purchase.id },
        {
          $set: {
            status: "FAILED",
            providerPaymentId: input.razorpayPaymentId,
            failureReason: gatewayPayment.errorDescription ?? "Payment failed at gateway.",
            updatedAt: new Date(),
          },
        }
      );
      if (purchase.paymentId) {
        await prisma.payment.update({
          where: { id: purchase.paymentId },
          data: {
            status: "FAILED",
            gatewayPaymentId: input.razorpayPaymentId,
            failureReason: gatewayPayment.errorDescription ?? "Payment failed at gateway.",
          },
        });
      }
      await recordBillingAudit({
        actorId: actor.userId,
        action: "billing.payment.failed",
        entityType: "CommercialPurchase",
        entityId: purchase.id,
        nextState: { status: "FAILED", reason: gatewayPayment.errorDescription },
      });
    }
    const updated = (await CommercialPurchaseModel.findById(
      purchase.id
    ).lean()) as CommercialPurchaseDoc;
    return {
      verified: false,
      status: updated.status,
      purchase: updated,
      entitlements: [],
      invoice: null,
      subscription: null,
      message: gatewayPayment.errorDescription ?? "Payment failed at payment gateway.",
    };
  }

  // Authorized but NOT YET CAPTURED -> record AUTHORIZED, do NOT grant entitlements!
  if (gatewayPayment.status === "authorized" && !gatewayPayment.captured) {
    const authRes = resolvePurchaseTransition(purchase.status, "AUTHORIZED");
    if (authRes.outcome === "TRANSITION") {
      await CommercialPurchaseModel.updateOne(
        { _id: purchase.id },
        {
          $set: {
            status: "AUTHORIZED",
            providerPaymentId: input.razorpayPaymentId,
            updatedAt: new Date(),
          },
        }
      );
      if (purchase.paymentId) {
        await prisma.payment.update({
          where: { id: purchase.paymentId },
          data: {
            status: "AUTHORIZED",
            gatewayPaymentId: input.razorpayPaymentId,
          },
        });
      }
    }
    const updated = (await CommercialPurchaseModel.findById(
      purchase.id
    ).lean()) as CommercialPurchaseDoc;
    return {
      verified: false,
      status: updated.status,
      purchase: updated,
      entitlements: [],
      invoice: null,
      subscription: null,
      message:
        "Payment is authorized and awaiting capture confirmation before entitlements and invoice are issued.",
    };
  }

  // Confirmed CAPTURED -> settle idempotently
  const settled = await finalizeVerifiedCapturedPurchase({
    purchase: purchase as CommercialPurchaseDoc,
    providerPaymentId: input.razorpayPaymentId,
    actorId: actor.userId,
    source: "CHECKOUT_VERIFY",
  });

  return {
    verified: true,
    status: settled.purchase.status,
    purchase: settled.purchase,
    entitlements: settled.entitlements,
    invoice: settled.invoice,
    subscription: settled.subscription,
    message: "Payment verified and entitlements activated.",
  };
}

/**
 * Phase 22 & 23 — Secure Raw-Body Razorpay Webhook Processor:
 * - Verifies `X-Razorpay-Signature` HMAC-SHA256 against exact raw request body string!
 * - Deduplicates via unique `providerEventId` (`x-razorpay-event-id` or deterministic hash).
 * - Handles out-of-order deliveries cleanly (`IGNORED_OUT_OF_ORDER`).
 * - Supports `payment.authorized`, `payment.captured`, `payment.failed`, `refund.processed`,
 *   `subscription.activated`, `subscription.charged`, `subscription.cancelled`.
 */
export async function processRazorpayWebhook(params: {
  rawBody: string;
  signatureHeader: string | null;
  eventIdHeader?: string | null;
}): Promise<{
  ok: boolean;
  status: PaymentWebhookEventDoc["processingStatus"];
  eventId: string;
  eventType: string;
}> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Razorpay Webhook");
  await connectToMongoDB();

  const adapter = getPaymentGatewayAdapter();
  const signatureVerified = adapter.verifyWebhookSignature(
    params.rawBody,
    params.signatureHeader
  );

  if (!signatureVerified) {
    throw new BillingDomainError(
      "INVALID_WEBHOOK_SIGNATURE",
      "Invalid Razorpay webhook signature.",
      401
    );
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(params.rawBody) as Record<string, unknown>;
  } catch {
    throw new BillingValidationError("Webhook payload is not valid JSON.", "INVALID_JSON");
  }

  const eventType =
    typeof parsed.event === "string" && parsed.event.trim().length > 0
      ? parsed.event.trim()
      : "unknown";
  const payloadHash = createHash("sha256").update(params.rawBody).digest("hex");

  const payloadObj = (parsed.payload ?? {}) as Record<string, { entity?: Record<string, unknown> }>;
  const paymentEntity = payloadObj.payment?.entity ?? {};
  const refundEntity = payloadObj.refund?.entity ?? {};
  const subEntity = payloadObj.subscription?.entity ?? {};

  const providerOrderId =
    typeof paymentEntity.order_id === "string" ? paymentEntity.order_id : null;
  const providerPaymentId =
    typeof paymentEntity.id === "string"
      ? paymentEntity.id
      : typeof refundEntity.payment_id === "string"
        ? refundEntity.payment_id
        : null;
  const providerSubscriptionId =
    typeof subEntity.id === "string" ? subEntity.id : null;
  const providerRefundId =
    typeof refundEntity.id === "string" ? refundEntity.id : null;

  const providerEventId =
    params.eventIdHeader?.trim() ||
    `rzp_evt_${createHash("sha256")
      .update(`${eventType}:${providerOrderId ?? ""}:${providerPaymentId ?? ""}:${providerRefundId ?? ""}:${providerSubscriptionId ?? ""}:${String(parsed.created_at ?? payloadHash)}`)
      .digest("hex")
      .slice(0, 32)}`;

  // Deduplication check
  const existingEvent = await PaymentWebhookEventModel.findOne({
    providerEventId,
  }).lean();
  if (existingEvent) {
    return {
      ok: true,
      status: "IGNORED_DUPLICATE",
      eventId: existingEvent.id,
      eventType,
    };
  }

  const eventRecordId = `wh_${randomUUID()}`;
  const sanitizedPayload = {
    event: eventType,
    created_at: parsed.created_at ?? null,
    order_id: providerOrderId,
    payment_id: providerPaymentId,
    payment_status: paymentEntity.status ?? null,
    amount: paymentEntity.amount ?? refundEntity.amount ?? null,
    currency: paymentEntity.currency ?? refundEntity.currency ?? null,
    refund_id: providerRefundId,
    subscription_id: providerSubscriptionId,
  };

  try {
    await PaymentWebhookEventModel.create({
      _id: eventRecordId,
      id: eventRecordId,
      provider: "RAZORPAY",
      providerEventId,
      eventType,
      providerOrderId,
      providerPaymentId,
      providerSubscriptionId,
      providerRefundId,
      signatureVerified: true,
      payloadHash,
      sanitizedPayload,
      processingStatus: "RECEIVED",
      errorMessage: null,
      receivedAt: new Date(),
      processedAt: null,
    });
  } catch (err: unknown) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      return {
        ok: true,
        status: "IGNORED_DUPLICATE",
        eventId: providerEventId,
        eventType,
      };
    }
    throw err;
  }

  let finalStatus: PaymentWebhookEventDoc["processingStatus"] = "PROCESSED";
  let errorMessage: string | null = null;

  try {
    if (
      eventType === "payment.authorized" ||
      eventType === "payment.captured" ||
      eventType === "payment.failed"
    ) {
      const purchase = providerOrderId
        ? await CommercialPurchaseModel.findOne({ providerOrderId }).lean()
        : providerPaymentId
          ? await CommercialPurchaseModel.findOne({ providerPaymentId }).lean()
          : null;

      if (!purchase) {
        finalStatus = "NEEDS_RECONCILIATION";
        errorMessage = "No matching internal purchase found for provider order/payment ID.";
      } else if (eventType === "payment.authorized") {
        const res = resolvePurchaseTransition(purchase.status, "AUTHORIZED");
        if (res.outcome === "IGNORE_OUT_OF_ORDER" || res.outcome === "NOOP_SAME") {
          finalStatus = "IGNORED_OUT_OF_ORDER";
        } else if (res.outcome === "TRANSITION") {
          await CommercialPurchaseModel.updateOne(
            { _id: purchase.id },
            {
              $set: {
                status: "AUTHORIZED",
                providerPaymentId: providerPaymentId ?? purchase.providerPaymentId,
                updatedAt: new Date(),
              },
            }
          );
          if (purchase.paymentId) {
            await prisma.payment.update({
              where: { id: purchase.paymentId },
              data: {
                status: "AUTHORIZED",
                gatewayPaymentId: providerPaymentId ?? undefined,
              },
            });
          }
        }
      } else if (eventType === "payment.captured") {
        const capturedAmount =
          typeof paymentEntity.amount === "number" ? paymentEntity.amount : null;
        if (capturedAmount !== null && capturedAmount !== purchase.totalAmountPaise) {
          finalStatus = "NEEDS_RECONCILIATION";
          errorMessage = `Captured webhook amount (${capturedAmount}) differs from purchase total (${purchase.totalAmountPaise}).`;
        } else {
          await finalizeVerifiedCapturedPurchase({
            purchase: purchase as CommercialPurchaseDoc,
            providerPaymentId: providerPaymentId ?? `pay_wh_${eventRecordId}`,
            actorId: null,
            source: "WEBHOOK",
          });
        }
      } else if (eventType === "payment.failed") {
        const res = resolvePurchaseTransition(purchase.status, "FAILED");
        if (res.outcome === "IGNORE_OUT_OF_ORDER" || res.outcome === "NOOP_SAME") {
          finalStatus = "IGNORED_OUT_OF_ORDER";
        } else if (res.outcome === "TRANSITION") {
          const reason =
            typeof paymentEntity.error_description === "string"
              ? paymentEntity.error_description
              : "Gateway reported payment failure.";
          await CommercialPurchaseModel.updateOne(
            { _id: purchase.id },
            {
              $set: {
                status: "FAILED",
                providerPaymentId: providerPaymentId ?? purchase.providerPaymentId,
                failureReason: reason,
                updatedAt: new Date(),
              },
            }
          );
          if (purchase.paymentId) {
            await prisma.payment.update({
              where: { id: purchase.paymentId },
              data: { status: "FAILED", failureReason: reason },
            });
          }
        }
      }
    } else if (eventType === "refund.processed") {
      const refundRec = providerRefundId
        ? await BillingRefundModel.findOne({ providerRefundId }).lean()
        : providerPaymentId
          ? await BillingRefundModel.findOne({ providerPaymentId }).lean()
          : null;
      if (!refundRec) {
        finalStatus = "NEEDS_RECONCILIATION";
        errorMessage = "Refund webhook could not be matched to an internal refund record.";
      } else {
        await finalizeProcessedRefund({
          refund: refundRec as BillingRefundDoc,
          actorId: refundRec.reviewedById ?? refundRec.requestedById,
        });
      }
    } else if (
      eventType === "subscription.activated" ||
      eventType === "subscription.charged" ||
      eventType === "subscription.cancelled"
    ) {
      const subMeta = providerSubscriptionId
        ? await CommercialSubscriptionMetaModel.findOne({
            providerSubscriptionId,
          }).lean()
        : null;
      if (!subMeta) {
        finalStatus = "NEEDS_RECONCILIATION";
        errorMessage = "Subscription webhook did not match an internal subscription.";
      } else if (eventType === "subscription.activated" || eventType === "subscription.charged") {
        await recordVerifiedSubscriptionRenewal({
          subscriptionId: subMeta.id,
          actorId: null,
          source: "WEBHOOK",
        });
      } else if (eventType === "subscription.cancelled") {
        await CommercialSubscriptionMetaModel.updateOne(
          { _id: subMeta.id },
          {
            $set: {
              status: "CANCELLED",
              cancelledAt: new Date(),
              autoRenew: false,
              updatedAt: new Date(),
            },
          }
        );
        await prisma.subscription.update({
          where: { id: subMeta.id },
          data: { status: "CANCELLED", cancelledAt: new Date(), autoRenew: false },
        });
      }
    }
  } catch (err) {
    finalStatus = "FAILED";
    errorMessage = err instanceof Error ? err.message : "Webhook processing error.";
  }

  await PaymentWebhookEventModel.updateOne(
    { _id: eventRecordId },
    {
      $set: {
        processingStatus: finalStatus,
        errorMessage,
        processedAt: new Date(),
      },
    }
  );

  await recordBillingAudit({
    actorId: null,
    action: "billing.webhook.processed",
    entityType: "PaymentWebhookEvent",
    entityId: eventRecordId,
    nextState: {
      eventType,
      providerEventId,
      processingStatus: finalStatus,
    },
  });

  return {
    ok: finalStatus !== "FAILED",
    status: finalStatus,
    eventId: eventRecordId,
    eventType,
  };
}

/**
 * Phase 27, 28 & 29 — Subscription Lifecycle Operations:
 * - Renewal, Failed Renewal, Cancellation, Expiration (NEVER deletes properties or media!),
 *   and Plan Upgrade/Downgrade Quote Preparation (no silent charges or invented proration!).
 */
export async function recordVerifiedSubscriptionRenewal(params: {
  subscriptionId: string;
  actorId: string | null;
  source: "WEBHOOK" | "CHECKOUT_VERIFY";
}): Promise<CommercialSubscriptionMetaDoc> {
  await connectToMongoDB();
  const sub = await CommercialSubscriptionMetaModel.findById(
    params.subscriptionId
  ).lean();
  if (!sub) {
    throw new BillingNotFoundError("Subscription not found.");
  }

  assertValidSubscriptionTransition(sub.status, "ACTIVE");
  const version = await CommercialPlanVersionModel.findById(sub.planVersionId).lean();
  const durationDays = version?.durationDays ?? 30;
  const now = new Date();
  const baseStart =
    sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
  const nextEnd = new Date(baseStart.getTime() + durationDays * 86_400_000);

  await CommercialSubscriptionMetaModel.updateOne(
    { _id: sub.id },
    {
      $set: {
        status: "ACTIVE",
        currentPeriodStart: baseStart,
        currentPeriodEnd: nextEnd,
        failedRenewalCount: 0,
        lastRenewalError: null,
        gracePeriodEndsAt: null,
        updatedAt: now,
      },
    }
  );
  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: "ACTIVE",
      startsAt: baseStart,
      endsAt: nextEnd,
    },
  });

  await recordBillingAudit({
    actorId: params.actorId,
    action: "billing.subscription.renewed",
    entityType: "Subscription",
    entityId: sub.id,
    nextState: {
      status: "ACTIVE",
      currentPeriodEnd: nextEnd.toISOString(),
      source: params.source,
    },
  });

  return (await CommercialSubscriptionMetaModel.findById(
    sub.id
  ).lean()) as CommercialSubscriptionMetaDoc;
}

export async function recordFailedSubscriptionRenewal(params: {
  subscriptionId: string;
  reason: string;
  actorId: string | null;
}): Promise<CommercialSubscriptionMetaDoc> {
  await connectToMongoDB();
  const sub = await CommercialSubscriptionMetaModel.findById(
    params.subscriptionId
  ).lean();
  if (!sub) throw new BillingNotFoundError("Subscription not found.");

  assertValidSubscriptionTransition(sub.status, "PAST_DUE");
  const config = await getDefaultAccountingConfig();
  const now = new Date();
  // Only apply grace period if explicitly configured & approved in Accounting Config!
  const gracePeriodEndsAt =
    typeof config.gracePeriodDays === "number" && config.gracePeriodDays > 0
      ? new Date(now.getTime() + config.gracePeriodDays * 86_400_000)
      : null;

  await CommercialSubscriptionMetaModel.updateOne(
    { _id: sub.id },
    {
      $set: {
        status: "PAST_DUE",
        failedRenewalCount: (sub.failedRenewalCount ?? 0) + 1,
        lastRenewalError: params.reason,
        gracePeriodEndsAt,
        updatedAt: now,
      },
    }
  );
  await prisma.subscription.update({
    where: { id: sub.id },
    data: { status: "PAST_DUE" },
  });

  return (await CommercialSubscriptionMetaModel.findById(
    sub.id
  ).lean()) as CommercialSubscriptionMetaDoc;
}

export async function cancelCustomerSubscription(
  actor: AuthorizationActor,
  subscriptionId: string,
  rawInput: unknown
): Promise<CommercialSubscriptionMetaDoc> {
  await assertMonetizationFeatureEnabled("subscriptions_management", "Subscription Management");
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await connectToMongoDB();

  const input = cancelSubscriptionSchema.parse(rawInput);
  const sub = await CommercialSubscriptionMetaModel.findById(subscriptionId).lean();
  if (!sub) throw new BillingNotFoundError("Subscription not found.");

  assertSubscriptionAccess(actor, sub as CommercialSubscriptionMetaDoc, true);
  assertValidSubscriptionTransition(sub.status, "CANCELLED");

  const now = new Date();
  if (sub.providerSubscriptionId) {
    const adapter = getPaymentGatewayAdapter();
    await adapter.cancelSubscription(sub.providerSubscriptionId, !input.immediate);
  }

  const nextStatus = input.immediate ? "CANCELLED" : sub.status;
  await CommercialSubscriptionMetaModel.updateOne(
    { _id: sub.id },
    {
      $set: {
        status: nextStatus,
        autoRenew: false,
        cancelAtPeriodEnd: !input.immediate,
        cancelledAt: now,
        cancellationReason: input.reason,
        updatedAt: now,
      },
    }
  );
  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: mapCommercialSubStatusToPrismaStatus(nextStatus),
      autoRenew: false,
      cancelledAt: now,
    },
  });

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.subscription.cancelled",
    entityType: "Subscription",
    entityId: sub.id,
    previousState: { status: sub.status },
    nextState: {
      status: nextStatus,
      cancelAtPeriodEnd: !input.immediate,
      reason: input.reason,
    },
  });

  return (await CommercialSubscriptionMetaModel.findById(
    sub.id
  ).lean()) as CommercialSubscriptionMetaDoc;
}

/**
 * Phase 29 — Subscription Expiration:
 * Expires subscription and marks linked entitlements EXPIRED.
 * STRICT SAFETY: NEVER unpublishes active properties or deletes property media!
 */
export async function expireSubscriptionSafely(params: {
  subscriptionId: string;
  actorId: string | null;
  reason: string;
}): Promise<{
  subscription: CommercialSubscriptionMetaDoc;
  expiredEntitlementsCount: number;
  propertiesUntouched: true;
}> {
  await connectToMongoDB();
  const sub = await CommercialSubscriptionMetaModel.findById(
    params.subscriptionId
  ).lean();
  if (!sub) throw new BillingNotFoundError("Subscription not found.");

  assertValidSubscriptionTransition(sub.status, "EXPIRED");
  const now = new Date();

  await CommercialSubscriptionMetaModel.updateOne(
    { _id: sub.id },
    { $set: { status: "EXPIRED", autoRenew: false, updatedAt: now } }
  );
  await prisma.subscription.update({
    where: { id: sub.id },
    data: { status: "EXPIRED", autoRenew: false },
  });

  const entRes = await CommercialEntitlementModel.updateMany(
    { subscriptionId: sub.id, status: { $in: ["PENDING", "ACTIVE"] } },
    { $set: { status: "EXPIRED", updatedAt: now } }
  );

  await recordBillingAudit({
    actorId: params.actorId,
    action: "billing.subscription.expired",
    entityType: "Subscription",
    entityId: sub.id,
    previousState: { status: sub.status },
    nextState: {
      status: "EXPIRED",
      expiredEntitlementsCount: entRes.modifiedCount,
      reason: params.reason,
      propertiesUnpublished: 0,
      mediaDeleted: 0,
    },
  });

  const updated = (await CommercialSubscriptionMetaModel.findById(
    sub.id
  ).lean()) as CommercialSubscriptionMetaDoc;
  return {
    subscription: updated,
    expiredEntitlementsCount: entRes.modifiedCount,
    propertiesUntouched: true,
  };
}

/**
 * Phase 28 — Plan Upgrade / Downgrade Preparation (Policy Preview ONLY):
 * Never silently charges or applies invented proration formulas!
 * Computes honest policy preview requiring explicit user payment confirmation for upgrades
 * or end-of-period transition for downgrades.
 */
export async function prepareSubscriptionPlanChange(
  actor: AuthorizationActor,
  subscriptionId: string,
  targetPlanCode: string
): Promise<{
  changeType: "UPGRADE" | "DOWNGRADE" | "LATERAL";
  currentPlanCode: string;
  targetPlanCode: string;
  targetPlanVersionId: string;
  currentPricePaise: number;
  targetPricePaise: number;
  effectiveAt: string;
  prorationApplied: false;
  requiresExplicitCheckoutConfirmation: boolean;
  policyNote: string;
}> {
  await assertMonetizationFeatureEnabled("subscriptions_management", "Subscription Plan Change");
  await connectToMongoDB();

  const sub = await CommercialSubscriptionMetaModel.findById(subscriptionId).lean();
  if (!sub) throw new BillingNotFoundError("Subscription not found.");
  assertSubscriptionAccess(actor, sub as CommercialSubscriptionMetaDoc, true);

  const [currentVersion, targetPlan] = await Promise.all([
    CommercialPlanVersionModel.findById(sub.planVersionId).lean(),
    CommercialPlanModel.findOne({
      internalCode: targetPlanCode,
      publicationStatus: "APPROVED_FOR_PUBLIC",
    }).lean(),
  ]);
  if (!targetPlan || !targetPlan.currentVersionId) {
    throw new BillingNotFoundError("Target approved commercial plan not found.");
  }
  const targetVersion = await CommercialPlanVersionModel.findById(
    targetPlan.currentVersionId
  ).lean();
  if (!targetVersion) {
    throw new BillingNotFoundError("Target plan active version not found.");
  }

  const currentPricePaise = currentVersion?.baseAmountPaise ?? 0;
  const targetPricePaise = targetVersion.baseAmountPaise;
  const changeType =
    targetPricePaise > currentPricePaise
      ? "UPGRADE"
      : targetPricePaise < currentPricePaise
        ? "DOWNGRADE"
        : "LATERAL";

  const effectiveAt =
    changeType === "DOWNGRADE" ? sub.currentPeriodEnd : new Date();

  return {
    changeType,
    currentPlanCode: sub.planCode,
    targetPlanCode: targetPlan.internalCode,
    targetPlanVersionId: targetVersion.id,
    currentPricePaise,
    targetPricePaise,
    effectiveAt: effectiveAt.toISOString(),
    prorationApplied: false,
    requiresExplicitCheckoutConfirmation: changeType === "UPGRADE",
    policyNote:
      changeType === "UPGRADE"
        ? "Upgrades are never silently charged. Complete explicit checkout confirmation to activate the upgraded plan."
        : "Downgrades take effect at the end of the current billing period without deleting existing published properties.",
  };
}

/**
 * Phase 43 — Controlled Admin Subscription Adjustment:
 * Strictly forbids arbitrarily marking unpaid subscriptions ACTIVE/PAID!
 * Only permits auditable operational transitions (`EXPIRE | CANCEL | MARK_PAST_DUE`) with mandatory reason.
 */
export async function adminAdjustSubscriptionStatus(
  actor: AuthorizationActor,
  subscriptionId: string,
  rawInput: unknown
): Promise<CommercialSubscriptionMetaDoc> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Subscription Management");
  const input = adminSubscriptionAdjustSchema.parse(rawInput);

  if (input.action === "EXPIRE") {
    const res = await expireSubscriptionSafely({
      subscriptionId,
      actorId: actor.userId,
      reason: input.reason,
    });
    return res.subscription;
  }

  if (input.action === "MARK_PAST_DUE") {
    const res = await recordFailedSubscriptionRenewal({
      subscriptionId,
      reason: input.reason,
      actorId: actor.userId,
    });
    await recordBillingAudit({
      actorId: actor.userId,
      action: "billing.subscription.adjusted",
      entityType: "Subscription",
      entityId: subscriptionId,
      nextState: { action: input.action, reason: input.reason },
    });
    return res;
  }

  return cancelCustomerSubscription(actor, subscriptionId, {
    reason: input.reason,
    immediate: true,
  });
}

/**
 * Phase 30 — Refund Request & Authorized Provider Refund Workflow:
 * Never fakes a completed refund; tracks provider status and issues Rule 53 credit notes
 * + entitlement revocation ONLY when provider confirms `processed`.
 */
export async function createRefundRequest(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<BillingRefundDoc> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Refund Requests");
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await connectToMongoDB();

  const input = refundRequestSchema.parse(rawInput);

  const existing = await BillingRefundModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    return existing as BillingRefundDoc;
  }

  const purchase = await CommercialPurchaseModel.findById(input.purchaseId).lean();
  if (!purchase) throw new BillingNotFoundError("Purchase not found.");
  assertPurchaseAccess(actor, purchase as CommercialPurchaseDoc);

  if (purchase.status !== "PAID" && purchase.status !== "PARTIALLY_REFUNDED") {
    throw new BillingValidationError(
      `Only verified PAID purchases are eligible for refund requests (current status: ${purchase.status}).`
    );
  }

  const priorRefunds = await BillingRefundModel.find({
    purchaseId: purchase.id,
    status: { $in: ["REQUESTED", "APPROVED_PENDING_PROVIDER", "PROVIDER_SUBMITTED", "PROCESSED"] },
  }).lean();
  const alreadyCommittedPaise = priorRefunds.reduce((s, r) => s + r.amountPaise, 0);
  const requestedAmountPaise = input.amountPaise ?? purchase.totalAmountPaise - alreadyCommittedPaise;

  if (requestedAmountPaise <= 0 || alreadyCommittedPaise + requestedAmountPaise > purchase.totalAmountPaise) {
    throw new BillingValidationError(
      "Requested refund amount exceeds refundable purchase balance."
    );
  }

  const now = new Date();
  const id = `ref_${randomUUID()}`;
  const doc: BillingRefundDoc = {
    _id: id,
    id,
    idempotencyKey: input.idempotencyKey,
    purchaseId: purchase.id,
    paymentId: purchase.paymentId,
    provider: purchase.provider,
    providerPaymentId: purchase.providerPaymentId,
    providerRefundId: null,
    amountPaise: requestedAmountPaise,
    currency: purchase.currency,
    reason: input.reason,
    eligibilityNotes: input.eligibilityNotes ?? null,
    status: "REQUESTED",
    requestedById: actor.userId,
    reviewedById: null,
    reviewedAt: null,
    processedAt: null,
    creditNoteId: null,
    entitlementRevoked: false,
    createdAt: now,
    updatedAt: now,
  };

  await BillingRefundModel.create(doc);

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.refund.requested",
    entityType: "BillingRefund",
    entityId: id,
    nextState: {
      purchaseId: purchase.id,
      amountPaise: requestedAmountPaise,
      reason: input.reason,
    },
  });

  return doc;
}

async function finalizeProcessedRefund(params: {
  refund: BillingRefundDoc;
  actorId: string;
}): Promise<BillingRefundDoc> {
  await connectToMongoDB();
  const purchase = await CommercialPurchaseModel.findById(
    params.refund.purchaseId
  ).lean();
  if (!purchase) throw new BillingNotFoundError("Related purchase not found.");

  const now = new Date();
  const allProcessed = await BillingRefundModel.find({
    purchaseId: purchase.id,
    status: "PROCESSED",
  }).lean();
  const totalProcessedPaise =
    allProcessed
      .filter((r) => r.id !== params.refund.id)
      .reduce((s, r) => s + r.amountPaise, 0) + params.refund.amountPaise;

  const isFullRefund = totalProcessedPaise >= purchase.totalAmountPaise;
  const nextPurchaseStatus = isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED";

  await CommercialPurchaseModel.updateOne(
    { _id: purchase.id },
    { $set: { status: nextPurchaseStatus, updatedAt: now } }
  );
  if (purchase.paymentId) {
    await prisma.payment.update({
      where: { id: purchase.paymentId },
      data: {
        status: mapPurchaseStatusToPaymentRecordStatus(nextPurchaseStatus),
      },
    });
  }

  let entitlementRevoked = params.refund.entitlementRevoked;
  if (isFullRefund && !entitlementRevoked) {
    await revokeEntitlementsForPurchase({
      purchaseId: purchase.id,
      targetStatus: "REFUNDED",
      actorId: params.actorId,
      reason: `Full refund processed (${params.refund.id})`,
    });
    entitlementRevoked = true;
  }

  let creditNoteId = params.refund.creditNoteId;
  if (!creditNoteId && purchase.invoiceId) {
    const invoice = await BillingInvoiceModel.findById(purchase.invoiceId).lean();
    if (invoice) {
      const cn = await issueCreditNoteForRefund({
        invoice: invoice as BillingInvoiceDoc,
        refundId: params.refund.id,
        refundAmountPaise: params.refund.amountPaise,
        reason: params.refund.reason,
        issuedById: params.actorId,
      });
      creditNoteId = cn.id;
    }
  }

  const updated = (await BillingRefundModel.findByIdAndUpdate(
    params.refund.id,
    {
      $set: {
        status: "PROCESSED",
        processedAt: params.refund.processedAt ?? now,
        creditNoteId,
        entitlementRevoked,
        updatedAt: now,
      },
    },
    { new: true }
  ).lean()) as BillingRefundDoc;

  await recordBillingAudit({
    actorId: params.actorId,
    action: "billing.refund.processed",
    entityType: "BillingRefund",
    entityId: updated.id,
    nextState: {
      purchaseId: purchase.id,
      nextPurchaseStatus,
      creditNoteId,
      entitlementRevoked,
    },
  });

  return updated;
}

export async function reviewAndProcessRefund(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<BillingRefundDoc> {
  await assertBillingAdminAccess(actor, "payments_and_checkout", "Refund Administration");
  await connectToMongoDB();

  const input = refundDecisionSchema.parse(rawInput);
  const refund = await BillingRefundModel.findById(input.refundId).lean();
  if (!refund) throw new BillingNotFoundError("Refund record not found.");

  const now = new Date();
  if (input.decision === "REJECT") {
    if (!canTransitionRefundStatus(refund.status, "REJECTED")) {
      throw new BillingConflictError(
        `Cannot reject refund in status "${refund.status}".`
      );
    }
    const rejected = (await BillingRefundModel.findByIdAndUpdate(
      refund.id,
      {
        $set: {
          status: "REJECTED",
          reviewedById: actor.userId,
          reviewedAt: now,
          eligibilityNotes: input.notes,
          updatedAt: now,
        },
      },
      { new: true }
    ).lean()) as BillingRefundDoc;

    await recordBillingAudit({
      actorId: actor.userId,
      action: "billing.refund.rejected",
      entityType: "BillingRefund",
      entityId: refund.id,
      nextState: { notes: input.notes },
    });
    return rejected;
  }

  // APPROVE_AND_SUBMIT to payment provider
  if (!canTransitionRefundStatus(refund.status, "APPROVED_PENDING_PROVIDER")) {
    throw new BillingConflictError(
      `Cannot approve refund in status "${refund.status}".`
    );
  }
  if (!refund.providerPaymentId) {
    throw new BillingValidationError(
      "Cannot submit refund without a verified provider payment ID."
    );
  }

  await BillingRefundModel.updateOne(
    { _id: refund.id },
    {
      $set: {
        status: "APPROVED_PENDING_PROVIDER",
        reviewedById: actor.userId,
        reviewedAt: now,
        eligibilityNotes: input.notes,
        updatedAt: now,
      },
    }
  );

  const adapter = getPaymentGatewayAdapter();
  const providerRefund = await adapter.createRefund({
    paymentId: refund.providerPaymentId,
    amountPaise: refund.amountPaise,
    idempotencyKey: refund.idempotencyKey,
    notes: {
      refundId: refund.id,
      purchaseId: refund.purchaseId,
      reason: refund.reason.slice(0, 200),
    },
  });

  const updated = (await BillingRefundModel.findByIdAndUpdate(
    refund.id,
    {
      $set: {
        providerRefundId: providerRefund.refundId,
        status:
          providerRefund.status === "processed"
            ? "PROCESSED"
            : providerRefund.status === "failed"
              ? "FAILED"
              : "PROVIDER_SUBMITTED",
        updatedAt: new Date(),
      },
    },
    { new: true }
  ).lean()) as BillingRefundDoc;

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.refund.approved",
    entityType: "BillingRefund",
    entityId: refund.id,
    nextState: {
      providerRefundId: providerRefund.refundId,
      providerStatus: providerRefund.status,
      notes: input.notes,
    },
  });

  if (providerRefund.status === "processed") {
    return finalizeProcessedRefund({
      refund: updated,
      actorId: actor.userId!,
    });
  }

  return updated;
}

export type ReconciliationDiscrepancyType =
  | "PAID_WITHOUT_ENTITLEMENT"
  | "ENTITLEMENT_WITHOUT_VERIFIED_PAYMENT"
  | "DUPLICATE_PAYMENT"
  | "AMOUNT_MISMATCH"
  | "REFUND_MISMATCH"
  | "UNRESOLVED_PENDING_PAYMENT"
  | "MISSING_PROVIDER_EVENT";

export interface ReconciliationDiscrepancy {
  type: ReconciliationDiscrepancyType;
  severity: "HIGH" | "MEDIUM";
  entityType: string;
  entityId: string;
  summary: string;
  details: Record<string, unknown>;
}

export interface BillingRevenueSummary {
  grossCapturedPaise: number;
  taxCollectedPaise: number;
  netExTaxPaise: number;
  refundedPaise: number;
  netCollectionsAfterRefundsPaise: number;
  pendingPaymentPaise?: number;
  pendingPaymentsCount?: number;
  uniquePayingCustomersCount?: number;
  paymentAttemptsCount: number;
  capturedPaymentsCount: number;
  failedPaymentsCount: number;
  refundsProcessedCount: number;
  activeSubscriptionsCount: number;
  expiredSubscriptionsCount: number;
  featuredPromotionsCount: number;
  invoicesIssuedCount: number;
  openDiscrepanciesCount: number;
  statusCounts?: Record<string, number>;
  revenueByCategory?: Array<{
    category: string;
    grossPaise: number;
    count: number;
  }>;
  dailyTrend?: Array<{
    date: string;
    capturedPaise: number;
    refundedPaise: number;
    count: number;
  }>;
  note: string;
}

/**
 * Phase 31 & 49 — Financial Reconciliation & Factual Revenue Reporting:
 * - Produces reviewable discrepancy reports across all 7 required failure classes.
 * - NEVER auto-invents transactions to "fix" financial inconsistencies!
 * - Differentiates gross collections, taxes, refunds, and net revenue honestly.
 */
export async function runBillingReconciliationReport(
  actor: AuthorizationActor
): Promise<{
  generatedAt: string;
  gatewayStatus: RazorpayConfigStatus;
  discrepancies: ReconciliationDiscrepancy[];
  revenue: BillingRevenueSummary;
}> {
  await assertBillingAdminAccess(actor, "payments_and_checkout", "Financial Reconciliation");
  await connectToMongoDB();

  const [purchases, entitlements, invoices, refunds, webhookEvents, subscriptions, promotions] =
    await Promise.all([
      CommercialPurchaseModel.find({}).lean(),
      CommercialEntitlementModel.find({}).lean(),
      BillingInvoiceModel.find({}).lean(),
      BillingRefundModel.find({}).lean(),
      PaymentWebhookEventModel.find({}).lean(),
      CommercialSubscriptionMetaModel.find({}).lean(),
      FeaturedPromotionModel.find({}).lean(),
    ]);

  const discrepancies: ReconciliationDiscrepancy[] = [];
  const purchaseMap = new Map(purchases.map((p) => [p.id, p]));
  const entByPurchase = new Map<string, CommercialEntitlementDoc[]>();
  for (const e of entitlements) {
    if (!e.purchaseId) continue;
    const arr = entByPurchase.get(e.purchaseId) ?? [];
    arr.push(e as CommercialEntitlementDoc);
    entByPurchase.set(e.purchaseId, arr);
  }

  const invoiceByPurchase = new Map(invoices.map((i) => [i.purchaseId, i]));
  const webhookByPaymentId = new Set(
    webhookEvents
      .map((w) => w.providerPaymentId)
      .filter((id): id is string => Boolean(id))
  );

  // Detect duplicate providerPaymentId across purchases
  const paymentIdCounts = new Map<string, string[]>();
  const staleCutoff = new Date(Date.now() - 60 * 60 * 1000); // > 60 min pending

  for (const p of purchases) {
    if (p.providerPaymentId) {
      const ids = paymentIdCounts.get(p.providerPaymentId) ?? [];
      ids.push(p.id);
      paymentIdCounts.set(p.providerPaymentId, ids);
    }

    if (p.status === "PAID") {
      const expectedUnits =
        (p.planSnapshot.entitlementSpec.activeListingSlots ?? 0) +
        (p.planSnapshot.entitlementSpec.featuredListingCredits ?? 0) +
        (p.planSnapshot.entitlementSpec.featureCapabilityKeys?.length ?? 0);
      const granted = entByPurchase.get(p.id) ?? [];
      if (expectedUnits > 0 && granted.length === 0) {
        discrepancies.push({
          type: "PAID_WITHOUT_ENTITLEMENT",
          severity: "HIGH",
          entityType: "CommercialPurchase",
          entityId: p.id,
          summary: `Paid purchase ${p.id} (${p.planCode}) has no granted entitlement records.`,
          details: { purchaseId: p.id, providerPaymentId: p.providerPaymentId },
        });
      }

      const inv = invoiceByPurchase.get(p.id);
      if (inv && inv.grandTotalPaise !== p.totalAmountPaise) {
        discrepancies.push({
          type: "AMOUNT_MISMATCH",
          severity: "HIGH",
          entityType: "BillingInvoice",
          entityId: inv.id,
          summary: `Invoice ${inv.invoiceNumber} total (${inv.grandTotalPaise}) mismatches purchase total (${p.totalAmountPaise}).`,
          details: { purchaseId: p.id, invoiceId: inv.id },
        });
      }

      if (p.providerPaymentId && p.provider === "RAZORPAY" && !webhookByPaymentId.has(p.providerPaymentId)) {
        discrepancies.push({
          type: "MISSING_PROVIDER_EVENT",
          severity: "MEDIUM",
          entityType: "CommercialPurchase",
          entityId: p.id,
          summary: `Paid Razorpay purchase ${p.id} has no matching captured webhook event logged.`,
          details: { providerPaymentId: p.providerPaymentId },
        });
      }
    }

    if (
      (p.status === "PENDING_PAYMENT" || p.status === "AUTHORIZED") &&
      p.createdAt < staleCutoff
    ) {
      discrepancies.push({
        type: "UNRESOLVED_PENDING_PAYMENT",
        severity: "MEDIUM",
        entityType: "CommercialPurchase",
        entityId: p.id,
        summary: `Purchase ${p.id} has remained in "${p.status}" for over 60 minutes.`,
        details: { createdAt: p.createdAt, providerOrderId: p.providerOrderId },
      });
    }
  }

  for (const [payId, pIds] of paymentIdCounts.entries()) {
    if (pIds.length > 1) {
      discrepancies.push({
        type: "DUPLICATE_PAYMENT",
        severity: "HIGH",
        entityType: "Payment",
        entityId: payId,
        summary: `Provider payment ID ${payId} is linked to ${pIds.length} purchases.`,
        details: { purchaseIds: pIds },
      });
    }
  }

  for (const e of entitlements) {
    if (e.status === "ACTIVE" && e.purchaseId) {
      const p = purchaseMap.get(e.purchaseId);
      if (!p || p.status !== "PAID") {
        discrepancies.push({
          type: "ENTITLEMENT_WITHOUT_VERIFIED_PAYMENT",
          severity: "HIGH",
          entityType: "CommercialEntitlement",
          entityId: e.id,
          summary: `Active entitlement ${e.id} references purchase ${e.purchaseId} with status "${p?.status ?? "MISSING"}".`,
          details: { purchaseId: e.purchaseId, entitlementCode: e.entitlementCode },
        });
      }
    }
  }

  for (const r of refunds) {
    if (r.status === "PROCESSED") {
      const p = purchaseMap.get(r.purchaseId);
      if (!p || (p.status !== "REFUNDED" && p.status !== "PARTIALLY_REFUNDED")) {
        discrepancies.push({
          type: "REFUND_MISMATCH",
          severity: "HIGH",
          entityType: "BillingRefund",
          entityId: r.id,
          summary: `Processed refund ${r.id} has purchase ${r.purchaseId} still in status "${p?.status ?? "MISSING"}".`,
          details: { refundId: r.id, purchaseId: r.purchaseId },
        });
      }
    }
  }

  const capturedPurchases = purchases.filter((p) =>
    ["PAID", "REFUNDED", "PARTIALLY_REFUNDED", "DISPUTED"].includes(p.status)
  );
  const grossCapturedPaise = capturedPurchases.reduce(
    (s, p) => s + p.totalAmountPaise,
    0
  );
  const taxCollectedPaise = capturedPurchases.reduce(
    (s, p) => s + p.taxAmountPaise,
    0
  );
  const netExTaxPaise = capturedPurchases.reduce(
    (s, p) => s + p.taxableAmountPaise,
    0
  );
  const processedRefunds = refunds.filter((r) => r.status === "PROCESSED");
  const refundedPaise = processedRefunds.reduce((s, r) => s + r.amountPaise, 0);

  const pendingPurchases = purchases.filter(
    (p) => p.status === "CREATED" || p.status === "PENDING_PAYMENT" || p.status === "AUTHORIZED"
  );
  const pendingPaymentPaise = pendingPurchases.reduce((s, p) => s + p.totalAmountPaise, 0);

  const statusCounts: Record<string, number> = {};
  for (const p of purchases) {
    statusCounts[p.status] = (statusCounts[p.status] ?? 0) + 1;
  }

  const categoryMap = new Map<string, { category: string; grossPaise: number; count: number }>();
  const dailyMap = new Map<
    string,
    { date: string; capturedPaise: number; refundedPaise: number; count: number }
  >();
  const uniqueCustomers = new Set<string>();

  const toIstDateKey = (value: Date | string) => {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return "Unknown";
    const ist = new Date(dt.getTime() + 330 * 60_000);
    return ist.toISOString().slice(0, 10);
  };

  for (const p of capturedPurchases) {
    if (p.purchaserUserId) uniqueCustomers.add(p.purchaserUserId);
    const catKey = p.planSnapshot?.billingModel ?? "OTHER";
    const existingCat = categoryMap.get(catKey) ?? { category: catKey, grossPaise: 0, count: 0 };
    existingCat.grossPaise += p.totalAmountPaise;
    existingCat.count += 1;
    categoryMap.set(catKey, existingCat);

    const dayKey = toIstDateKey(p.paidAt ?? p.createdAt);
    const existingDay = dailyMap.get(dayKey) ?? {
      date: dayKey,
      capturedPaise: 0,
      refundedPaise: 0,
      count: 0,
    };
    existingDay.capturedPaise += p.totalAmountPaise;
    existingDay.count += 1;
    dailyMap.set(dayKey, existingDay);
  }

  for (const r of processedRefunds) {
    const dayKey = toIstDateKey(r.processedAt ?? r.createdAt);
    const existingDay = dailyMap.get(dayKey) ?? {
      date: dayKey,
      capturedPaise: 0,
      refundedPaise: 0,
      count: 0,
    };
    existingDay.refundedPaise += r.amountPaise;
    dailyMap.set(dayKey, existingDay);
  }

  return {
    generatedAt: new Date().toISOString(),
    gatewayStatus: getRazorpayConfigStatus(),
    discrepancies,
    revenue: {
      grossCapturedPaise,
      taxCollectedPaise,
      netExTaxPaise,
      refundedPaise,
      netCollectionsAfterRefundsPaise: Math.max(0, grossCapturedPaise - refundedPaise),
      pendingPaymentPaise,
      pendingPaymentsCount: pendingPurchases.length,
      uniquePayingCustomersCount: uniqueCustomers.size,
      paymentAttemptsCount: purchases.length,
      capturedPaymentsCount: capturedPurchases.length,
      failedPaymentsCount: purchases.filter((p) => p.status === "FAILED").length,
      refundsProcessedCount: processedRefunds.length,
      activeSubscriptionsCount: subscriptions.filter((s) => s.status === "ACTIVE").length,
      expiredSubscriptionsCount: subscriptions.filter((s) => s.status === "EXPIRED").length,
      featuredPromotionsCount: promotions.length,
      invoicesIssuedCount: invoices.length,
      openDiscrepanciesCount: discrepancies.length,
      statusCounts,
      revenueByCategory: Array.from(categoryMap.values()).sort(
        (a, b) => b.grossPaise - a.grossPaise
      ),
      dailyTrend: Array.from(dailyMap.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-30),
      note: "Factual database aggregates only. Gateway settlement fees and bank payout timing are reconciled separately from Razorpay settlement reports.",
    },
  };
}

export function assertPurchaseAccess(
  actor: AuthorizationActor,
  purchase: Pick<CommercialPurchaseDoc, "purchaserUserId" | "organizationId">
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  if (actor.roles.includes("SUPER_ADMIN") || hasPermission(actor, "admin:access_dashboard")) {
    return;
  }
  if (purchase.organizationId) {
    const belongs = actor.organizations.some(
      (o) => o.organizationId === purchase.organizationId && o.isActive
    );
    if (!belongs) {
      throw new AuthorizationError(
        "Cross-organization billing access is forbidden.",
        403,
        "FORBIDDEN"
      );
    }
    return;
  }
  if (purchase.purchaserUserId !== actor.userId) {
    throw new AuthorizationError(
      "You do not have access to this purchase.",
      403,
      "FORBIDDEN"
    );
  }
}

function assertSubscriptionAccess(
  actor: AuthorizationActor,
  sub: Pick<CommercialSubscriptionMetaDoc, "purchaserUserId" | "organizationId">,
  requireBillingPermission = false
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  if (actor.roles.includes("SUPER_ADMIN") || hasPermission(actor, "admin:access_dashboard")) {
    return;
  }
  if (sub.organizationId) {
    const belongs = actor.organizations.some(
      (o) => o.organizationId === sub.organizationId && o.isActive
    );
    if (!belongs) {
      throw new AuthorizationError(
        "Cross-organization subscription access is forbidden.",
        403,
        "FORBIDDEN"
      );
    }
    if (
      requireBillingPermission &&
      !hasPermission(actor, "organization:manage_billing", sub.organizationId)
    ) {
      throw new AuthorizationError(
        "Organization billing permission is required to modify subscriptions.",
        403,
        "FORBIDDEN"
      );
    }
    return;
  }
  if (sub.purchaserUserId !== actor.userId) {
    throw new AuthorizationError(
      "You do not have access to this subscription.",
      403,
      "FORBIDDEN"
    );
  }
}

export async function getAuthorizedPurchaseDetail(
  actor: AuthorizationActor,
  purchaseId: string
): Promise<{
  purchase: CommercialPurchaseDoc;
  entitlements: CommercialEntitlementDoc[];
  invoice: BillingInvoiceDoc | null;
  subscription: CommercialSubscriptionMetaDoc | null;
  gatewayStatus: RazorpayConfigStatus;
}> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Checkout Status");
  await connectToMongoDB();

  const purchase = await CommercialPurchaseModel.findById(purchaseId).lean();
  if (!purchase) throw new BillingNotFoundError("Purchase not found.");
  assertPurchaseAccess(actor, purchase as CommercialPurchaseDoc);

  const [entitlements, invoice, subscription] = await Promise.all([
    CommercialEntitlementModel.find({ purchaseId: purchase.id }).lean(),
    purchase.invoiceId ? BillingInvoiceModel.findById(purchase.invoiceId).lean() : null,
    purchase.subscriptionId
      ? CommercialSubscriptionMetaModel.findById(purchase.subscriptionId).lean()
      : null,
  ]);

  return {
    purchase: purchase as CommercialPurchaseDoc,
    entitlements: entitlements as CommercialEntitlementDoc[],
    invoice: (invoice as BillingInvoiceDoc | null) ?? null,
    subscription: (subscription as CommercialSubscriptionMetaDoc | null) ?? null,
    gatewayStatus: getRazorpayConfigStatus(),
  };
}

export async function getCustomerBillingAccountOverview(
  actor: AuthorizationActor,
  organizationId?: string | null
): Promise<{
  scope: { userId: string; organizationId: string | null };
  subscriptions: CommercialSubscriptionMetaDoc[];
  entitlements: CommercialEntitlementDoc[];
  purchases: CommercialPurchaseDoc[];
  invoices: BillingInvoiceDoc[];
  promotions: FeaturedPromotionDoc[];
}> {
  await assertMonetizationFeatureEnabled("subscriptions_management", "Customer Billing");
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await connectToMongoDB();

  if (organizationId) {
    const isSuperAdmin = actor.roles.includes("SUPER_ADMIN");
    const belongs = actor.organizations.some(
      (o) => o.organizationId === organizationId && o.isActive
    );
    if (!isSuperAdmin && !belongs) {
      throw new AuthorizationError(
        "Cannot access another organization's billing records.",
        403,
        "FORBIDDEN"
      );
    }
  }

  const scopeFilter = organizationId
    ? { organizationId }
    : { purchaserUserId: actor.userId, organizationId: null };
  const entScopeFilter = organizationId
    ? { organizationId }
    : { ownerUserId: actor.userId, organizationId: null };

  const [subscriptions, entitlements, purchases, invoices, promotions] =
    await Promise.all([
      CommercialSubscriptionMetaModel.find(scopeFilter)
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      CommercialEntitlementModel.find(entScopeFilter)
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      CommercialPurchaseModel.find(scopeFilter)
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      BillingInvoiceModel.find(scopeFilter)
        .sort({ issuedAt: -1 })
        .limit(30)
        .lean(),
      FeaturedPromotionModel.find(scopeFilter)
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

  return {
    scope: { userId: actor.userId, organizationId: organizationId ?? null },
    subscriptions: subscriptions as CommercialSubscriptionMetaDoc[],
    entitlements: entitlements as CommercialEntitlementDoc[],
    purchases: purchases as CommercialPurchaseDoc[],
    invoices: invoices as BillingInvoiceDoc[],
    promotions: promotions as FeaturedPromotionDoc[],
  };
}

export async function listAdminSubscriptions(
  actor: AuthorizationActor,
  options?: { status?: string; q?: string }
): Promise<CommercialSubscriptionMetaDoc[]> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Subscription Management");
  await connectToMongoDB();

  const filter: Record<string, unknown> = {};
  if (options?.status && options.status !== "ALL") {
    filter.status = options.status;
  }
  if (options?.q?.trim()) {
    const regex = new RegExp(options.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ planName: regex }, { planCode: regex }, { subscriptionId: regex }];
  }

  const rows = await CommercialSubscriptionMetaModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return rows as CommercialSubscriptionMetaDoc[];
}

export async function listAdminPaymentsAndRefunds(
  actor: AuthorizationActor,
  options?: {
    status?: string;
    q?: string;
    accountType?: string;
    billingModel?: string;
    dateRange?: "ALL" | "7d" | "30d" | "90d";
  }
): Promise<{
  purchases: CommercialPurchaseDoc[];
  refunds: BillingRefundDoc[];
  invoices: BillingInvoiceDoc[];
  entitlements?: CommercialEntitlementDoc[];
  promotions?: FeaturedPromotionDoc[];
  webhookEvents?: PaymentWebhookEventDoc[];
  gatewayStatus: RazorpayConfigStatus;
}> {
  await assertBillingAdminAccess(actor, "payments_and_checkout", "Payments Console");
  await connectToMongoDB();

  const filter: Record<string, unknown> = {};
  if (options?.status && options.status !== "ALL") {
    filter.status = options.status;
  }
  if (options?.accountType && options.accountType !== "ALL") {
    filter.accountType = options.accountType;
  }
  if (options?.billingModel && options.billingModel !== "ALL") {
    filter["planSnapshot.billingModel"] = options.billingModel;
  }
  if (options?.dateRange && options.dateRange !== "ALL") {
    const days = options.dateRange === "7d" ? 7 : options.dateRange === "30d" ? 30 : 90;
    filter.createdAt = { $gte: new Date(Date.now() - days * 86_400_000) };
  }
  if (options?.q?.trim()) {
    const escaped = options.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { id: regex },
      { providerOrderId: regex },
      { providerPaymentId: regex },
      { planCode: regex },
      { "planSnapshot.publicName": regex },
      { purchaserUserId: regex },
    ];
  }

  const [purchases, refunds, invoices, entitlements, promotions, webhookEvents] = await Promise.all([
    CommercialPurchaseModel.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    BillingRefundModel.find({}).sort({ createdAt: -1 }).limit(100).lean(),
    BillingInvoiceModel.find({}).sort({ issuedAt: -1 }).limit(100).lean(),
    CommercialEntitlementModel.find({}).sort({ createdAt: -1 }).limit(100).lean(),
    FeaturedPromotionModel.find({}).sort({ createdAt: -1 }).limit(100).lean(),
    PaymentWebhookEventModel.find({}).sort({ receivedAt: -1 }).limit(50).lean(),
  ]);

  return {
    purchases: purchases as CommercialPurchaseDoc[],
    refunds: refunds as BillingRefundDoc[],
    invoices: invoices as BillingInvoiceDoc[],
    entitlements: entitlements as CommercialEntitlementDoc[],
    promotions: promotions as FeaturedPromotionDoc[],
    webhookEvents: webhookEvents as PaymentWebhookEventDoc[],
    gatewayStatus: getRazorpayConfigStatus(),
  };
}
