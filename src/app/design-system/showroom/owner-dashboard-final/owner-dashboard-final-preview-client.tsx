"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  ListingPaymentHistory,
  type ListingPaymentHistoryPayload,
} from "@/components/broker/listing-payment-history";
import {
  OwnerEnquiriesConsole,
  type OwnerEnquiryWorkspaceItem,
} from "@/components/owner/owner-enquiries-console";
import { OwnerListingPlanBanner } from "@/components/owner/owner-listing-plan-banner";
import { OwnerNotificationsConsole } from "@/components/owner/owner-notifications-console";
import { OwnerOverviewView } from "@/components/owner/owner-overview-view";
import { OwnerPerformanceWorkspace } from "@/components/owner/owner-performance-workspace";
import { OwnerProfileEditor } from "@/components/owner/owner-profile-editor";
import { OwnerPropertiesWorkspace } from "@/components/owner/owner-properties-workspace";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerSettingsConsole } from "@/components/owner/owner-settings-console";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import { OwnerToolsHub } from "@/components/owner/owner-tools-hub";
import type { NotificationItemDto } from "@/modules/notifications/service";
import type { OwnerDashboardOverviewDto } from "@/modules/owner/service";
import type { OwnerAnalyticsOverviewResult } from "@/modules/properties/analytics-service";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";
import { DEFAULT_OWNER_DASHBOARD_CMS_CONFIG } from "@/validations/owner-dashboard";

const SYNTHETIC_PROPERTIES: ManagedPropertyRowDto[] = [
  {
    id: "prop-owner-1",
    slug: "sunlit-3bhk-indiranagar",
    referenceCode: "P25-OWN-101",
    title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
    status: "ACTIVE",
    version: 2,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Indiranagar",
    price: 21500000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    mediaCount: 8,
    viewsTotal: 192,
    uniqueViewsTotal: 138,
    enquiryCount: 5,
    favoriteCount: 14,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-15T10:30:00Z",
    publishedAt: "2026-11-28T09:00:00Z",
    expiresAt: "2026-12-28T09:00:00Z",
  },
  {
    id: "prop-owner-2",
    slug: "2bhk-koramangala-rent",
    referenceCode: "P25-OWN-102",
    title: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
    status: "PENDING_MODERATION",
    version: 1,
    purposeCode: "RENT",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Koramangala",
    price: 54000,
    priceFrequency: "MONTHLY",
    coverImageUrl: "/images/categories/builder-floors.jpg",
    mediaCount: 5,
    viewsTotal: 64,
    uniqueViewsTotal: 42,
    enquiryCount: 2,
    favoriteCount: 4,
    hasPendingRevision: true,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T08:15:00Z",
    publishedAt: null,
    expiresAt: null,
  },
  {
    id: "prop-owner-3",
    slug: "corner-plot-sarjapur",
    referenceCode: "P25-OWN-103",
    title: "East-Facing Residential Plot off Sarjapur Road",
    status: "CHANGES_REQUESTED",
    version: 1,
    purposeCode: "BUY",
    categoryName: "Plots & Land",
    propertyTypeName: "Residential Plot",
    city: "Bengaluru",
    locality: "Sarjapur Road",
    price: 11200000,
    priceFrequency: null,
    coverImageUrl: null,
    mediaCount: 0,
    viewsTotal: 28,
    uniqueViewsTotal: 16,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason:
      "Please upload clear boundary photographs and confirm plot dimensions.",
    isVerified: false,
    updatedAt: "2026-12-14T16:40:00Z",
    publishedAt: null,
    expiresAt: null,
  },
];

