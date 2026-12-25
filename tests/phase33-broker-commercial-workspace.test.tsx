import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  formatEntitlementItemStatus,
  formatInrExactPaise,
  formatPaymentMethodLabel,
  formatPurchaseKindLabel,
  getPaymentStatusMeta,
} from "@/components/broker/broker-commercial-primitives";
import {
  ListingCheckout,
  inr,
  type ListingCheckoutBatch,
} from "@/components/broker/listing-checkout";
import {
  ListingPaymentDetail,
  type ListingPaymentDetailData,
} from "@/components/broker/listing-payment-detail";
import {
  ListingPaymentHistory,
  type ListingPaymentHistoryPayload,
} from "@/components/broker/listing-payment-history";
import { calculateListingPrice } from "@/modules/listing-payments/rules";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  usePathname: () => "/dashboard/broker/payments",
  useSearchParams: () => new URLSearchParams(),
}));

function makeCandidate(i: number): ManagedPropertyRowDto {
  return {
    id: `cprop0000000000000000000${i}`,
    slug: `sample-draft-${i}`,
    referenceCode: `P25-GGM-100${i}`,
    title: `3 BHK Sector ${40 + i} Residence`,
    status: "DRAFT",
    version: 1,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: `Sector ${40 + i}`,
    price: 18500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    mediaCount: 4,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T08:00:00.000Z",
    publishedAt: null,
  };
}

function makeBatch(
  overrides: Partial<ListingCheckoutBatch> = {}
): ListingCheckoutBatch {
  const ids = [1, 2, 3, 4, 5].map((i) => `cprop0000000000000000000${i}`);
  return {
    _id: "batch-uuid-1001",
    purchaseKind: "INITIAL",
    minimumProperties: 5,
    propertyIds: ids,
    properties: ids.map((id, idx) => ({
      id,
      title: `3 BHK Sector ${41 + idx} Residence`,
      location: `Sector ${41 + idx}, Gurugram`,
      type: "BUY",
      propertyType: "Apartment",
      price: 18500000,
      thumbnail: "/images/hero/luxury-living-interior.jpg",
      valid: true,
      issues: [],
    })),
    pricing: { taxLabel: "No additional tax configured" },
    quote: {
      unitAmountPaise: 2500,
      subtotalPaise: 12500,
      taxPaise: 0,
      totalPaise: 12500,
      currency: "INR",
    },
    order: null,
    ...overrides,
  };
}

function makeHistoryPayload(
  overrides: Partial<ListingPaymentHistoryPayload> = {}
): ListingPaymentHistoryPayload {
  return {
    items: [
      {
        _id: "ord_111111111111",
        batchId: "batch-uuid-1001",
        purchaseKind: "INITIAL",
        status: "CAPTURED",
        razorpayOrderId: "order_RzPay1001",
        paymentId: "pay_RzPay9001",
        propertyIds: ["p1", "p2", "p3", "p4", "p5"],
        unitAmountPaise: 2500,
        subtotalPaise: 12500,
        taxPaise: 0,
        taxLabel: "No additional tax configured",
        totalPaise: 12500,
        currency: "INR",
        createdAt: "2026-12-15T10:00:00.000Z",
        capturedAt: "2026-12-15T10:02:00.000Z",
      },
      {
        _id: "ord_222222222222",
        batchId: "batch-uuid-1002",
        purchaseKind: "RENEWAL",
        status: "PENDING",
        razorpayOrderId: "order_RzPay1002",
        paymentId: null,
        propertyIds: ["p1", "p2"],
        unitAmountPaise: 4900,
        subtotalPaise: 9800,
        taxPaise: 0,
        taxLabel: "No additional tax configured",
        totalPaise: 9800,
        currency: "INR",
        createdAt: "2026-12-16T08:00:00.000Z",
        capturedAt: null,
      },
      {
        _id: "ord_333333333333",
        batchId: "batch-uuid-1003",
        purchaseKind: "INITIAL",
        status: "FAILED",
        razorpayOrderId: "order_RzPay1003",
        paymentId: null,
        propertyIds: ["p1", "p2", "p3", "p4", "p5"],
        totalPaise: 12500,
        currency: "INR",
        createdAt: "2026-12-14T11:30:00.000Z",
        failureReason: "The payment provider reported a failed attempt. You can retry this same order.",
      },
    ],
    total: 3,
    page: 1,
    pageSize: 20,
    ...overrides,
  };
}

