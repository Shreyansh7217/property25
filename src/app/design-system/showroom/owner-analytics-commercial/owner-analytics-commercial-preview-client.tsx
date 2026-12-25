"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ListingCheckout } from "@/components/broker/listing-checkout";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import {
  ListingPaymentHistory,
  type ListingPaymentHistoryPayload,
  type OwnerRenewableListingSummary,
} from "@/components/broker/listing-payment-history";
import { OwnerPerformanceWorkspace } from "@/components/owner/owner-performance-workspace";
import { OwnerPropertyAnalyticsView } from "@/components/owner/owner-property-analytics-view";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import { OwnerToolsHub } from "@/components/owner/owner-tools-hub";
import type {
  OwnerAnalyticsOverviewResult,
  PropertyAnalyticsResult,
} from "@/modules/properties/analytics-service";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

const SYNTHETIC_PROPERTIES: ManagedPropertyRowDto[] = [
  {
    id: "prop-syn-1",
    slug: "sunlit-3bhk-indiranagar",
    referenceCode: "P25-BLR-401",
    title: "Sunlit 3 BHK Corner Residence with Park View",
    status: "ACTIVE",
    version: 3,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Indiranagar",
    price: 24500000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    mediaCount: 9,
    viewsTotal: 428,
    uniqueViewsTotal: 312,
    enquiryCount: 11,
    favoriteCount: 29,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-16T08:00:00.000Z",
    publishedAt: "2026-11-18T08:02:00.000Z",
    expiresAt: "2026-12-22T08:02:00.000Z",
  },
  {
    id: "prop-syn-2",
    slug: "garden-villa-whitefield",
    referenceCode: "P25-BLR-409",
    title: "4 BHK Courtyard Villa near Brookefield Tech Corridor",
    status: "ACTIVE",
    version: 2,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Villa",
    city: "Bengaluru",
    locality: "Whitefield",
    price: 41000000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/independent-villas.jpg",
    mediaCount: 6,
    viewsTotal: 215,
    uniqueViewsTotal: 168,
    enquiryCount: 4,
    favoriteCount: 18,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-15T10:15:00.000Z",
    publishedAt: "2026-12-01T10:15:00.000Z",
    expiresAt: "2027-01-01T10:15:00.000Z",
  },
  {
    id: "prop-syn-3",
    slug: "sarjapur-corner-plot",
    referenceCode: "P25-BLR-412",
    title: "East-Facing Residential Plot off Sarjapur Road",
    status: "EXPIRED",
    version: 1,
    purposeCode: "BUY",
    categoryName: "Plots & Land",
    propertyTypeName: "Residential Plot",
    city: "Bengaluru",
    locality: "Sarjapur Road",
    price: 11800000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/land-plots.jpg",
    mediaCount: 2,
    viewsTotal: 84,
    uniqueViewsTotal: 61,
    enquiryCount: 0,
    favoriteCount: 5,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-10T11:30:00.000Z",
    publishedAt: "2026-11-08T11:30:00.000Z",
    expiresAt: "2026-12-08T11:30:00.000Z",
  },
  {
    id: "prop-syn-4",
    slug: "koramangala-2bhk-draft",
    referenceCode: "P25-BLR-418",
    title: "2 BHK Furnished Flat near Koramangala 4th Block",
    status: "DRAFT",
    version: 1,
    purposeCode: "RENT",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Koramangala",
    price: 54000,
    priceFrequency: "MONTHLY",
    coverImageUrl: null,
    mediaCount: 0,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T09:15:00.000Z",
    publishedAt: null,
    expiresAt: null,
  },
];

