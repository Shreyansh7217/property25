import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminBillingPlansConsole } from "@/components/admin/admin-billing-plans-console";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import { AdminPaymentsConsole } from "@/components/admin/admin-payments-console";
import { AdminSubscriptionsConsole } from "@/components/admin/admin-subscriptions-console";
import { EarlyAccessCampaignSettings } from "@/components/admin/early-access-campaign-settings";
import { ListingPricingEditor } from "@/components/admin/listing-pricing-editor";
import { formatInrPaise } from "@/components/admin/monetization-management-primitives";
import type {
  BillingAccountingConfigDoc,
  BillingInvoiceDoc,
  BillingRefundDoc,
  CommercialEntitlementDoc,
  CommercialPurchaseDoc,
  CommercialSubscriptionMetaDoc,
  FeaturedPromotionDoc,
  PaymentWebhookEventDoc,
} from "@/models/Monetization";
import type {
  BillingRevenueSummary,
  ReconciliationDiscrepancy,
} from "@/modules/billing/checkout-and-subscription";
import type { PlanWithCurrentVersion } from "@/modules/billing/plan-service";
import type { RazorpayConfigStatus } from "@/modules/billing/razorpay-adapter";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/payments",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SAMPLE_GATEWAY: RazorpayConfigStatus = {
  provider: "RAZORPAY",
  configured: true,
  mode: "test",
  status: "TEST_MODE_CONFIGURED",
  keyIdPrefix: "rzp_test_***",
  hasKeySecret: true,
  hasWebhookSecret: true,
  liveModeApproved: false,
  message: "Razorpay Test Mode credentials configured (live mode disabled).",
};

const SAMPLE_ACCOUNTING: BillingAccountingConfigDoc = {
  _id: "default",
  id: "default",
  legalSellerName: "Property25 Technologies Pvt. Ltd.",
  tradeName: "PROPERTY25",
  billingAddressLine1: "Cyber Hub, Gurugram",
  billingAddressLine2: null,
  city: "Gurugram",
  stateCode: "06",
  stateName: "Haryana",
  pincode: "122002",
  gstin: null,
  gstRegistrationStatus: "UNREGISTERED_OR_PENDING",
  invoicePrefix: "P25",
  creditNotePrefix: "P25-CN",
  defaultTaxTreatment: "UNCONFIGURED_DRAFT",
  defaultSacCode: "998365",
  defaultGstRateBps: null,
  eInvoicingApplicable: false,
  paymentProvider: "RAZORPAY",
  liveModeApproved: false,
  billingSupportEmail: "billing@property25.in",
  refundPolicyUrl: null,
  gracePeriodDays: 7,
  freeListingPolicy: {
    enforcementEnabled: false,
    allowanceByAccountType: {},
    eligibleCategories: [],
    listingDurationDays: 30,
    pendingCountsTowardQuota: true,
    renewalRule: "MANUAL_ONLY",
  },
  updatedById: "admin-1",
  updatedAt: new Date("2026-12-16T10:00:00.000Z"),
};