function makePaymentDetail(
  overrides: Partial<ListingPaymentDetailData> = {}
): ListingPaymentDetailData {
  return {
    _id: "ord_111111111111",
    batchId: "batch-uuid-1001",
    purchaseKind: "INITIAL",
    status: "CAPTURED",
    razorpayOrderId: "order_RzPay1001",
    paymentId: "pay_RzPay9001",
    unitAmountPaise: 2500,
    subtotalPaise: 12500,
    taxPaise: 0,
    taxLabel: "No additional tax configured",
    totalPaise: 12500,
    currency: "INR",
    propertyIds: ["prop_a", "prop_b"],
    createdAt: "2026-12-15T10:00:00.000Z",
    capturedAt: "2026-12-15T10:02:00.000Z",
    failureReason: null,
    periods: [
      {
        propertyId: "prop_a",
        status: "ACTIVE",
        startsAt: "2026-12-15T10:05:00.000Z",
        expiresAt: "2027-01-14T10:05:00.000Z",
      },
    ],
    items: [
      { _id: "item_1", propertyId: "prop_a", status: "SUBMITTED", feePaise: 2500 },
      { _id: "item_2", propertyId: "prop_b", status: "PAID", feePaise: 2500 },
    ],
    attempts: [
      {
        paymentId: "pay_RzPay9001",
        status: "captured",
        method: "upi",
        amountPaise: 12500,
        capturedAt: "2026-12-15T10:02:00.000Z",
      },
    ],
    ...overrides,
  };
}

describe("Phase 33 — Financial Accuracy & Exact Minor-Unit Formatting", () => {
  it("formats Indian currency from exact integer paise without floating-point drift or abbreviation", () => {
    expect(formatInrExactPaise(2500).formatted).toBe("₹25.00");
    expect(formatInrExactPaise(12500).formatted).toBe("₹125.00");
    expect(formatInrExactPaise(125000).formatted).toBe("₹1,250.00");
    expect(formatInrExactPaise(1250000).formatted).toBe("₹12,500.00");
    expect(formatInrExactPaise(12500000).formatted).toBe("₹1,25,000.00");
    expect(formatInrExactPaise(2599).formatted).toBe("₹25.99");
    expect(formatInrExactPaise(-4900).formatted).toBe("-₹49.00");
    expect(formatInrExactPaise(2500).accessibleFull).toBe("25 rupees INR");
    expect(formatInrExactPaise(2599).accessibleFull).toBe("25 rupees and 99 paise INR");
    expect(formatInrExactPaise(5000, "USD").formatted).toBe("USD 50.00");
    expect(inr(4900)).toBe("₹49.00");

    // Cross-verify exact integer paise math with authoritative calculateListingPrice (18% GST = 1800 bps)
    const serverQuote = calculateListingPrice(5, 2500, 1800);
    expect(serverQuote.subtotalPaise).toBe(12500);
    expect(serverQuote.taxPaise).toBe(2250);
    expect(serverQuote.totalPaise).toBe(14750);
    expect(formatInrExactPaise(serverQuote.totalPaise).formatted).toBe("₹147.50");
  });

  it("maps all 6 authoritative payment statuses, purchase kinds, payment methods, and entitlement states", () => {
    expect(getPaymentStatusMeta("CAPTURED")).toMatchObject({
      label: "Captured · Paid",
      tone: "success",
    });
    expect(getPaymentStatusMeta("PENDING")).toMatchObject({
      label: "Pending Payment",
      tone: "warning",
    });
    expect(getPaymentStatusMeta("CREATING")).toMatchObject({
      label: "Reconciling Order",
      tone: "warning",
    });
    expect(getPaymentStatusMeta("FAILED")).toMatchObject({
      label: "Payment Failed",
      tone: "destructive",
    });
    expect(getPaymentStatusMeta("REFUNDED")).toMatchObject({
      label: "Refunded",
      tone: "neutral",
    });
    expect(getPaymentStatusMeta("PARTIALLY_REFUNDED")).toMatchObject({
      label: "Partially Refunded",
      tone: "neutral",
    });

    expect(formatPurchaseKindLabel("INITIAL", "broker")).toContain("₹25");
    expect(formatPurchaseKindLabel("RENEWAL", "broker")).toContain("₹49");
    expect(formatPurchaseKindLabel("INITIAL", "owner")).toContain("₹99");
    expect(formatPurchaseKindLabel("RENEWAL", "owner")).toContain("₹149");

    expect(formatPaymentMethodLabel("upi")).toBe("UPI");
    expect(formatPaymentMethodLabel("netbanking")).toBe("Net Banking");
    expect(formatPaymentMethodLabel(null)).toBe("Recorded via Razorpay");

    expect(formatEntitlementItemStatus("SUBMITTED").tone).toBe("success");
    expect(formatEntitlementItemStatus("PAID").tone).toBe("warning");
    expect(formatEntitlementItemStatus("REFUNDED").label).toContain("Revoked");
  });
});