const SYNTHETIC_OVERVIEW: OwnerAnalyticsOverviewResult = {
  rangeDays: 30,
  totals: {
    viewsTotal: 727,
    uniqueViewsTotal: 541,
    periodViews: 326,
    periodUniqueViews: 244,
    enquiryCount: 15,
    favoriteCount: 52,
  },
  series: [
    { date: "2026-11-21", viewsCount: 14, uniqueViewsCount: 11 },
    { date: "2026-11-24", viewsCount: 19, uniqueViewsCount: 14 },
    { date: "2026-11-27", viewsCount: 22, uniqueViewsCount: 17 },
    { date: "2026-11-30", viewsCount: 18, uniqueViewsCount: 13 },
    { date: "2026-12-03", viewsCount: 26, uniqueViewsCount: 19 },
    { date: "2026-12-06", viewsCount: 31, uniqueViewsCount: 23 },
    { date: "2026-12-09", viewsCount: 29, uniqueViewsCount: 22 },
    { date: "2026-12-12", viewsCount: 44, uniqueViewsCount: 33 },
    { date: "2026-12-14", viewsCount: 58, uniqueViewsCount: 43 },
    { date: "2026-12-16", viewsCount: 65, uniqueViewsCount: 49 },
  ],
  topProperties: [
    {
      id: "prop-syn-1",
      title: "Sunlit 3 BHK Corner Residence with Park View",
      slug: "sunlit-3bhk-indiranagar",
      referenceCode: "P25-BLR-401",
      status: "ACTIVE",
      viewsTotal: 428,
      uniqueViewsTotal: 312,
      enquiryCount: 11,
      favoriteCount: 29,
    },
    {
      id: "prop-syn-2",
      title: "4 BHK Courtyard Villa near Brookefield Tech Corridor",
      slug: "garden-villa-whitefield",
      referenceCode: "P25-BLR-409",
      status: "ACTIVE",
      viewsTotal: 215,
      uniqueViewsTotal: 168,
      enquiryCount: 4,
      favoriteCount: 18,
    },
    {
      id: "prop-syn-3",
      title: "East-Facing Residential Plot off Sarjapur Road",
      slug: "sarjapur-corner-plot",
      referenceCode: "P25-BLR-412",
      status: "EXPIRED",
      viewsTotal: 84,
      uniqueViewsTotal: 61,
      enquiryCount: 0,
      favoriteCount: 5,
    },
  ],
};

const SYNTHETIC_EMPTY_OVERVIEW: OwnerAnalyticsOverviewResult = {
  rangeDays: 30,
  totals: {
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    periodViews: 0,
    periodUniqueViews: 0,
    enquiryCount: 0,
    favoriteCount: 0,
  },
  series: [],
  topProperties: [],
};

const SYNTHETIC_PROPERTY_ANALYTICS: PropertyAnalyticsResult = {
  propertyId: "prop-syn-1",
  propertyTitle: "Sunlit 3 BHK Corner Residence with Park View",
  propertySlug: "sunlit-3bhk-indiranagar",
  referenceCode: "P25-BLR-401",
  status: "ACTIVE",
  rangeDays: 30,
  totals: {
    viewsTotal: 428,
    uniqueViewsTotal: 312,
    periodViews: 194,
    periodUniqueViews: 141,
    enquiryCount: 11,
    favoriteCount: 29,
    siteVisitCount: 3,
  },
  series: [
    { date: "2026-12-01", viewsCount: 12, uniqueViewsCount: 9 },
    { date: "2026-12-03", viewsCount: 18, uniqueViewsCount: 14 },
    { date: "2026-12-05", viewsCount: 15, uniqueViewsCount: 11 },
    { date: "2026-12-07", viewsCount: 24, uniqueViewsCount: 17 },
    { date: "2026-12-09", viewsCount: 21, uniqueViewsCount: 15 },
    { date: "2026-12-11", viewsCount: 29, uniqueViewsCount: 21 },
    { date: "2026-12-13", viewsCount: 34, uniqueViewsCount: 25 },
    { date: "2026-12-15", viewsCount: 41, uniqueViewsCount: 29 },
  ],
};

const SYNTHETIC_EXPIRING: OwnerRenewableListingSummary[] = [
  {
    id: "prop-syn-3",
    title: "East-Facing Residential Plot off Sarjapur Road",
    locality: "Sarjapur Road",
    city: "Bengaluru",
    status: "EXPIRED",
    expiresAt: "2026-12-08T11:30:00.000Z",
  },
  {
    id: "prop-syn-1",
    title: "Sunlit 3 BHK Corner Residence with Park View",
    locality: "Indiranagar",
    city: "Bengaluru",
    status: "ACTIVE",
    expiresAt: "2026-12-22T08:02:00.000Z",
  },
];

