"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { OwnerListingPlanBanner } from "@/components/owner/owner-listing-plan-banner";
import { OwnerOverviewView } from "@/components/owner/owner-overview-view";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import { DEFAULT_OWNER_DASHBOARD_CMS_CONFIG } from "@/validations/owner-dashboard";
import type { OwnerDashboardOverviewDto } from "@/modules/owner/service";

const SYNTHETIC_PROPERTIES = [
  {
    id: "prop-owner-1",
    slug: "sunlit-3bhk-indiranagar",
    referenceCode: "P25-OWN-101",
    title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
    status: "ACTIVE" as const,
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
    status: "PENDING_MODERATION" as const,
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
  },
  {
    id: "prop-owner-3",
    slug: "corner-plot-sarjapur",
    referenceCode: "P25-OWN-103",
    title: "East-Facing Residential Plot off Sarjapur Road",
    status: "CHANGES_REQUESTED" as const,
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
  },
];

const BASE_ACCOUNT = {
  fullName: "Aarav Mehta",
  displayName: "Aarav Mehta",
  email: "aarav.mehta@example.com",
  phone: null,
  preferredCity: "Bengaluru",
  ownershipType: "Individual Owner",
  publicIdentifier: "aarav-mehta-blr",
  showPublicProfile: true,
  publicContactPreference: "ENQUIRY_AND_PHONE" as const,
};

const MULTI_OVERVIEW: OwnerDashboardOverviewDto = {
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
    unreadNotifications: 3,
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
    {
      id: "prop-owner-2",
      slug: "2bhk-koramangala-rent",
      referenceCode: "P25-OWN-102",
      title: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
      status: "PENDING_MODERATION",
      moderationReason: null,
      hasPendingRevision: true,
      mediaCount: 5,
      updatedAt: "2026-12-16T08:15:00Z",
    },
  ],
  recentEnquiries: [
    {
      id: "enq-1",
      propertyId: "prop-owner-1",
      propertyTitle: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
      propertySlug: "sunlit-3bhk-indiranagar",
      propertyReferenceCode: "P25-OWN-101",
      senderDisplayName: "Meera Nair",
      senderContactSummary: null,
      message:
        "Looking to schedule a family visit this Saturday morning. Is covered parking included?",
      intent: "SITE_VISIT",
      status: "NEW",
      source: "PROPERTY_DETAIL",
      respondedAt: null,
      createdAt: "2026-12-16T07:10:00Z",
    },
    {
      id: "enq-2",
      propertyId: "prop-owner-1",
      propertyTitle: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
      propertySlug: "sunlit-3bhk-indiranagar",
      propertyReferenceCode: "P25-OWN-101",
      senderDisplayName: "Rohan Deshmukh",
      senderContactSummary: null,
      message:
        "Interested in direct purchase. Could you confirm Khata status and possession readiness?",
      intent: "BUY_INQUIRY",
      status: "CONTACTED",
      source: "PROPERTY_DETAIL",
      respondedAt: "2026-12-15T14:20:00Z",
      createdAt: "2026-12-15T11:05:00Z",
    },
    {
      id: "enq-3",
      propertyId: "prop-owner-2",
      propertyTitle: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
      propertySlug: "2bhk-koramangala-rent",
      propertyReferenceCode: "P25-OWN-102",
      senderDisplayName: "Ananya Krishnan",
      senderContactSummary: null,
      message:
        "Moving to Bengaluru next month. Is the apartment pet-friendly and available from Jan 1?",
      intent: "RENT_INQUIRY",
      status: "NEW",
      source: "PROPERTY_DETAIL",
      respondedAt: null,
      createdAt: "2026-12-14T18:45:00Z",
    },
  ],
  analyticsOverview: {
    rangeDays: 30,
    totals: {
      viewsTotal: 284,
      uniqueViewsTotal: 196,
      periodViews: 148,
      periodUniqueViews: 102,
      enquiryCount: 7,
      favoriteCount: 18,
    },
    series: [
      { date: "2026-11-24", viewsCount: 14, uniqueViewsCount: 10 },
      { date: "2026-11-28", viewsCount: 22, uniqueViewsCount: 15 },
      { date: "2026-12-02", viewsCount: 19, uniqueViewsCount: 13 },
      { date: "2026-12-06", viewsCount: 28, uniqueViewsCount: 19 },
      { date: "2026-12-10", viewsCount: 31, uniqueViewsCount: 22 },
      { date: "2026-12-14", viewsCount: 34, uniqueViewsCount: 23 },
    ],
    topProperties: [
      {
        id: "prop-owner-1",
        slug: "sunlit-3bhk-indiranagar",
        referenceCode: "P25-OWN-101",
        title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
        status: "ACTIVE",
        viewsTotal: 192,
        uniqueViewsTotal: 138,
        enquiryCount: 5,
        favoriteCount: 14,
      },
      {
        id: "prop-owner-2",
        slug: "2bhk-koramangala-rent",
        referenceCode: "P25-OWN-102",
        title: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
        status: "PENDING_MODERATION",
        viewsTotal: 64,
        uniqueViewsTotal: 42,
        enquiryCount: 2,
        favoriteCount: 4,
      },
    ],
  },
  recentNotifications: [
    {
      id: "notif-1",
      type: "ENQUIRY_RECEIVED",
      title: "New buyer enquiry received",
      body: "Meera Nair requested a Saturday visit for Sunlit 3 BHK Apartment.",
      actionUrl: "/dashboard/owner/enquiries",
      metadata: null,
      readAt: null,
      createdAt: "2026-12-16T07:10:00Z",
    },
    {
      id: "notif-2",
      type: "LISTING_MODERATION",
      title: "Changes requested on Sarjapur Plot",
      body: "Add clear boundary photos to complete verification review.",
      actionUrl: "/dashboard/owner/properties/prop-owner-3",
      metadata: null,
      readAt: null,
      createdAt: "2026-12-14T16:45:00Z",
    },
  ],
  isVerificationPending: false,
  showOwnerAnalytics: true,
  cmsConfig: {
    ...DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
    welcomeHeading: "My property dashboard",
    onboardingTitle: "List Your First Property on Property25",
  },
  cmsFaqs: [
    {
      question: "How long does property moderation take?",
      answer:
        "Listings are reviewed in queue order once required details and clear photos are submitted.",
    },
  ],
  accountSummary: BASE_ACCOUNT,
};