const SYNTHETIC_NOTIFICATIONS: NotificationItemDto[] = [
  {
    id: "notif-1",
    type: "LISTING_MODERATION",
    title: "Listing Approved & Live",
    body: "Your 3 BHK Apartment in Indiranagar passed moderation and is now live on Property25.",
    actionUrl: "/dashboard/owner/properties/prop-owner-1",
    metadata: null,
    readAt: null,
    createdAt: "2026-12-16T10:15:00Z",
  },
  {
    id: "notif-2",
    type: "ENQUIRY_RECEIVED",
    title: "New Buyer Enquiry from Rohan Deshmukh",
    body: "Interested in scheduling a weekend site visit for Sunlit 3 BHK Apartment near 100ft Road.",
    actionUrl: "/dashboard/owner/enquiries",
    metadata: null,
    readAt: null,
    createdAt: "2026-12-16T07:40:00Z",
  },
  {
    id: "notif-3",
    type: "LISTING_MODERATION",
    title: "Moderation Note on Sarjapur Plot",
    body: "Please upload clear boundary photographs and confirm plot dimensions before publication.",
    actionUrl: "/dashboard/owner/properties/prop-owner-3/edit",
    metadata: null,
    readAt: "2026-12-15T14:00:00Z",
    createdAt: "2026-12-15T11:20:00Z",
  },
  {
    id: "notif-4",
    type: "SUBSCRIPTION_BILLING",
    title: "30-Day Owner Listing Plan Activated",
    body: "Verified Razorpay payment captured for Order order_SynOwner001 (₹99). Valid until 28 Dec 2026.",
    actionUrl: "/dashboard/owner/payments",
    metadata: null,
    readAt: "2026-12-01T09:10:00Z",
    createdAt: "2026-11-28T09:05:00Z",
  },
];

const SYNTHETIC_ANALYTICS_OVERVIEW: OwnerAnalyticsOverviewResult = {
  rangeDays: 30,
  totals: {
    viewsTotal: 284,
    uniqueViewsTotal: 196,
    periodViews: 178,
    periodUniqueViews: 124,
    enquiryCount: 7,
    favoriteCount: 18,
  },
  series: [
    { date: "2026-12-01", viewsCount: 14, uniqueViewsCount: 10 },
    { date: "2026-12-04", viewsCount: 22, uniqueViewsCount: 16 },
    { date: "2026-12-07", viewsCount: 19, uniqueViewsCount: 13 },
    { date: "2026-12-10", viewsCount: 34, uniqueViewsCount: 24 },
    { date: "2026-12-13", viewsCount: 41, uniqueViewsCount: 29 },
    { date: "2026-12-16", viewsCount: 48, uniqueViewsCount: 32 },
  ],
  topProperties: [
    {
      id: "prop-owner-1",
      title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
      slug: "sunlit-3bhk-indiranagar",
      referenceCode: "P25-OWN-101",
      status: "ACTIVE",
      viewsTotal: 192,
      uniqueViewsTotal: 138,
      enquiryCount: 5,
      favoriteCount: 14,
    },
    {
      id: "prop-owner-2",
      title: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
      slug: "2bhk-koramangala-rent",
      referenceCode: "P25-OWN-102",
      status: "PENDING_MODERATION",
      viewsTotal: 64,
      uniqueViewsTotal: 42,
      enquiryCount: 2,
      favoriteCount: 4,
    },
  ],
};