const SAMPLE_PURCHASES: CommercialPurchaseDoc[] = [
  {
    _id: "pur-1",
    id: "pur-1",
    idempotencyKey: "idem-1",
    purchaserUserId: "user-broker-1",
    organizationId: "org-rao-1",
    accountType: "BROKER_AGENCY",
    planId: "plan-1",
    planCode: "AGENCY_GROWTH_30D",
    planVersionId: "ver-1",
    planVersionNumber: 1,
    planSnapshot: {
      publicName: "Agency Growth Subscription",
      description: "30-day agency plan",
      billingModel: "SUBSCRIPTION",
      billingInterval: "MONTHLY",
      durationDays: 30,
      entitlementSpec: {
        activeListingSlots: 25,
        featuredListingCredits: 5,
        promotionDurationDays: 14,
        promotionType: "FEATURED_LISTING",
        allowedCategories: [],
        allowedPurposes: [],
        featureCapabilityKeys: [],
        pendingCountsTowardQuota: true,
        renewalPolicy: "MANUAL_RENEWAL",
      },
    },
    quantity: 1,
    currency: "INR",
    baseAmountPaise: 499900,
    discountAmountPaise: 0,
    taxableAmountPaise: 499900,
    taxAmountPaise: 89982,
    totalAmountPaise: 589882,
    taxSnapshot: {
      taxTreatment: "TAX_EXCLUSIVE_GST",
      supplyType: "INTRA_STATE",
      sacCode: "998365",
      gstRateBps: 1800,
      cgstRateBps: 900,
      cgstAmountPaise: 44991,
      sgstRateBps: 900,
      sgstAmountPaise: 44991,
      igstRateBps: 0,
      igstAmountPaise: 0,
      totalTaxPaise: 89982,
      roundingAdjustmentPaise: 0,
      isComplianceFinal: false,
      disclaimers: ["Non-final draft until GSTIN verified"],
    },
    buyerBillingStateCode: "06",
    buyerGstin: null,
    status: "PAID",
    provider: "RAZORPAY",
    providerOrderId: "order_P25Test001",
    providerPaymentId: "pay_P25Test001",
    paymentId: "pmt-1",
    subscriptionId: "sub-1",
    invoiceId: "inv-1",
    failureReason: null,
    expiresAt: new Date("2026-12-16T10:30:00.000Z"),
    paidAt: new Date("2026-12-16T10:05:00.000Z"),
    createdAt: new Date("2026-12-16T10:00:00.000Z"),
    updatedAt: new Date("2026-12-16T10:05:00.000Z"),
  },
  {
    _id: "pur-2",
    id: "pur-2",
    idempotencyKey: "idem-2",
    purchaserUserId: "user-owner-1",
    organizationId: null,
    accountType: "OWNER",
    planId: "plan-2",
    planCode: "OWNER_FEATURED_14D",
    planVersionId: "ver-2",
    planVersionNumber: 1,
    planSnapshot: {
      publicName: "Owner Spotlight Promotion",
      description: "14-day featured boost",
      billingModel: "FEATURED_PROMOTION",
      billingInterval: "ONE_TIME",
      durationDays: 14,
      entitlementSpec: {
        activeListingSlots: 0,
        featuredListingCredits: 1,
        promotionDurationDays: 14,
        promotionType: "FEATURED_LISTING",
        allowedCategories: [],
        allowedPurposes: [],
        featureCapabilityKeys: [],
        pendingCountsTowardQuota: true,
        renewalPolicy: "NON_RENEWING",
      },
    },
    quantity: 1,
    currency: "INR",
    baseAmountPaise: 149900,
    discountAmountPaise: 0,
    taxableAmountPaise: 149900,
    taxAmountPaise: 0,
    totalAmountPaise: 149900,
    taxSnapshot: {
      taxTreatment: "UNCONFIGURED_DRAFT",
      supplyType: "UNCONFIGURED",
      sacCode: null,
      gstRateBps: null,
      cgstRateBps: 0,
      cgstAmountPaise: 0,
      sgstRateBps: 0,
      sgstAmountPaise: 0,
      igstRateBps: 0,
      igstAmountPaise: 0,
      totalTaxPaise: 0,
      roundingAdjustmentPaise: 0,
      isComplianceFinal: false,
      disclaimers: [],
    },
    buyerBillingStateCode: null,
    buyerGstin: null,
    status: "PENDING_PAYMENT",
    provider: "RAZORPAY",
    providerOrderId: "order_P25Test002",
    providerPaymentId: null,
    paymentId: null,
    subscriptionId: null,
    invoiceId: null,
    failureReason: null,
    expiresAt: new Date("2026-12-17T12:00:00.000Z"),
    paidAt: null,
    createdAt: new Date("2026-12-17T10:00:00.000Z"),
    updatedAt: new Date("2026-12-17T10:00:00.000Z"),
  },
];