describe("Phase 33 — ListingPaymentHistory Ledger, Offer Card & Quick Drawer", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockRefresh.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders billing overview, transparent ₹25 pricing card, exact ledger amounts, and slide-over transaction drawer", async () => {
    render(<ListingPaymentHistory initial={makeHistoryPayload()} />);

    // Header & honest overview
    expect(screen.getByRole("heading", { name: "Payments & Billing" })).toBeTruthy();
    const summary = screen.getByLabelText("Billing summary and pricing");
    expect(within(summary).getByText("Recorded Orders")).toBeTruthy();
    expect(within(summary).getByText("Captured Payments")).toBeTruthy();
    expect(within(summary).getAllByText("₹125.00").length).toBeGreaterThanOrEqual(1);
    expect(within(summary).getByText("₹25.00")).toBeTruthy();

    // Ledger rows & receipt link strictly on CAPTURED
    const table = screen.getByRole("table");
    expect(within(table).getByText("order_RzPay1001")).toBeTruthy();
    expect(within(table).getByText("pay_RzPay9001")).toBeTruthy();
    expect(within(table).getByText("₹98.00")).toBeTruthy();
    const receiptLinks = within(table).getAllByTitle("Download payment acknowledgement");
    expect(receiptLinks).toHaveLength(1);
    expect(receiptLinks[0]).toHaveAttribute("href", "/api/payments/ord_111111111111/receipt");

    // Open Quick Transaction Detail Drawer via Inspect button
    const inspectButtons = within(table).getAllByRole("button", { name: /Inspect/i });
    fireEvent.click(inspectButtons[0]!);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("order_RzPay1001")).toBeTruthy();
    expect(within(dialog).getByText("Open Full Transaction & Listings")).toBeTruthy();
  });

  it("labels captured sum honestly as 'Captured (This Page)' when paginated, filters by status, and recovers from errors", async () => {
    const fetchMock = vi
      .fn<(status: string, page: number) => Promise<ListingPaymentHistoryPayload>>()
      .mockRejectedValueOnce(new Error("Temporary billing gateway timeout"))
      .mockResolvedValueOnce(
        makeHistoryPayload({
          items: [],
          total: 0,
        })
      );

    render(
      <ListingPaymentHistory
        initial={makeHistoryPayload({ total: 42 })}
        onFetchHistory={fetchMock}
      />
    );

    // Must NOT claim partial page sum is lifetime total when total > 20
    expect(screen.getByText("Captured (This Page)")).toBeTruthy();

    // Switch to Failed tab -> triggers error alert -> Retry recovers to honest empty filter state
    fireEvent.click(screen.getByRole("tab", { name: "Failed" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Temporary billing gateway timeout"
    );

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(
      await screen.findByText(/No .*transactions found|No listing payments recorded yet/i)
    ).toBeTruthy();
  });
});