const SYNTHETIC_OVERVIEW: OwnerDashboardOverviewDto = {
  summary: {
    totalListings: 3,
    activeListings: 1,
    pendingModerationListings: 1,
    draftListings: 0,
    pausedListings: 0,
    changesRequestedListings: 1,
    rejectedListings: 0,
    soldOrRentedListings: 0,
    pendingRevisionListings: 1,
    totalViews: 284,
    totalUniqueViews: 196,
    totalEnquiries: 7,
    totalFavorites: 18,
    unreadNotifications: 2,
  },
  recentProperties: SYNTHETIC_PROPERTIES,
  pendingActionProperties: [
    {
      id: "prop-owner-3",
      slug: "corner-plot-sarjapur",
      referenceCode: "P25-OWN-103",
      title: "East-Facing Residential Plot off Sarjapur Road",
      status: "CHANGES_REQUESTED",
      moderationReason:
        "Please upload clear boundary photographs and confirm plot dimensions.",
      hasPendingRevision: false,
      mediaCount: 0,
      updatedAt: "2026-12-14T16:40:00Z",
    },
  ],
  recentEnquiries: [
    {
      id: "enq-1",
      propertyId: "prop-owner-1",
      propertyTitle: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
      propertySlug: "sunlit-3bhk-indiranagar",
      propertyReferenceCode: "P25-OWN-101",
      senderDisplayName: "Rohan Deshmukh",
      senderContactSummary: null,
      message:
        "Looking for an east-facing 3 BHK near Indiranagar metro. Can we visit this Saturday morning?",
      intent: "SITE_VISIT",
      status: "NEW",
      source: "PROPERTY_DETAIL",
      respondedAt: null,
      createdAt: "2026-12-16T07:40:00Z",
    },
    {
      id: "enq-2",
      propertyId: "prop-owner-2",
      propertyTitle: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
      propertySlug: "2bhk-koramangala-rent",
      propertyReferenceCode: "P25-OWN-102",
      senderDisplayName: "Ananya Krishnan",
      senderContactSummary: null,
      message: "Moving to Bengaluru next month. Is the apartment available from January 1?",
      intent: "RENT_INQUIRY",
      status: "CONTACTED",
      source: "PROPERTY_DETAIL",
      respondedAt: "2026-12-15T14:20:00Z",
      createdAt: "2026-12-15T11:05:00Z",
    },
  ],
  analyticsOverview: SYNTHETIC_ANALYTICS_OVERVIEW,
  recentNotifications: SYNTHETIC_NOTIFICATIONS.slice(0, 3),
  isVerificationPending: false,
  showOwnerAnalytics: true,
  cmsConfig: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
  cmsFaqs: [
    {
      question: "How long does a published Self-Owner listing stay active?",
      answer:
        "Active owner listings remain visible for 30 days (₹99 new listing, ₹149 30-day renewal) and can be renewed anytime from Listing Plan & Payments.",
    },
  ],
  accountSummary: {
    fullName: "Aarav Mehta",
    displayName: "Aarav Mehta",
    email: "aarav.mehta@example.com",
    phone: "+919845012345",
    preferredCity: "Bengaluru",
    ownershipType: "Individual Owner",
    publicIdentifier: "aarav-mehta-blr",
    showPublicProfile: true,
    publicContactPreference: "ENQUIRY_AND_PHONE",
  },
};

const EMPTY_OVERVIEW: OwnerDashboardOverviewDto = {
  ...SYNTHETIC_OVERVIEW,
  summary: {
    totalListings: 0,
    activeListings: 0,
    pendingModerationListings: 0,
    draftListings: 0,
    pausedListings: 0,
    changesRequestedListings: 0,
    rejectedListings: 0,
    soldOrRentedListings: 0,
    pendingRevisionListings: 0,
    totalViews: 0,
    totalUniqueViews: 0,
    totalEnquiries: 0,
    totalFavorites: 0,
    unreadNotifications: 0,
  },
  recentProperties: [],
  pendingActionProperties: [],
  recentEnquiries: [],
  recentNotifications: [],
  analyticsOverview: {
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
  },
};

const SYNTHETIC_WORKSPACE_ENQUIRIES: OwnerEnquiryWorkspaceItem[] = [
  {
    id: "enq-1",
    leadId: "lead-1",
    propertyId: "prop-owner-1",
    propertyTitle: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
    propertySlug: "sunlit-3bhk-indiranagar",
    propertyReferenceCode: "P25-OWN-101",
    senderDisplayName: "Rohan Deshmukh",
    senderPhone: "+919800000101",
    senderEmail: "rohan.deshmukh@property25.test",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Morning (10:00 AM – 12:00 PM IST)",
    message:
      "Looking for an east-facing 3 BHK near Indiranagar metro. Can we visit this Saturday at 11:00 AM?",
    intent: "SITE_VISIT_REQUEST",
    status: "SITE_VISIT_SCHEDULED",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: "2026-12-18T11:30:00.000Z",
    respondedAt: "2026-12-16T08:10:00.000Z",
    createdAt: "2026-12-16T07:40:00.000Z",
    siteVisits: [
      {
        id: "visit-1",
        scheduledAt: "2026-12-19T05:30:00.000Z",
        requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
        timezone: "Asia/Kolkata",
        status: "CONFIRMED",
        agentNotes: "Society visitor gate pass pre-approved for Tower B.",
      },
    ],
  },
];

