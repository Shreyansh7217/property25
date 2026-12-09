import { describe, it, expect } from "vitest";
import {
  assertCheckoutCount, LISTING_FEES, listingPeriodEnd,
  assertCapturedPayment,
  batchInputSchema,
  calculateListingPrice,
  propertyIdsSchema,
  verifyListingPaymentSchema,
} from "@/modules/listing-payments/rules";
const propertyId = "cm12345678901234567890123";
describe("Property25 listing pricing", () => {
  it.each([1, 2, 3, 4, 5])("prices %i listings at ₹25 each", (count) => {
    expect(calculateListingPrice(count, 2500)).toEqual({
      unitAmountPaise: 2500,
      subtotalPaise: count * 2500,
      taxPaise: 0,
      totalPaise: count * 2500,
      currency: "INR",
    });
  });
  it.each([0, 101, -1, 1.5, NaN])("rejects invalid count %s", (count) =>
    expect(() => calculateListingPrice(count, 2500)).toThrow(),
  );
  it("honors lower configured batch maximum and future configured pricing", () => {
    expect(() => calculateListingPrice(3, 2500, 0, 2)).toThrow();
    expect(calculateListingPrice(2, 3000).totalPaise).toBe(6000);
  });
  it("only adds explicitly configured tax using integer rounding", () =>
    expect(calculateListingPrice(3, 2500, 1800)).toMatchObject({
      subtotalPaise: 7500,
      taxPaise: 1350,
      totalPaise: 8850,
    }));
  it.each([NaN, 2.5, -1, 0, Infinity])(
    "rejects invalid unit price %s",
    (unit) => expect(() => calculateListingPrice(1, unit)).toThrow(),
  );
  it("rejects duplicates, invalid IDs, excess properties, and client supplied prices", () => {
    expect(propertyIdsSchema.safeParse([propertyId, propertyId]).success).toBe(
      false,
    );
    expect(propertyIdsSchema.safeParse(["invalid"]).success).toBe(false);
    expect(propertyIdsSchema.safeParse(Array(6).fill(propertyId)).success).toBe(
      false,
    );
    expect(
      batchInputSchema.safeParse({ propertyIds: [propertyId], totalPaise: 1 })
        .success,
    ).toBe(false);
  });
});
describe("Captured listing payment requirements", () => {
  const local = {
    razorpayOrderId: "order_test",
    totalPaise: 2500,
    currency: "INR",
  };
  const payment = {
    order_id: "order_test",
    amount: 2500,
    currency: "INR",
    status: "captured",
    captured: true,
  };
  const order = {
    id: "order_test",
    amount: 2500,
    amount_paid: 2500,
    currency: "INR",
    status: "paid",
  };
  it("accepts a captured payment and paid order with matching amount and currency", () =>
    expect(() => assertCapturedPayment(local, payment, order)).not.toThrow());
  it.each([
    { order_id: "order_other" },
    { amount: 1 },
    { currency: "USD" },
    { status: "authorized", captured: false },
    { amount_refunded: 1 },
  ])("rejects mismatched or unavailable payment %j", (override) =>
    expect(() =>
      assertCapturedPayment(local, { ...payment, ...override }, order),
    ).toThrow(),
  );
  it.each([
    { status: "attempted" },
    { amount_paid: 0 },
    { amount: 1 },
    { currency: "USD" },
  ])("rejects invalid order %j", (override) =>
    expect(() =>
      assertCapturedPayment(local, payment, { ...order, ...override }),
    ).toThrow(),
  );
  it("rejects malformed callback signatures and arbitrary status changes", () =>
    expect(
      verifyListingPaymentSchema.safeParse({
        razorpay_order_id: "order_abc",
        razorpay_payment_id: "pay_abc",
        razorpay_signature: "bad",
        status: "CAPTURED",
      }).success,
    ).toBe(false));
});

describe("30 day pricing policy",()=>{
 it("requires five or more initial broker listings but permits individual renewals",()=>{
   for(const n of [1,2,3,4])expect(()=>assertCheckoutCount(n,"BROKER",false)).toThrow("at least 5");
   for(const n of [5,6,20,100])expect(()=>assertCheckoutCount(n,"BROKER",false)).not.toThrow();
   expect(()=>assertCheckoutCount(1,"BROKER",true)).not.toThrow();
   expect(()=>assertCheckoutCount(2,"OWNER",false)).toThrow();
 });
 it("charges the requested initial and renewal rates",()=>{expect(LISTING_FEES).toEqual({BROKER:{initial:2500,renewal:4900},OWNER:{initial:9900,renewal:14900}})});
 it("uses an exact 30 day interval across month boundaries",()=>{expect(listingPeriodEnd(new Date("2026-12-20T12:00:00Z")).toISOString()).toBe("2027-01-19T12:00:00.000Z")});
});