const SYNTHETIC_HISTORY: ListingPaymentHistoryPayload = {
  items: [
    {
      _id: "ord_owner_syn_002",
      purchaseKind: "RENEWAL",
      status: "CAPTURED",
      razorpayOrderId: "order_SynOwner002",
      paymentId: "pay_SynOwner002",
      propertyIds: ["prop-syn-1"],
      unitAmountPaise: 14900,
      subtotalPaise: 14900,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 14900,
      currency: "INR",
      createdAt: "2026-12-14T10:30:00.000Z",
      capturedAt: "2026-12-14T10:32:00.000Z",
    },
    {
      _id: "ord_owner_syn_001",
      purchaseKind: "INITIAL",
      status: "CAPTURED",
      razorpayOrderId: "order_SynOwner001",
      paymentId: "pay_SynOwner001",
      propertyIds: ["prop-syn-1"],
      unitAmountPaise: 9900,
      subtotalPaise: 9900,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 9900,
      currency: "INR",
      createdAt: "2026-11-18T08:00:00.000Z",
      capturedAt: "2026-11-18T08:02:00.000Z",
    },
    {
      _id: "ord_owner_syn_003",
      purchaseKind: "RENEWAL",
      status: "PENDING",
      razorpayOrderId: "order_SynOwner003",
      paymentId: null,
      propertyIds: ["prop-syn-3"],
      unitAmountPaise: 14900,
      subtotalPaise: 14900,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 14900,
      currency: "INR",
      createdAt: "2026-12-16T07:45:00.000Z",
      capturedAt: null,
    },
    {
      _id: "ord_owner_syn_004",
      purchaseKind: "INITIAL",
      status: "FAILED",
      razorpayOrderId: "order_SynOwner004",
      paymentId: null,
      propertyIds: ["prop-syn-4"],
      unitAmountPaise: 9900,
      subtotalPaise: 9900,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 9900,
      currency: "INR",
      createdAt: "2026-12-15T16:10:00.000Z",
      capturedAt: null,
      failureReason: "UPI authorization timed out before bank confirmation.",
    },
  ],
  total: 4,
  page: 1,
  pageSize: 20,
};

const SYNTHETIC_ORDER_CAPTURED = {
  _id: "ord_owner_syn_002",
  batchId: "batch_owner_syn_002",
  purchaseKind: "RENEWAL" as const,
  status: "CAPTURED",
  razorpayOrderId: "order_SynOwner002",
  paymentId: "pay_SynOwner002",
  unitAmountPaise: 14900,
  subtotalPaise: 14900,
  taxPaise: 0,
  taxLabel: "No additional tax configured",
  totalPaise: 14900,
  currency: "INR",
  propertyIds: ["prop-syn-1"],
  createdAt: "2026-12-14T10:30:00.000Z",
  capturedAt: "2026-12-14T10:32:00.000Z",
  periods: [
    {
      propertyId: "prop-syn-1",
      status: "ACTIVE",
      startsAt: "2026-12-14T10:32:00.000Z",
      expiresAt: "2027-01-13T10:32:00.000Z",
    },
  ],
  items: [
    {
      _id: "item_1",
      propertyId: "prop-syn-1",
      status: "SUBMITTED",
      feePaise: 14900,
    },
  ],
  attempts: [
    {
      paymentId: "pay_SynOwner002",
      status: "captured",
      method: "upi",
      amountPaise: 14900,
      capturedAt: "2026-12-14T10:32:00.000Z",
    },
  ],
};

const SYNTHETIC_ORDER_PENDING = {
  ...SYNTHETIC_ORDER_CAPTURED,
  _id: "ord_owner_syn_003",
  status: "PENDING",
  razorpayOrderId: "order_SynOwner003",
  paymentId: null,
  capturedAt: null,
  periods: [],
  items: [
    {
      _id: "item_2",
      propertyId: "prop-syn-3",
      status: "PENDING",
      feePaise: 14900,
    },
  ],
  attempts: [],
};

const SYNTHETIC_ORDER_FAILED = {
  ...SYNTHETIC_ORDER_PENDING,
  _id: "ord_owner_syn_004",
  purchaseKind: "INITIAL" as const,
  status: "FAILED",
  razorpayOrderId: "order_SynOwner004",
  unitAmountPaise: 9900,
  subtotalPaise: 9900,
  totalPaise: 9900,
  failureReason: "UPI authorization timed out before bank confirmation.",
  items: [
    {
      _id: "item_3",
      propertyId: "prop-syn-4",
      status: "FAILED",
      feePaise: 9900,
    },
  ],
};