const SAMPLE_INVOICES: BillingInvoiceDoc[] = [
  {
    _id: "inv-1",
    id: "inv-1",
    invoiceNumber: "P25/2026-27/00001",
    financialYear: "2026-27",
    documentType: "DRAFT_ESTIMATE",
    isComplianceFinal: false,
    complianceDisclaimers: ["Non-GST draft statement pending seller GSTIN."],
    purchaseId: "pur-1",
    paymentId: "pmt-1",
    subscriptionId: "sub-1",
    purchaserUserId: "user-broker-1",
    organizationId: "org-rao-1",
    sellerSnapshot: {
      legalName: "Property25 Technologies Pvt. Ltd.",
      tradeName: "PROPERTY25",
      address: "Cyber Hub, Gurugram",
      stateCode: "06",
      stateName: "Haryana",
      gstin: null,
      gstRegistrationStatus: "UNREGISTERED_OR_PENDING",
    },
    buyerSnapshot: {
      name: "Vikramaditya Rao",
      email: "rao@example.com",
      organizationName: "Rao Prestige Realty",
      billingAddress: "Golf Course Road, Gurugram",
      stateCode: "06",
      stateName: "Haryana",
      gstin: null,
    },
    placeOfSupplyStateCode: "06",
    placeOfSupplyStateName: "Haryana",
    supplyType: "INTRA_STATE",
    reverseChargeApplicable: false,
    lineItems: [],
    subtotalPaise: 499900,
    taxableAmountPaise: 499900,
    cgstTotalPaise: 44991,
    sgstTotalPaise: 44991,
    igstTotalPaise: 0,
    totalTaxPaise: 89982,
    roundingAdjustmentPaise: 0,
    grandTotalPaise: 589882,
    currency: "INR",
    paymentReference: "pay_P25Test001",
    status: "ISSUED",
    issuedAt: new Date("2026-12-16T10:05:00.000Z"),
    creditNoteIds: [],
    createdAt: new Date("2026-12-16T10:05:00.000Z"),
    updatedAt: new Date("2026-12-16T10:05:00.000Z"),
  },
];

const SAMPLE_REFUNDS: BillingRefundDoc[] = [
  {
    _id: "ref-1",
    id: "ref-1",
    idempotencyKey: "ref-idem-1",
    purchaseId: "pur-1",
    paymentId: "pmt-1",
    provider: "RAZORPAY",
    providerPaymentId: "pay_P25Test001",
    providerRefundId: null,
    amountPaise: 100000,
    currency: "INR",
    reason: "Duplicate add-on request within 24 hours",
    eligibilityNotes: null,
    status: "REQUESTED",
    requestedById: "user-broker-1",
    reviewedById: null,
    reviewedAt: null,
    processedAt: null,
    creditNoteId: null,
    entitlementRevoked: false,
    createdAt: new Date("2026-12-16T12:00:00.000Z"),
    updatedAt: new Date("2026-12-16T12:00:00.000Z"),
  },
];

const SAMPLE_ENTITLEMENTS: CommercialEntitlementDoc[] = [
  {
    _id: "ent-1",
    id: "ent-1",
    entitlementCode: "ENT-SLOTS-001",
    ownerUserId: "user-broker-1",
    organizationId: "org-rao-1",
    purchaseId: "pur-1",
    subscriptionId: "sub-1",
    planVersionId: "ver-1",
    capabilityType: "ACTIVE_LISTING_SLOTS",
    featureCapabilityKey: null,
    totalUnits: 25,
    consumedUnits: 8,
    reservedUnits: 0,
    status: "ACTIVE",
    validFrom: new Date("2026-12-16T10:05:00.000Z"),
    validUntil: new Date("2027-01-15T10:05:00.000Z"),
    consumedResources: [],
    metadata: {},
    createdAt: new Date("2026-12-16T10:05:00.000Z"),
    updatedAt: new Date("2026-12-16T10:05:00.000Z"),
  },
];