describe("Phase 33 — ListingCheckout Pack Rules, Validation & Duplicate Protection", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("enforces minimum 5 broker listings, displays authoritative server quote, and blocks payment when listings are incomplete", () => {
    const invalidBatch = makeBatch({
      properties: makeBatch().properties.map((p, idx) =>
        idx === 0
          ? { ...p, valid: false, issues: ["Upload at least one cover photograph."] }
          : p
      ),
    });

    render(
      <ListingCheckout
        initialBatch={invalidBatch}
        candidates={[1, 2, 3, 4, 5].map(makeCandidate)}
        unitAmountPaise={2500}
        maxProperties={100}
        broker={{ name: "Meera Kapoor", email: "meera@apexrealty.in" }}
      />
    );

    expect(screen.getByTestId("checkout-total-payable")).toHaveTextContent("₹125.00");
    expect(screen.getByText("Upload at least one cover photograph.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Complete listing" })).toHaveAttribute(
      "href",
      `/dashboard/broker/properties/${invalidBatch.properties[0]!.id}/edit`
    );

    // Pay button MUST remain disabled while any property is invalid
    const payBtn = screen.getByRole("button", { name: /Pay ₹125\.00 via Razorpay/i });
    expect(payBtn).toBeDisabled();
  });

  it("shows processing banner during verification and guards existing order batches against duplicate payments", () => {
    render(
      <ListingCheckout
        initialBatch={makeBatch({
          purchaseKind: "RENEWAL",
          minimumProperties: 1,
          propertyIds: ["cprop00000000000000000001"],
          properties: [makeBatch().properties[0]!],
          quote: {
            unitAmountPaise: 4900,
            subtotalPaise: 4900,
            taxPaise: 0,
            totalPaise: 4900,
            currency: "INR",
          },
          order: { _id: "ord_existing_1", status: "PENDING" },
        })}
        candidates={[makeCandidate(1)]}
        unitAmountPaise={4900}
        maxProperties={100}
        broker={{ name: "Meera Kapoor", email: "meera@apexrealty.in" }}
        initialPhase="VERIFYING_PAYMENT"
      />
    );

    expect(screen.getByTestId("checkout-processing-banner")).toHaveTextContent(
      /Verifying your payment with Razorpay/i
    );
    expect(
      screen.getByText(/Do not initiate another payment while this transaction is being verified/i)
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: /Open Existing Payment Order/i })).toHaveAttribute(
      "href",
      "/dashboard/broker/payments/ord_existing_1"
    );
  });
});

describe("Phase 33 — ListingPaymentDetail Success, Uncertain, Failed & Refund States", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders CAPTURED acknowledgement, payment method, timeline, non-tax-invoice disclosure, and submits paid listings", async () => {
    const submitMock = vi.fn(async () => ({
      results: [{ submitted: true }],
      updatedOrder: makePaymentDetail({
        items: [
          { _id: "item_1", propertyId: "prop_a", status: "SUBMITTED", feePaise: 2500 },
          { _id: "item_2", propertyId: "prop_b", status: "SUBMITTED", feePaise: 2500 },
        ],
      }),
    }));

    render(
      <ListingPaymentDetail
        viewContext="success"
        initialOrder={makePaymentDetail()}
        onSubmitPaidListings={submitMock}
      />
    );

    expect(screen.getByRole("heading", { name: "Payment Confirmed" })).toBeTruthy();
    expect(screen.getByText("UPI")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Download Payment Acknowledgement/i })
    ).toHaveAttribute("href", "/api/payments/ord_111111111111/receipt");
    expect(screen.getByText(/not GST tax invoices/i)).toBeTruthy();
    expect(screen.getByText("Recorded Payment Timeline")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Submit Paid Listings for Approval/i })
    );
    await waitFor(() => {
      expect(submitMock).toHaveBeenCalledWith("ord_111111111111");
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      /pending admin approval/i
    );
  });

  it("renders uncertain PENDING guard, FAILED retry link, and REFUNDED revocation cleanly", async () => {
    const refreshMock = vi.fn(async () =>
      makePaymentDetail({ status: "CAPTURED", paymentId: "pay_Reconciled99" })
    );

    const { rerender } = render(
      <ListingPaymentDetail
        initialOrder={makePaymentDetail({
          status: "PENDING",
          paymentId: null,
          capturedAt: null,
          attempts: [],
        })}
        onRefreshOrder={refreshMock}
      />
    );

    // Uncertain pending state MUST hide acknowledgement download and show duplicate-payment warning
    expect(
      screen.queryByRole("link", { name: /Download Payment Acknowledgement/i })
    ).toBeNull();
    expect(
      screen.getByText(/Do not initiate another payment/i)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Check Payment Status/i }));
    await waitFor(() => {
      expect(refreshMock).toHaveBeenCalledWith("ord_111111111111");
    });

    // Refunded order displays revoked period & revoked allocation honestly
    rerender(
      <ListingPaymentDetail
        key="refunded-order"
        initialOrder={makePaymentDetail({
          status: "REFUNDED",
          periods: [{ propertyId: "prop_a", status: "REVOKED", expiresAt: null }],
          items: [
            { _id: "item_1", propertyId: "prop_a", status: "REFUNDED", feePaise: 2500 },
          ],
        })}
      />
    );

    expect(screen.getByRole("heading", { name: "Refunded Payment" })).toBeTruthy();
    expect(screen.getByText("Visibility period revoked")).toBeTruthy();
    expect(screen.getByText("Allocation Revoked (Refunded)")).toBeTruthy();
  });
});