function resolveInitialPathname(mode: string): string {
  switch (mode) {
    case "payments":
    case "skeleton-payments":
      return "/dashboard/owner/payments";
    case "checkout":
    case "renewal":
      return "/dashboard/owner/listing-checkout";
    case "payment-success":
      return "/dashboard/owner/payment-success";
    case "payment-failed":
      return "/dashboard/owner/payment-failed";
    case "payment-pending":
      return "/dashboard/owner/payments/ord_owner_syn_003";
    case "property-analytics":
      return "/dashboard/owner/properties/prop-syn-1/analytics";
    case "tools":
      return "/dashboard/owner/tools";
    default:
      return "/dashboard/owner/analytics";
  }
}

export function OwnerAnalyticsCommercialPreviewClient() {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "performance";

  return (
    <OwnerDashboardShell
      fullName="Aarav Mehta"
      email="aarav.owner@property25.test"
      emailVerified
      isAdmin={false}
      roles={["OWNER"]}
      activeRole="OWNER"
      canPost
      unreadNotifications={2}
      initialPathname={resolveInitialPathname(mode)}
    >
      {mode === "performance" ? (
        <OwnerPerformanceWorkspace
          initialOverview={SYNTHETIC_OVERVIEW}
          properties={SYNTHETIC_PROPERTIES}
        />
      ) : mode === "empty-analytics" ? (
        <OwnerPerformanceWorkspace
          initialOverview={SYNTHETIC_EMPTY_OVERVIEW}
          properties={[]}
        />
      ) : mode === "error-analytics" ? (
        <OwnerPerformanceWorkspace
          initialOverview={SYNTHETIC_OVERVIEW}
          properties={SYNTHETIC_PROPERTIES}
          initialError="Unable to refresh listing performance from analytics store. Your last confirmed numbers remain visible."
        />
      ) : mode === "property-analytics" ? (
        <OwnerPropertyAnalyticsView
          initialAnalytics={SYNTHETIC_PROPERTY_ANALYTICS}
        />
      ) : mode === "payments" ? (
        <ListingPaymentHistory
          workspace="owner"
          initial={SYNTHETIC_HISTORY}
          expiringProperties={SYNTHETIC_EXPIRING}
          onFetchHistory={async (status) => ({
            ...SYNTHETIC_HISTORY,
            items: status
              ? SYNTHETIC_HISTORY.items.filter((o) => o.status === status)
              : SYNTHETIC_HISTORY.items,
          })}
        />
      ) : mode === "checkout" ? (
        <ListingCheckout
          workspace="owner"
          availableEntitlement={false}
          initialBatch={null}
          candidates={[SYNTHETIC_PROPERTIES[3]!]}
          unitAmountPaise={9900}
          maxProperties={1}
          broker={{ name: "Aarav Mehta", email: "aarav.owner@property25.test" }}
        />
      ) : mode === "renewal" ? (
        <ListingCheckout
          workspace="owner"
          availableEntitlement={false}
          initialBatch={null}
          candidates={[SYNTHETIC_PROPERTIES[2]!]}
          unitAmountPaise={14900}
          maxProperties={1}
          renewalPropertyId="prop-syn-3"
          broker={{ name: "Aarav Mehta", email: "aarav.owner@property25.test" }}
        />
      ) : mode === "payment-pending" ? (
        <ListingPaymentDetail
          workspace="owner"
          initialOrder={SYNTHETIC_ORDER_PENDING}
          onRefreshOrder={async () => SYNTHETIC_ORDER_PENDING}
        />
      ) : mode === "payment-success" ? (
        <ListingPaymentDetail
          workspace="owner"
          viewContext="success"
          initialOrder={SYNTHETIC_ORDER_CAPTURED}
          onRefreshOrder={async () => SYNTHETIC_ORDER_CAPTURED}
        />
      ) : mode === "payment-failed" ? (
        <ListingPaymentDetail
          workspace="owner"
          viewContext="failed"
          initialOrder={SYNTHETIC_ORDER_FAILED}
          onRefreshOrder={async () => SYNTHETIC_ORDER_FAILED}
        />
      ) : mode === "tools" ? (
        <OwnerToolsHub properties={SYNTHETIC_PROPERTIES} />
      ) : mode === "skeleton-analytics" ? (
        <OwnerRouteSkeleton variant="analytics" />
      ) : mode === "skeleton-payments" ? (
        <OwnerRouteSkeleton variant="payments" />
      ) : (
        <OwnerPerformanceWorkspace
          initialOverview={SYNTHETIC_OVERVIEW}
          properties={SYNTHETIC_PROPERTIES}
        />
      )}
    </OwnerDashboardShell>
  );
}