const SAMPLE_PROMOTIONS: FeaturedPromotionDoc[] = [
  {
    _id: "promo-1",
    id: "promo-1",
    propertyId: "prop-43-1",
    projectId: null,
    purchaserUserId: "user-broker-1",
    organizationId: "org-rao-1",
    entitlementId: "ent-1",
    promotionType: "FEATURED_LISTING",
    targetCitySlug: "gurugram",
    targetCategorySlug: "residential",
    startsAt: new Date("2026-12-16T10:05:00.000Z"),
    endsAt: new Date("2026-12-30T10:05:00.000Z"),
    approvalStatus: "APPROVED",
    sponsoredLabel: "Sponsored",
    approvedById: "admin-1",
    approvedAt: new Date("2026-12-16T10:15:00.000Z"),
    rejectionReason: null,
    createdAt: new Date("2026-12-16T10:06:00.000Z"),
    updatedAt: new Date("2026-12-16T10:15:00.000Z"),
  },
];

const SAMPLE_WEBHOOKS: PaymentWebhookEventDoc[] = [
  {
    _id: "wh-1",
    id: "wh-1",
    provider: "RAZORPAY",
    providerEventId: "evt_rzp_001",
    eventType: "payment.captured",
    providerOrderId: "order_P25Test001",
    providerPaymentId: "pay_P25Test001",
    providerSubscriptionId: null,
    providerRefundId: null,
    signatureVerified: true,
    payloadHash: "abc123",
    sanitizedPayload: { amount: 589882, currency: "INR" },
    processingStatus: "PROCESSED",
    errorMessage: null,
    receivedAt: new Date("2026-12-16T10:05:01.000Z"),
    processedAt: new Date("2026-12-16T10:05:02.000Z"),
  },
];

const SAMPLE_REVENUE: BillingRevenueSummary = {
  grossCapturedPaise: 589882,
  taxCollectedPaise: 89982,
  netExTaxPaise: 499900,
  refundedPaise: 0,
  netCollectionsAfterRefundsPaise: 589882,
  pendingPaymentPaise: 149900,
  pendingPaymentsCount: 1,
  uniquePayingCustomersCount: 1,
  paymentAttemptsCount: 2,
  capturedPaymentsCount: 1,
  failedPaymentsCount: 0,
  refundsProcessedCount: 0,
  activeSubscriptionsCount: 1,
  expiredSubscriptionsCount: 0,
  featuredPromotionsCount: 1,
  invoicesIssuedCount: 1,
  openDiscrepanciesCount: 1,
  revenueByCategory: [
    { category: "SUBSCRIPTION", grossPaise: 589882, count: 1 },
  ],
  dailyTrend: [
    { date: "2026-12-16", capturedPaise: 589882, refundedPaise: 0, count: 1 },
  ],
  note: "Factual database aggregates only. Gateway settlement fees are reconciled separately.",
};

const SAMPLE_DISCREPANCIES: ReconciliationDiscrepancy[] = [
  {
    type: "UNRESOLVED_PENDING_PAYMENT",
    severity: "MEDIUM",
    entityType: "CommercialPurchase",
    entityId: "pur-2",
    summary: "Purchase pur-2 has remained in PENDING_PAYMENT for over 60 minutes.",
    details: { providerOrderId: "order_P25Test002" },
  },
];