const SYNTHETIC_PAYMENT_HISTORY: ListingPaymentHistoryPayload = {
  items: [
    {
      _id: "ord_owner_syn_002",
      purchaseKind: "RENEWAL",
      status: "CAPTURED",
      razorpayOrderId: "order_SynOwner002",
      paymentId: "pay_SynOwner002",
      propertyIds: ["prop-owner-1"],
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
      propertyIds: ["prop-owner-1"],
      unitAmountPaise: 9900,
      subtotalPaise: 9900,
      taxPaise: 0,
      taxLabel: "No additional tax configured",
      totalPaise: 9900,
      currency: "INR",
      createdAt: "2026-11-18T08:00:00.000Z",
      capturedAt: "2026-11-18T08:02:00.000Z",
    },
  ],
  total: 2,
  page: 1,
  pageSize: 20,
};

const VIEW_PATHNAMES: Record<string, string> = {
  overview: "/dashboard/owner",
  empty: "/dashboard/owner",
  properties: "/dashboard/owner/properties",
  enquiries: "/dashboard/owner/enquiries",
  visits: "/dashboard/owner/enquiries",
  analytics: "/dashboard/owner/analytics",
  payments: "/dashboard/owner/payments",
  tools: "/dashboard/owner/tools",
  profile: "/dashboard/owner/profile",
  settings: "/dashboard/owner/settings",
  notifications: "/dashboard/owner/notifications",
  loading: "/dashboard/owner/notifications",
  error: "/dashboard/owner",
};