const SINGLE_OVERVIEW: OwnerDashboardOverviewDto = {
  ...MULTI_OVERVIEW,
  summary: {
    ...MULTI_OVERVIEW.summary,
    totalListings: 1,
    activeListings: 1,
    pendingModerationListings: 0,
    changesRequestedListings: 0,
    pendingRevisionListings: 0,
    totalViews: 192,
    totalUniqueViews: 138,
    totalEnquiries: 5,
    totalFavorites: 14,
    unreadNotifications: 1,
  },
  recentProperties: [SYNTHETIC_PROPERTIES[0]!],
  pendingActionProperties: [],
  recentEnquiries: MULTI_OVERVIEW.recentEnquiries.slice(0, 2),
  analyticsOverview: {
    ...MULTI_OVERVIEW.analyticsOverview,
    totals: {
      viewsTotal: 192,
      uniqueViewsTotal: 138,
      periodViews: 112,
      periodUniqueViews: 78,
      enquiryCount: 5,
      favoriteCount: 14,
    },
    topProperties: MULTI_OVERVIEW.analyticsOverview.topProperties.slice(0, 1),
  },
};

const EMPTY_OVERVIEW: OwnerDashboardOverviewDto = {
  ...MULTI_OVERVIEW,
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
  recentNotifications: [],
};

export function OwnerDashboardPreviewClient() {
  const searchParams = useSearchParams();
  const scenario = searchParams.get("scenario") ?? "multi";
  const initialCollapsed = searchParams.get("collapsed") === "1";

  const activeOverview =
    scenario === "empty"
      ? EMPTY_OVERVIEW
      : scenario === "single"
        ? SINGLE_OVERVIEW
        : MULTI_OVERVIEW;

  const planBanner =
    scenario === "empty" ? (
      <OwnerListingPlanBanner status="UNPAID" />
    ) : (
      <OwnerListingPlanBanner
        status="ALLOCATED"
        currentProperty={{
          id: "prop-owner-1",
          title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
          status: "ACTIVE",
          expiresAt: "2026-12-28T09:00:00Z",
        }}
      />
    );

  return (
    <OwnerDashboardShell
      fullName="Aarav Mehta"
      email="aarav.mehta@example.com"
      emailVerified={true}
      roles={["OWNER"]}
      activeRole="OWNER"
      canPost={true}
      isAdmin={false}
      unreadNotifications={activeOverview.summary.unreadNotifications}
      initialPathname="/dashboard/owner"
      initialCollapsed={initialCollapsed}
    >
      {scenario === "skeleton" ? (
        <OwnerRouteSkeleton variant="overview" />
      ) : (
        <OwnerOverviewView
          initialOverview={activeOverview}
          planBanner={planBanner}
          errorMessage={
            scenario === "error"
              ? "We could not sync the latest enquiry count right now. Your saved portfolio remains visible."
              : null
          }
          onRetry={async () => {
            await new Promise((r) => setTimeout(r, 150));
          }}
        />
      )}
    </OwnerDashboardShell>
  );
}
