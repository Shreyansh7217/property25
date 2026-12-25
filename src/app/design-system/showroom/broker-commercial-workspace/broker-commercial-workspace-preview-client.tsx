"use client";

import * as React from "react";
import {
  CommercialCheckoutSkeleton,
  CommercialPaymentsSkeleton,
} from "@/components/broker/broker-commercial-primitives";
import {
  ListingCheckout,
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
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

export type CommercialQaScenario =
  | "ledger"
  | "checkout"
  | "checkout-renewal"
  | "checkout-verifying"
  | "success"
  | "failed"
  | "uncertain"
  | "refunded"
  | "empty"
  | "skeleton";

const PREVIEW_HISTORY: ListingPaymentHistoryPayload = {
  items: [
    {
      _id: "p25ord_9a8f4c120001",
      batchId: "batch_1001",
      purchaseKind: "INITIAL",
      status: "CAPTURED",
      razorpayOrderId: "order_P25Live84910",
      paymentId: "pay_P25Upi77219",
      propertyIds: ["p1", "p2", "p3", "p4", "p5"],
      unitAmountPaise: 2500,
      subtotalPaise: 12500,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 12500,
      currency: "INR",
      createdAt: "2026-12-16T07:10:00.000Z",
      capturedAt: "2026-12-16T07:12:00.000Z",
    },
    {
      _id: "p25ord_7c3d1a900002",
      batchId: "batch_1002",
      purchaseKind: "RENEWAL",
      status: "CAPTURED",
      razorpayOrderId: "order_P25Ren40122",
      paymentId: "pay_P25Card55104",
      propertyIds: ["p6", "p7", "p8"],
      unitAmountPaise: 4900,
      subtotalPaise: 14700,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 14700,
      currency: "INR",
      createdAt: "2026-12-14T11:20:00.000Z",
      capturedAt: "2026-12-14T11:21:00.000Z",
    },
    {
      _id: "p25ord_5e11ab420003",
      batchId: "batch_1003",
      purchaseKind: "INITIAL",
      status: "PENDING",
      razorpayOrderId: "order_P25Pend31008",
      paymentId: null,
      propertyIds: ["p9", "p10", "p11", "p12", "p13"],
      unitAmountPaise: 2500,
      subtotalPaise: 12500,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 12500,
      currency: "INR",
      createdAt: "2026-12-16T09:40:00.000Z",
      capturedAt: null,
    },
    {
      _id: "p25ord_3b90ff180004",
      batchId: "batch_1004",
      purchaseKind: "INITIAL",
      status: "FAILED",
      razorpayOrderId: "order_P25Fail90112",
      paymentId: null,
      propertyIds: ["p14", "p15", "p16", "p17", "p18"],
      unitAmountPaise: 2500,
      subtotalPaise: 12500,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 12500,
      currency: "INR",
      createdAt: "2026-12-12T14:05:00.000Z",
      capturedAt: null,
      failureReason:
        "The payment provider reported a failed attempt. You can retry this same order.",
    },
    {
      _id: "p25ord_1a22cc770005",
      batchId: "batch_1005",
      purchaseKind: "RENEWAL",
      status: "REFUNDED",
      razorpayOrderId: "order_P25Ref22014",
      paymentId: "pay_P25Nb88310",
      propertyIds: ["p19"],
      unitAmountPaise: 4900,
      subtotalPaise: 4900,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 4900,
      currency: "INR",
      createdAt: "2026-12-09T09:15:00.000Z",
      capturedAt: "2026-12-09T09:16:00.000Z",
    },
  ],
  total: 5,
  page: 1,
  pageSize: 20,
};

const PREVIEW_CANDIDATES: ManagedPropertyRowDto[] = [
  {
    id: "cprop_1",
    slug: "dlf-phase-5-residence",
    referenceCode: "P25-GGM-1042",
    title: "4 BHK Golf-Facing Residence, DLF Phase 5",
    status: "DRAFT",
    version: 1,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: "Golf Course Road",
    price: 54000000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    mediaCount: 9,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T07:30:00.000Z",
    publishedAt: null,
  },
  {
    id: "cprop_2",
    slug: "worli-sky-residence",
    referenceCode: "P25-MUM-1189",
    title: "3 BHK Sea-Facing Sky Residence, Worli",
    status: "DRAFT",
    version: 1,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Mumbai",
    locality: "Lower Parel · Worli",
    price: 89500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/cities/mumbai.jpg",
    mediaCount: 12,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-15T14:00:00.000Z",
    publishedAt: null,
  },
  {
    id: "cprop_3",
    slug: "cyber-city-office-suite",
    referenceCode: "P25-GGM-2091",
    title: "Grade-A Furnished Commercial Office Suite, 4,800 sq.ft.",
    status: "DRAFT",
    version: 1,
    purposeCode: "LEASE",
    categoryName: "Commercial",
    propertyTypeName: "Office Space",
    city: "Gurugram",
    locality: "DLF Cyber City",
    price: 460000,
    priceFrequency: "MONTHLY",
    coverImageUrl: "/images/categories/retail-showrooms.jpg",
    mediaCount: 6,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T05:15:00.000Z",
    publishedAt: null,
  },
  {
    id: "cprop_4",
    slug: "sector-65-corner-plot",
    referenceCode: "P25-GGM-3044",
    title: "320 Sq.Yd. North-East Park-Facing Plot, Sector 65",
    status: "DRAFT",
    version: 1,
    purposeCode: "SALE",
    categoryName: "Land",
    propertyTypeName: "Residential Plot",
    city: "Gurugram",
    locality: "Golf Course Extension",
    price: 42500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/land-plots.jpg",
    mediaCount: 3,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-14T16:10:00.000Z",
    publishedAt: null,
  },
  {
    id: "cprop_5",
    slug: "noida-sector-43-lease",
    referenceCode: "P25-NOI-4102",
    title: "3 BHK Park-View Residence for Lease, Sector 43",
    status: "DRAFT",
    version: 1,
    purposeCode: "RENT",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Noida",
    locality: "Sector 43",
    price: 78000,
    priceFrequency: "MONTHLY",
    coverImageUrl: "/images/cities/noida.jpg",
    mediaCount: 7,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-13T11:30:00.000Z",
    publishedAt: null,
  },
];

const PREVIEW_CHECKOUT_BATCH: ListingCheckoutBatch = {
  _id: "batch_1001",
  purchaseKind: "INITIAL",
  minimumProperties: 5,
  propertyIds: PREVIEW_CANDIDATES.map((p) => p.id),
  properties: PREVIEW_CANDIDATES.map((p) => ({
    id: p.id,
    title: p.title,
    location: `${p.locality}, ${p.city}`,
    type: p.purposeCode === "SALE" ? "BUY" : p.purposeCode,
    propertyType: p.propertyTypeName,
    price: p.price,
    thumbnail: p.coverImageUrl,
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
};

const PREVIEW_RENEWAL_BATCH: ListingCheckoutBatch = {
  _id: "batch_ren_2001",
  purchaseKind: "RENEWAL",
  minimumProperties: 1,
  propertyIds: ["cprop_1", "cprop_2"],
  properties: PREVIEW_CHECKOUT_BATCH.properties.slice(0, 2),
  pricing: { taxLabel: "No additional tax configured" },
  quote: {
    unitAmountPaise: 4900,
    subtotalPaise: 9800,
    taxPaise: 0,
    totalPaise: 9800,
    currency: "INR",
  },
  order: null,
};

const PREVIEW_SUCCESS_ORDER: ListingPaymentDetailData = {
  _id: "p25ord_9a8f4c120001",
  batchId: "batch_1001",
  purchaseKind: "INITIAL",
  status: "CAPTURED",
  razorpayOrderId: "order_P25Live84910",
  paymentId: "pay_P25Upi77219",
  unitAmountPaise: 2500,
  subtotalPaise: 12500,
  taxPaise: 0,
  taxLabel: "No additional tax configured",
  totalPaise: 12500,
  currency: "INR",
  propertyIds: ["cprop_1", "cprop_2", "cprop_3", "cprop_4", "cprop_5"],
  createdAt: "2026-12-16T07:10:00.000Z",
  capturedAt: "2026-12-16T07:12:00.000Z",
  failureReason: null,
  periods: [
    {
      propertyId: "cprop_1",
      status: "ACTIVE",
      startsAt: "2026-12-16T07:15:00.000Z",
      expiresAt: "2027-01-15T07:15:00.000Z",
    },
    {
      propertyId: "cprop_2",
      status: "READY",
      startsAt: null,
      expiresAt: null,
    },
  ],
  items: [
    { _id: "it_1", propertyId: "cprop_1", status: "SUBMITTED", feePaise: 2500 },
    { _id: "it_2", propertyId: "cprop_2", status: "SUBMITTED", feePaise: 2500 },
    { _id: "it_3", propertyId: "cprop_3", status: "SUBMITTED", feePaise: 2500 },
    { _id: "it_4", propertyId: "cprop_4", status: "PAID", feePaise: 2500 },
    { _id: "it_5", propertyId: "cprop_5", status: "PAID", feePaise: 2500 },
  ],
  attempts: [
    {
      paymentId: "pay_P25Upi77219",
      status: "captured",
      method: "upi",
      amountPaise: 12500,
      capturedAt: "2026-12-16T07:12:00.000Z",
    },
  ],
};

const PREVIEW_FAILED_ORDER: ListingPaymentDetailData = {
  ...PREVIEW_SUCCESS_ORDER,
  _id: "p25ord_3b90ff180004",
  batchId: "batch_1004",
  status: "FAILED",
  razorpayOrderId: "order_P25Fail90112",
  paymentId: null,
  createdAt: "2026-12-12T14:05:00.000Z",
  capturedAt: null,
  failureReason:
    "The payment provider reported a failed attempt. Your saved drafts remain preserved and you can retry this exact order.",
  periods: [],
  items: PREVIEW_SUCCESS_ORDER.items.map((it) => ({
    ...it,
    status: "PENDING",
  })),
  attempts: [
    {
      paymentId: "pay_P25FailAttempt1",
      status: "failed",
      method: "upi",
      amountPaise: 12500,
      createdAt: "2026-12-12T14:06:00.000Z",
    },
  ],
};

const PREVIEW_UNCERTAIN_ORDER: ListingPaymentDetailData = {
  ...PREVIEW_SUCCESS_ORDER,
  _id: "p25ord_5e11ab420003",
  batchId: "batch_1003",
  status: "PENDING",
  razorpayOrderId: "order_P25Pend31008",
  paymentId: null,
  capturedAt: null,
  failureReason: null,
  periods: [],
  items: PREVIEW_SUCCESS_ORDER.items.map((it) => ({
    ...it,
    status: "PENDING",
  })),
  attempts: [],
};

const PREVIEW_REFUNDED_ORDER: ListingPaymentDetailData = {
  ...PREVIEW_SUCCESS_ORDER,
  _id: "p25ord_1a22cc770005",
  batchId: "batch_1005",
  purchaseKind: "RENEWAL",
  status: "REFUNDED",
  razorpayOrderId: "order_P25Ref22014",
  paymentId: "pay_P25Nb88310",
  unitAmountPaise: 4900,
  subtotalPaise: 4900,
  totalPaise: 4900,
  propertyIds: ["cprop_1"],
  createdAt: "2026-12-09T09:15:00.000Z",
  capturedAt: "2026-12-09T09:16:00.000Z",
  periods: [
    {
      propertyId: "cprop_1",
      status: "REVOKED",
      startsAt: null,
      expiresAt: null,
    },
  ],
  items: [
    { _id: "it_r1", propertyId: "cprop_1", status: "REFUNDED", feePaise: 4900 },
  ],
  attempts: [
    {
      paymentId: "pay_P25Nb88310",
      status: "refunded",
      method: "netbanking",
      amountPaise: 4900,
      capturedAt: "2026-12-09T09:16:00.000Z",
    },
  ],
};

export function BrokerCommercialWorkspacePreviewClient({
  initialScenario,
}: {
  initialScenario: CommercialQaScenario;
}) {
  const [scenario, setScenario] =
    React.useState<CommercialQaScenario>(initialScenario);

  const simulateHistory = React.useCallback(
    async (statusFilter: string): Promise<ListingPaymentHistoryPayload> => {
      const items = statusFilter
        ? PREVIEW_HISTORY.items.filter((o) => o.status === statusFilter)
        : PREVIEW_HISTORY.items;
      return {
        items,
        total: items.length,
        page: 1,
        pageSize: 20,
      };
    },
    []
  );

  return (
    <BrokerDashboardShell
      fullName="Meera Kapoor"
      email="meera@apexrealty.in"
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={true}
      brokerAgency={{
        id: "org_1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={4}
      initialPathname={
        scenario.startsWith("checkout")
          ? "/dashboard/broker/listing-checkout"
          : scenario === "success" ||
              scenario === "failed" ||
              scenario === "uncertain" ||
              scenario === "refunded"
            ? "/dashboard/broker/payments/p25ord_9a8f4c120001"
            : "/dashboard/broker/payments"
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-2 text-xs">
        <span className="px-2 font-bold uppercase tracking-wider text-muted-foreground">
          QA Scenario:
        </span>
        {(
          [
            { id: "ledger", label: "Payment Ledger" },
            { id: "checkout", label: "₹25 Checkout" },
            { id: "checkout-renewal", label: "₹49 Renewal" },
            { id: "checkout-verifying", label: "Verifying State" },
            { id: "success", label: "Payment Success" },
            { id: "uncertain", label: "Pending / Uncertain" },
            { id: "failed", label: "Payment Failed" },
            { id: "refunded", label: "Refunded" },
            { id: "empty", label: "Empty Ledger" },
            { id: "skeleton", label: "Skeletons" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setScenario(item.id)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              scenario === item.id
                ? "bg-primary text-primary-foreground"
                : "bg-warm text-foreground hover:bg-primary-subtle"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {scenario === "ledger" ? (
        <ListingPaymentHistory
          key="ledger"
          initial={PREVIEW_HISTORY}
          onFetchHistory={simulateHistory}
        />
      ) : scenario === "checkout" ? (
        <ListingCheckout
          key="checkout"
          initialBatch={PREVIEW_CHECKOUT_BATCH}
          candidates={PREVIEW_CANDIDATES}
          unitAmountPaise={2500}
          maxProperties={100}
          broker={{ name: "Meera Kapoor", email: "meera@apexrealty.in" }}
          onRequest={async () => PREVIEW_CHECKOUT_BATCH as never}
        />
      ) : scenario === "checkout-renewal" ? (
        <ListingCheckout
          key="checkout-renewal"
          initialBatch={PREVIEW_RENEWAL_BATCH}
          candidates={PREVIEW_CANDIDATES.slice(0, 2)}
          unitAmountPaise={4900}
          maxProperties={100}
          broker={{ name: "Meera Kapoor", email: "meera@apexrealty.in" }}
          renewalPropertyId="cprop_1"
          onRequest={async () => PREVIEW_RENEWAL_BATCH as never}
        />
      ) : scenario === "checkout-verifying" ? (
        <ListingCheckout
          key="checkout-verifying"
          initialBatch={PREVIEW_CHECKOUT_BATCH}
          candidates={PREVIEW_CANDIDATES}
          unitAmountPaise={2500}
          maxProperties={100}
          broker={{ name: "Meera Kapoor", email: "meera@apexrealty.in" }}
          initialPhase="VERIFYING_PAYMENT"
          onRequest={async () => PREVIEW_CHECKOUT_BATCH as never}
        />
      ) : scenario === "success" ? (
        <ListingPaymentDetail
          key="success"
          viewContext="success"
          initialOrder={PREVIEW_SUCCESS_ORDER}
          onRefreshOrder={async () => PREVIEW_SUCCESS_ORDER}
          onSubmitPaidListings={async () => ({
            results: [{ submitted: true }],
            updatedOrder: {
              ...PREVIEW_SUCCESS_ORDER,
              items: PREVIEW_SUCCESS_ORDER.items.map((it) => ({
                ...it,
                status: "SUBMITTED",
              })),
            },
          })}
        />
      ) : scenario === "failed" ? (
        <ListingPaymentDetail
          key="failed"
          viewContext="failed"
          initialOrder={PREVIEW_FAILED_ORDER}
          onRefreshOrder={async () => PREVIEW_FAILED_ORDER}
        />
      ) : scenario === "uncertain" ? (
        <ListingPaymentDetail
          key="uncertain"
          initialOrder={PREVIEW_UNCERTAIN_ORDER}
          onRefreshOrder={async () => PREVIEW_UNCERTAIN_ORDER}
        />
      ) : scenario === "refunded" ? (
        <ListingPaymentDetail
          key="refunded"
          initialOrder={PREVIEW_REFUNDED_ORDER}
          onRefreshOrder={async () => PREVIEW_REFUNDED_ORDER}
        />
      ) : scenario === "empty" ? (
        <ListingPaymentHistory
          key="empty"
          initial={{ items: [], total: 0, page: 1, pageSize: 20 }}
          onFetchHistory={async () => ({
            items: [],
            total: 0,
            page: 1,
            pageSize: 20,
          })}
        />
      ) : (
        <div className="space-y-6">
          <CommercialPaymentsSkeleton rows={4} />
          <CommercialCheckoutSkeleton />
        </div>
      )}
    </BrokerDashboardShell>
  );
}