export function OwnerDashboardFinalPreviewClient() {
  const sp = useSearchParams();
  const view = sp.get("view") || "overview";
  const collapsed = sp.get("collapsed") === "1";

  const pathname = VIEW_PATHNAMES[view] ?? "/dashboard/owner";

  return (
    <OwnerDashboardShell
      fullName="Aarav Mehta"
      email="aarav.mehta@example.com"
      emailVerified={true}
      roles={["OWNER"]}
      activeRole="OWNER"
      canPost={true}
      isAdmin={false}
      unreadNotifications={view === "empty" ? 0 : 2}
      initialPathname={pathname}
      initialCollapsed={collapsed}
    >
      {view === "overview" ? (
        <OwnerOverviewView
          initialOverview={SYNTHETIC_OVERVIEW}
          planBanner={
            <OwnerListingPlanBanner
              status="ALLOCATED"
              currentProperty={{
                id: "prop-owner-1",
                title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
                status: "ACTIVE",
                expiresAt: "2026-12-28T09:00:00Z",
              }}
            />
          }
        />
      ) : null}

      {view === "empty" ? (
        <OwnerOverviewView
          initialOverview={EMPTY_OVERVIEW}
          planBanner={<OwnerListingPlanBanner status="UNPAID" />}
        />
      ) : null}

      {view === "error" ? (
        <OwnerOverviewView
          initialOverview={SYNTHETIC_OVERVIEW}
          errorMessage="Temporary network timeout while syncing your latest property counts. Your last confirmed portfolio remains visible."
        />
      ) : null}

      {view === "properties" ? (
        <OwnerPropertiesWorkspace
          initialData={{
            items: SYNTHETIC_PROPERTIES,
            totalCount: SYNTHETIC_PROPERTIES.length,
            page: 1,
            pageSize: 12,
            totalPages: 1,
            statusCounts: {
              ACTIVE: 1,
              PENDING_MODERATION: 1,
              CHANGES_REQUESTED: 1,
            },
          }}
          isVerificationPending={false}
        />
      ) : null}

      {view === "enquiries" || view === "visits" ? (
        <OwnerEnquiriesConsole
          initialData={{
            items: SYNTHETIC_WORKSPACE_ENQUIRIES,
            totalCount: SYNTHETIC_WORKSPACE_ENQUIRIES.length,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          }}
          properties={SYNTHETIC_PROPERTIES.map((p) => ({
            id: p.id,
            title: p.title,
            referenceCode: p.referenceCode,
            slug: p.slug,
            status: p.status,
            purposeCode: p.purposeCode,
            city: p.city,
            locality: p.locality,
            price: p.price,
            priceFrequency: p.priceFrequency,
            coverImageUrl: p.coverImageUrl,
            enquiryCount: p.enquiryCount,
          }))}
          enquiryFeatureNotice={DEFAULT_OWNER_DASHBOARD_CMS_CONFIG.enquiryFeatureNotice}
          cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          allowOwnerFollowUps={true}
          initialTab={view === "visits" ? "visits" : "inbox"}
          summaryCounts={{
            total: 1,
            newCount: 0,
            contactedCount: 0,
            visitScheduledCount: 1,
          }}
        />
      ) : null}

      {view === "analytics" ? (
        <OwnerPerformanceWorkspace
          initialOverview={SYNTHETIC_ANALYTICS_OVERVIEW}
          properties={SYNTHETIC_PROPERTIES}
          initialPropertyId="ALL"
        />
      ) : null}

      {view === "payments" ? (
        <ListingPaymentHistory
          workspace="owner"
          initial={SYNTHETIC_PAYMENT_HISTORY}
          expiringProperties={[
            {
              id: "prop-owner-1",
              title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
              locality: "Indiranagar",
              city: "Bengaluru",
              status: "ACTIVE",
              expiresAt: "2026-12-28T09:00:00Z",
            },
          ]}
        />
      ) : null}

      {view === "tools" ? (
        <OwnerToolsHub properties={SYNTHETIC_PROPERTIES} />
      ) : null}

      {view === "profile" ? (
        <OwnerProfileEditor
          initialProfile={{
            id: "owner-1",
            fullName: "Aarav Mehta",
            email: "aarav.mehta@example.com",
            emailVerifiedAt: "2026-11-01T00:00:00Z",
            phone: "+919845012345",
            phoneVerifiedAt: "2026-11-02T00:00:00Z",
            preferredCity: "Bengaluru",
            ownershipType: "Individual Owner",
            displayName: "Aarav Mehta",
            bio: "Self-owner of residential properties in Indiranagar and Koramangala. Prefer scheduled weekend visits.",
            publicIdentifier: "aarav-mehta-blr",
            publicContactPreference: "ENQUIRY_AND_PHONE",
            showPublicProfile: true,
            verification: null,
          }}
        />
      ) : null}

      {view === "settings" ? (
        <OwnerSettingsConsole
          initialTab={
            (sp.get("tab") as
              | "notifications"
              | "privacy"
              | "verification"
              | "security"
              | null) ?? "notifications"
          }
          initialSettings={{
            emailEnquiries: true,
            emailSavedSearches: true,
            productUpdates: false,
            securityAlerts: true,
            publicContactPreference: "ENQUIRY_AND_PHONE",
            showPublicProfile: true,
          }}
          accountContext={{
            fullName: "Aarav Mehta",
            email: "aarav.mehta@example.com",
            emailVerifiedAt: "2026-11-01T00:00:00Z",
            phone: "+919845012345",
            phoneVerifiedAt: "2026-11-02T00:00:00Z",
            status: "ACTIVE",
            publicIdentifier: "aarav-mehta-blr",
            verification: null,
          }}
        />
      ) : null}

      {view === "notifications" ? (
        <OwnerNotificationsConsole
          initialData={{
            items: SYNTHETIC_NOTIFICATIONS,
            totalCount: SYNTHETIC_NOTIFICATIONS.length,
            unreadCount: 2,
            page: 1,
            pageSize: 25,
            totalPages: 1,
          }}
        />
      ) : null}

      {view === "loading" ? (
        <OwnerRouteSkeleton
          variant="notifications"
          label="Loading owner notifications..."
        />
      ) : null}
    </OwnerDashboardShell>
  );
}
