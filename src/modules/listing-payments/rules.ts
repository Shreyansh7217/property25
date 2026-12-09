import { z } from "zod";
export const propertyIdsSchema = z
  .array(z.string().cuid())
  .min(1)
  .max(100)
  .superRefine((ids, ctx) => {
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({
        code: "custom",
        message: "Duplicate property IDs are not allowed.",
      });
  });
export const batchInputSchema = z
  .object({ propertyIds: propertyIdsSchema })
  .strict();
export const createOrderSchema = z
  .object({ batchId: z.string().uuid() })
  .strict();
export const verifyListingPaymentSchema = z
  .object({
    razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
    razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
    razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
  })
  .strict();
export function calculateListingPrice(
  count: number,
  unitAmountPaise: number,
  taxBasisPoints = 0,
  maxProperties = 100,
) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > Math.min(100, maxProperties)
  )
    throw new Error("Select between one and 100 properties.");
  if (
    !Number.isSafeInteger(unitAmountPaise) ||
    unitAmountPaise < 100 ||
    unitAmountPaise > 10000000
  )
    throw new Error("Invalid listing price configuration.");
  if (
    !Number.isInteger(taxBasisPoints) ||
    taxBasisPoints < 0 ||
    taxBasisPoints > 10000
  )
    throw new Error("Invalid tax configuration.");
  const subtotalPaise = count * unitAmountPaise;
  const taxPaise = Number(
    (BigInt(subtotalPaise) * BigInt(taxBasisPoints) + 5000n) / 10000n,
  );
  return {
    unitAmountPaise,
    subtotalPaise,
    taxPaise,
    totalPaise: subtotalPaise + taxPaise,
    currency: "INR" as const,
  };
}
export class ListingPaymentError extends Error {
  constructor(
    message: string,
    readonly statusCode = 400,
    readonly code = "LISTING_PAYMENT_ERROR",
  ) {
    super(message);
  }
}
export function assertCapturedPayment(
  order: {
    razorpayOrderId?: string | null;
    totalPaise: number;
    currency: string;
  },
  payment: {
    order_id: string;
    amount: number | string;
    currency: string;
    status: string;
    captured: boolean;
    amount_refunded?: number;
  },
  gatewayOrder: {
    id: string;
    amount: number | string;
    currency: string;
    status: string;
    amount_paid: number | string;
  },
) {
  if (
    payment.order_id !== order.razorpayOrderId ||
    gatewayOrder.id !== order.razorpayOrderId
  )
    throw new ListingPaymentError(
      "Payment does not belong to this order.",
      409,
    );
  if (
    Number(payment.amount) !== order.totalPaise ||
    Number(gatewayOrder.amount) !== order.totalPaise ||
    Number(gatewayOrder.amount_paid) !== order.totalPaise
  )
    throw new ListingPaymentError(
      "Payment amount does not match the order.",
      409,
    );
  if (
    payment.currency !== order.currency ||
    gatewayOrder.currency !== order.currency
  )
    throw new ListingPaymentError(
      "Payment currency does not match the order.",
      409,
    );
  if (
    payment.status !== "captured" ||
    !payment.captured ||
    gatewayOrder.status !== "paid" ||
    (payment.amount_refunded ?? 0) > 0
  )
    throw new ListingPaymentError(
      "Payment is not fully captured or has been refunded. Check payment history before retrying.",
      409,
      "PAYMENT_NOT_CAPTURED",
    );
}

export const LISTING_DAYS = 30;
export const BROKER_MINIMUM_PROPERTIES = 5;
export const LISTING_FEES = { BROKER: { initial: 2500, renewal: 4900 }, OWNER: { initial: 9900, renewal: 14900 } } as const;
export function listingPeriodEnd(start: Date) { return new Date(start.getTime() + LISTING_DAYS * 86400000); }
export function assertCheckoutCount(count: number, accountType: "BROKER" | "OWNER", renewal: boolean) {
  if (accountType === "OWNER" ? count !== 1 : count < (renewal ? 1 : BROKER_MINIMUM_PROPERTIES) || count > 100)
    throw new ListingPaymentError(accountType === "OWNER" ? "Select exactly one Self Owner property." : renewal ? "Select between 1 and 100 properties to renew." : "Brokers must select at least 5 new properties per payment.");
}