describe("Phase 45 — Enterprise Super Admin Monetization & Financial Control Center", () => {
  it("formats integer paise with Indian Rupee precision and zero floating-point drift", () => {
    expect(formatInrPaise(2500)).toBe("₹25.00");
    expect(formatInrPaise(589882)).toBe("₹5,898.82");
    expect(formatInrPaise(12450050)).toBe("₹1,24,500.50");
    expect(formatInrPaise(0)).toBe("₹0.00");
  });

  it("renders Revenue Overview KPIs, masked gateway status, trend chart toggle, transaction drawer, and locked future modules", async () => {
    render(
      <AdminPaymentsConsole
        initialPurchases={SAMPLE_PURCHASES}
        initialRefunds={SAMPLE_REFUNDS}
        initialInvoices={SAMPLE_INVOICES}
        initialEntitlements={SAMPLE_ENTITLEMENTS}
        initialPromotions={SAMPLE_PROMOTIONS}
        initialWebhookEvents={SAMPLE_WEBHOOKS}
        initialGatewayStatus={SAMPLE_GATEWAY}
        initialDiscrepancies={SAMPLE_DISCREPANCIES}
        initialRevenue={SAMPLE_REVENUE}
        initialAccountingConfig={SAMPLE_ACCOUNTING}
      />
    );

    expect(screen.getByRole("navigation", { name: /Monetization and billing navigation/i })).toBeInTheDocument();
    expect(screen.getByTestId("gateway-health-panel")).toHaveTextContent("rzp_test_***");
    expect(screen.getByTestId("fin-kpi-gross")).toHaveTextContent("₹5,898.82");
    expect(screen.getByTestId("fin-kpi-pending")).toHaveTextContent("₹1,499.00");
    expect(screen.getByTestId("revenue-trend-chart")).toBeInTheDocument();
    expect(screen.getByTestId("locked-monetization-capabilities")).toHaveTextContent(
      /Coupons & Promotional Codes/i
    );

    // Toggle RevenueTrendChart to accessible Table view
    fireEvent.click(screen.getByRole("button", { name: /^Table$/i }));
    expect(screen.getByText("2026-12-16")).toBeInTheDocument();

    // Switch to Transactions tab and open Transaction Quick-View Drawer
    fireEvent.click(screen.getByRole("tab", { name: /Transactions \(2\)/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /^Inspect$/i })[0]!);
    expect(await screen.findByTestId("transaction-detail-drawer")).toBeInTheDocument();
    expect(screen.getByText(/Agency Growth Subscription \(AGENCY_GROWTH_30D v1\)/i)).toBeInTheDocument();

    // Switch to Invoices tab and confirm non-final draft distinction
    fireEvent.click(screen.getByRole("tab", { name: /Invoices \(1\)/i }));
    expect(screen.getByText("P25/2026-27/00001")).toBeInTheDocument();
    expect(screen.getByText(/Draft Statement \(Non-Final\)/i)).toBeInTheDocument();

    // Switch to Entitlements & Reconciliation tabs
    fireEvent.click(screen.getByRole("tab", { name: /Entitlements \(2\)/i }));
    expect(screen.getByText("ENT-SLOTS-001")).toBeInTheDocument();
    expect(screen.getByText(/Label: Sponsored/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Reconciliation \(1\)/i }));
    expect(screen.getByText(/UNRESOLVED PENDING PAYMENT/i)).toBeInTheDocument();
    expect(screen.getByText(/evt_rzp_001/)).toBeInTheDocument();
  });

  it("requires explicit review notes inside RefundConfirmationDialog before posting refund decision", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url === "/api/admin/billing/refunds" && init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          json: async () => ({ refund: { ...SAMPLE_REFUNDS[0], status: "PROVIDER_SUBMITTED" } }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          purchases: SAMPLE_PURCHASES,
          refunds: SAMPLE_REFUNDS,
          invoices: SAMPLE_INVOICES,
          discrepancies: SAMPLE_DISCREPANCIES,
          revenue: SAMPLE_REVENUE,
        }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminPaymentsConsole
        initialTab="refunds"
        initialPurchases={SAMPLE_PURCHASES}
        initialRefunds={SAMPLE_REFUNDS}
        initialInvoices={SAMPLE_INVOICES}
        initialGatewayStatus={SAMPLE_GATEWAY}
        initialDiscrepancies={SAMPLE_DISCREPANCIES}
        initialRevenue={SAMPLE_REVENUE}
        initialAccountingConfig={SAMPLE_ACCOUNTING}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Approve & Submit to Gateway/i }));
    expect(await screen.findByTestId("refund-confirmation-dialog")).toBeInTheDocument();

    const confirmBtn = screen.getByRole("button", { name: /Confirm Gateway Refund/i });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/Document policy verification/i), {
      target: { value: "Verified duplicate order within 24h eligibility policy." },
    });
    expect(confirmBtn).not.toBeDisabled();
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/billing/refunds",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            refundId: "ref-1",
            decision: "APPROVE_AND_SUBMIT",
            notes: "Verified duplicate order within 24h eligibility policy.",
          }),
        })
      );
    });
  });

  it("renders Membership Plans catalog with role filtering and customer-facing draft plan preview", () => {
    const plans: PlanWithCurrentVersion[] = [
      {
        plan: {
          _id: "plan-1",
          id: "plan-1",
          internalCode: "AGENCY_GROWTH_30D",
          publicName: "Agency Growth Plan",
          description: "For growing brokerages",
          eligibleAccountTypes: ["BROKER_AGENCY"],
          billingModel: "SUBSCRIPTION",
          currency: "INR",
          publicationStatus: "APPROVED_FOR_PUBLIC",
          currentVersionNumber: 2,
          currentVersionId: "ver-2",
          displayOrder: 1,
          isTestFixture: false,
          metadata: {},
          createdById: "admin-1",
          updatedById: "admin-1",
          createdAt: new Date("2026-12-01T00:00:00.000Z"),
          updatedAt: new Date("2026-12-10T00:00:00.000Z"),
        },
        currentVersion: {
          _id: "ver-2",
          id: "ver-2",
          planId: "plan-1",
          planCode: "AGENCY_GROWTH_30D",
          versionNumber: 2,
          baseAmountPaise: 499900,
          currency: "INR",
          taxTreatment: "TAX_EXCLUSIVE_GST",
          sacCode: "998365",
          gstRateBps: 1800,
          billingInterval: "MONTHLY",
          durationDays: 30,
          entitlementSpec: {
            activeListingSlots: 25,
            featuredListingCredits: 5,
            promotionDurationDays: 14,
            promotionType: "FEATURED_LISTING",
            allowedCategories: [],
            allowedPurposes: [],
            featureCapabilityKeys: [],
            pendingCountsTowardQuota: true,
            renewalPolicy: "MANUAL_RENEWAL",
          },
          effectiveFrom: new Date("2026-12-10T00:00:00.000Z"),
          effectiveUntil: null,
          supersededByVersionId: null,
          status: "ACTIVE",
          changeReason: "Initial approved catalog version",
          createdById: "admin-1",
          createdAt: new Date("2026-12-10T00:00:00.000Z"),
        },
      },
    ];

    render(<AdminBillingPlansConsole initialPlans={plans} mode="create" />);
    expect(screen.getByText(/Customer-Facing Plan Preview/i)).toBeInTheDocument();
    expect(screen.getByText("Agency Growth Plan")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Property Owners/i }));
    expect(screen.queryByText("Agency Growth Plan")).toBeNull();
  });

  it("renders Subscription Management with profile slide drawer and controlled transition confirmation", async () => {
    const subs: CommercialSubscriptionMetaDoc[] = [
      {
        _id: "sub-meta-1",
        id: "sub-meta-1",
        subscriptionId: "SUB-2026-001",
        purchaserUserId: "user-broker-1",
        organizationId: "org-rao-1",
        accountType: "BROKER_AGENCY",
        planId: "plan-1",
        planCode: "AGENCY_GROWTH_30D",
        planName: "Agency Growth Plan",
        planVersionId: "ver-2",
        planVersionNumber: 2,
        provider: "RAZORPAY",
        providerSubscriptionId: null,
        billingInterval: "MONTHLY",
        status: "ACTIVE",
        currentPeriodStart: new Date("2026-12-16T00:00:00.000Z"),
        currentPeriodEnd: new Date("2027-01-15T00:00:00.000Z"),
        autoRenew: false,
        mandateAuthorized: false,
        cancelAtPeriodEnd: false,
        cancelledAt: null,
        cancellationReason: null,
        failedRenewalCount: 0,
        lastRenewalError: null,
        gracePeriodEndsAt: null,
        pendingPlanChange: null,
        entitlementSnapshot: {
          activeListingSlots: 25,
          featuredListingCredits: 5,
          promotionDurationDays: 14,
          promotionType: "FEATURED_LISTING",
          allowedCategories: [],
          allowedPurposes: [],
          featureCapabilityKeys: [],
          pendingCountsTowardQuota: true,
          renewalPolicy: "MANUAL_RENEWAL",
        },
        latestPurchaseId: "pur-1",
        createdAt: new Date("2026-12-16T00:00:00.000Z"),
        updatedAt: new Date("2026-12-16T00:00:00.000Z"),
      },
    ];

    render(<AdminSubscriptionsConsole initialSubscriptions={subs} />);
    expect(screen.getByText(/Excludes one-time ₹25 fees/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Inspect$/i }));
    expect(await screen.findByTestId("subscription-detail-drawer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Cancel Subscription/i }));
    expect(await screen.findByTestId("subscription-action-dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confirm Transition/i })).toBeDisabled();
  });

  it("renders Paid Listing Pricing with fixed ₹25/₹99 fee schedule, ₹25 Campaign preview, and Default-Deny Locked Screen", () => {
    render(
      <ListingPricingEditor
        initial={{
          unitAmountPaise: 2500,
          maxProperties: 100,
          taxBasisPoints: 0,
          taxLabel: "No additional tax configured",
        }}
        overview={{
          summary: {
            totalOrders: 2,
            capturedOrders: 2,
            pendingOrCreatingOrders: 0,
            failedOrders: 0,
            capturedBrokerPaise: 12500,
            capturedOwnerPaise: 9900,
            activeListingPeriods: 6,
            reusableOwnerEntitlements: 1,
          },
          recentOrders: [
            {
              id: "ord-list-1",
              brokerId: "broker-1",
              accountType: "BROKER",
              purchaseKind: "INITIAL",
              listingDays: 30,
              propertyCount: 5,
              totalPaise: 12500,
              taxPaise: 0,
              status: "CAPTURED",
              razorpayOrderId: "order_List001",
              paymentId: "pay_List001",
              failureReason: null,
              createdAt: "2026-12-16T09:00:00.000Z",
              capturedAt: "2026-12-16T09:02:00.000Z",
            },
          ],
        }}
      />
    );

    expect(screen.getByText("Broker New Listing")).toBeInTheDocument();
    expect(screen.getAllByText("₹125.00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("ord-list-1")).toBeInTheDocument();

    render(
      <EarlyAccessCampaignSettings
        canManage={true}
        initial={{
          enabled: true,
          campaignEnabled: true,
          displayDelayMs: 5000,
          repeatFrequencyDays: 0,
          headline: "List 5 Properties at ₹25 Each — Launch Offer",
          offerPrice: 25,
          ctaText: "Unlock ₹25 Offer",
          campaignId: "p25-launch-25",
          startsAt: null,
          endsAt: null,
        }}
      />
    );
    expect(screen.getByText(/Live Visitor Offer Preview/i)).toBeInTheDocument();
    expect(screen.getByText(/No automatic recurring charges/i)).toBeInTheDocument();

    render(<AdminMonetizationLockedScreen areaTitle="Payments" featureKey="payments_and_checkout" />);
    expect(screen.getByTestId("monetization-rollout-locked-screen")).toBeInTheDocument();
  });
});
