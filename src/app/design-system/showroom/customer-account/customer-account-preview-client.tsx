"use client";

import * as React from "react";
import {
  BuyerEnquiriesView,
  type BuyerEnquiryItem,
} from "@/components/buyer/buyer-enquiries-view";
import type { CustomerAccountSectionKey } from "@/components/customer-account/customer-account-layout";
import { CustomerAccountOverview } from "@/components/customer-account/customer-account-overview";
import { DashboardFrame } from "@/components/dashboard/dashboard-frame";
import { SavedPropertiesView } from "@/components/dashboard/saved-properties-view";
import type { SavedSearchCardItem } from "@/components/dashboard/saved-searches-manager";
import { NotificationCenterWorkspace } from "@/components/notifications/notification-center-workspace";
import { saveRecentSearch } from "@/lib/search/recent-searches";
import type { NotificationItemDto } from "@/modules/notifications/service";
import type { PropertySummary } from "@/types";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";
import { DEFAULT_NOTIFICATIONS_CMS_CONFIG } from "@/validations/notifications";

const SAMPLE_SAVED_PROPERTIES: PropertySummary[] = [
  {
    id: "preview-prop-1",
    slug: "aravalli-crest-3bhk-golf-course-road",
    referenceCode: "P25-GGN-108",
    title: "3 BHK Corner Sky Apartment with Aravalli View",
    transactionType: "BUY",
    listingPurposeCode: "BUY",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    price: 24500000,
    isPriceNegotiable: true,
    carpetAreaSqft: 1850,
    builtUpAreaSqft: 2150,
    bedrooms: 3,
    bathrooms: 3,
    furnishingStatus: "SEMI_FURNISHED",
    possessionStatus: "READY_TO_MOVE",
    status: "ACTIVE",
    isFeatured: true,
    isVerified: true,
    isExclusive: false,
    listerName: "Raghav Malhotra",
    listerType: "OWNER",
    location: {
      id: "loc-ggn-1",
      slug: "golf-course-road-gurugram",
      city: "Gurugram",
      state: "Haryana",
      locality: "Golf Course Road",
    },
    media: [
      {
        id: "m-p1",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "3 BHK Corner Sky Apartment living area",
        isPrimary: true,
      },
    ],
  },
  {
    id: "preview-prop-2",
    slug: "whitefield-garden-villa-bengaluru",
    referenceCode: "P25-BLR-214",
    title: "4 BHK Courtyard Villa near Whitefield Metro",
    transactionType: "BUY",
    listingPurposeCode: "BUY",
    category: "RESIDENTIAL",
    propertyType: "VILLA",
    price: 31500000,
    isPriceNegotiable: false,
    carpetAreaSqft: 2560,
    builtUpAreaSqft: 2980,
    bedrooms: 4,
    bathrooms: 4,
    furnishingStatus: "UNFURNISHED",
    possessionStatus: "READY_TO_MOVE",
    status: "ACTIVE",
    isFeatured: false,
    isVerified: true,
    isExclusive: false,
    listerName: "Deccan Realty Desk",
    listerType: "BROKER",
    location: {
      id: "loc-blr-1",
      slug: "whitefield-bengaluru",
      city: "Bengaluru",
      state: "Karnataka",
      locality: "Whitefield",
    },
    media: [
      {
        id: "m-p2",
        url: "/images/categories/independent-villas.jpg",
        altText: "4 BHK Courtyard Villa exterior",
        isPrimary: true,
      },
    ],
  },
  {
    id: "preview-prop-3",
    slug: "cyber-park-fitted-office-suite",
    referenceCode: "P25-BLR-319",
    title: "Grade-A Fitted Commercial Office Suite",
    transactionType: "RENT",
    listingPurposeCode: "RENT",
    category: "COMMERCIAL",
    propertyType: "COMMERCIAL_OFFICE",
    price: 145000,
    isPriceNegotiable: true,
    carpetAreaSqft: 2400,
    bedrooms: null,
    bathrooms: 2,
    furnishingStatus: "FULLY_FURNISHED",
    possessionStatus: "READY_TO_MOVE",
    status: "ACTIVE",
    isFeatured: false,
    isVerified: true,
    isExclusive: false,
    listerName: "PrimeSpace Advisors",
    listerType: "BROKER",
    location: {
      id: "loc-blr-2",
      slug: "outer-ring-road-bengaluru",
      city: "Bengaluru",
      state: "Karnataka",
      locality: "Outer Ring Road",
    },
    media: [
      {
        id: "m-p3",
        url: "/images/categories/commercial-offices.jpg",
        altText: "Commercial office interior",
        isPrimary: true,
      },
    ],
  },
];

const SAMPLE_SAVED_SEARCHES: SavedSearchCardItem[] = [
  {
    id: "preview-search-1",
    name: "3 BHK Apartments in Whitefield",
    purposeCode: "BUY",
    serializedQuery:
      "/properties?purpose=buy&city=bengaluru&locality=whitefield&bhk=3&minPrice=12000000&maxPrice=25000000",
    alertFrequency: "DAILY",
  },
  {
    id: "preview-search-2",
    name: "Fitted Offices on Outer Ring Road",
    purposeCode: "RENT",
    serializedQuery:
      "/properties?purpose=rent&city=bengaluru&category=commercial&furnishing=furnished&maxPrice=200000",
    alertFrequency: "WEEKLY",
  },
];

const SAMPLE_ENQUIRIES: BuyerEnquiryItem[] = [
  {
    id: "preview-enq-1",
    intent: "SITE_VISIT_REQUEST",
    message:
      "Interested in visiting this Saturday between 10:30 AM and 12:00 PM. Please confirm parking availability and RERA certificate details.",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Morning (10:00 AM – 12:30 PM)",
    buyerStatusLabel: "Site Visit Coordinated",
    buyerStatusTone: "success",
    createdAt: "2026-12-14T08:15:00.000Z",
    respondedAt: "2026-12-14T10:20:00.000Z",
    property: {
      id: "preview-prop-1",
      slug: "aravalli-crest-3bhk-golf-course-road",
      referenceCode: "P25-GGN-108",
      title: "3 BHK Corner Sky Apartment with Aravalli View",
      isLive: true,
      price: 24500000,
      priceFrequency: "TOTAL",
      city: "Gurugram",
      locality: "Golf Course Road",
      advertiserDisplayName: "Raghav Malhotra (Owner)",
      coverImageUrl: "/images/hero/luxury-living-interior.jpg",
      transactionType: "BUY",
      listingPurposeCode: "BUY",
    },
    siteVisits: [
      {
        id: "preview-visit-1",
        scheduledAt: "2026-12-19T05:30:00.000Z",
        requestedWindow: "Morning (10:30 AM – 12:00 PM IST)",
        timezone: "Asia/Kolkata",
        status: "CONFIRMED",
        canCancel: true,
        cancellationReason: null,
        respondedAt: "2026-12-14T10:20:00.000Z",
      },
    ],
  },
  {
    id: "preview-enq-2",
    intent: "CALLBACK_REQUEST",
    message:
      "Looking for a 3-year commercial lease starting February 2027. Kindly share maintenance charges and CAM breakdown.",
    preferredContactMethod: "EMAIL",
    preferredCallbackTime: "Afternoon",
    buyerStatusLabel: "Submitted",
    buyerStatusTone: "accent",
    createdAt: "2026-12-15T06:45:00.000Z",
    respondedAt: null,
    property: {
      id: "preview-prop-3",
      slug: "cyber-park-fitted-office-suite",
      referenceCode: "P25-BLR-319",
      title: "Grade-A Fitted Commercial Office Suite",
      isLive: true,
      price: 145000,
      priceFrequency: "MONTHLY",
      city: "Bengaluru",
      locality: "Outer Ring Road",
      advertiserDisplayName: "PrimeSpace Advisors",
      coverImageUrl: "/images/categories/commercial-offices.jpg",
      transactionType: "RENT",
      listingPurposeCode: "RENT",
    },
    siteVisits: [],
  },
];

const SAMPLE_NOTIFICATIONS: NotificationItemDto[] = [
  {
    id: "preview-notif-1",
    type: "SITE_VISIT_UPDATE",
    eventKey: "SITE_VISIT_CONFIRMED",
    category: "SITE_VISITS",
    priority: "HIGH",
    title: "Site Visit Confirmed: 3 BHK Corner Sky Apartment",
    body: "Raghav Malhotra confirmed your site visit slot for Saturday, 19 Dec 2026 (10:30 AM – 12:00 PM IST).",
    actionUrl: "/dashboard/buyer/enquiries",
    relatedEntityType: "SiteVisit",
    relatedEntityId: "preview-visit-1",
    isDemo: false,
    metadata: null,
    readAt: null,
    archivedAt: null,
    createdAt: "2026-12-15T14:50:00.000Z",
  },
  {
    id: "preview-notif-2",
    type: "SAVED_SEARCH_ALERT",
    eventKey: "SAVED_SEARCH_MATCH",
    category: "SAVED_SEARCHES",
    priority: "NORMAL",
    title: "New matching properties for 3 BHK Apartments in Whitefield",
    body: "Active residential listings matching your Bengaluru Whitefield budget filter are ready to review.",
    actionUrl: "/properties?purpose=buy&city=bengaluru&locality=whitefield",
    relatedEntityType: "SavedSearch",
    relatedEntityId: "preview-search-1",
    isDemo: false,
    metadata: null,
    readAt: null,
    archivedAt: null,
    createdAt: "2026-12-14T14:06:00.000Z",
  },
  {
    id: "preview-notif-3",
    type: "SECURITY_ALERT",
    eventKey: "PASSWORD_UPDATED",
    category: "ACCOUNT",
    priority: "NORMAL",
    title: "Account email verified on Property25",
    body: "Your primary email address meera.s@property25.demo is confirmed for account recovery and property alerts.",
    actionUrl: "/dashboard/profile",
    relatedEntityType: "User",
    relatedEntityId: "preview-user-1",
    isDemo: false,
    metadata: null,
    readAt: "2026-12-12T10:00:00.000Z",
    archivedAt: null,
    createdAt: "2026-12-11T16:06:00.000Z",
  },
];

export function CustomerAccountPreviewClient({
  initialTab,
  emptyMode,
}: {
  initialTab: CustomerAccountSectionKey;
  emptyMode: boolean;
}) {
  const [tab, setTab] = React.useState<CustomerAccountSectionKey>(initialTab);

  React.useEffect(() => {
    if (!emptyMode) {
      saveRecentSearch(
        "/properties?purpose=buy&city=bengaluru&locality=whitefield&bhk=3",
        "3 BHK Buy in Whitefield, Bengaluru"
      );
      saveRecentSearch(
        "/properties?purpose=rent&city=gurugram&category=commercial",
        "Commercial Rent in Gurugram"
      );
    }
  }, [emptyMode]);

  const savedProps = emptyMode ? [] : SAMPLE_SAVED_PROPERTIES;
  const savedSearches = emptyMode ? [] : SAMPLE_SAVED_SEARCHES;
  const enquiries = emptyMode ? [] : SAMPLE_ENQUIRIES;
  const notifications = emptyMode ? [] : SAMPLE_NOTIFICATIONS;
  const unreadCount = emptyMode ? 0 : 2;

  return (
    <DashboardFrame
      fullName="Meera Subramanian"
      email="meera.s@property25.demo"
      emailVerified={true}
      roles={["BUYER"]}
      activeRole="BUYER"
      canPost={false}
      isOwnerEligible={false}
      isBrokerEligible={false}
      isBuilderEligible={false}
      isAdmin={false}
      unreadNotifications={unreadCount}
      propertiesHref="/dashboard/buyer/saved-properties"
    >
      {tab === "overview" ? (
        <CustomerAccountOverview
          role="BUYER"
          account={{
            fullName: "Meera Subramanian",
            email: "meera.s@property25.demo",
            phone: "+919876543210",
            status: "ACTIVE",
            emailVerified: true,
            phoneVerified: true,
            preferredCity: "Bengaluru",
            createdAt: "2026-09-18T09:45:00.000Z",
            lastLoginAt: "2026-12-15T14:35:00.000Z",
          }}
          counts={{
            savedProperties: savedProps.length,
            savedSearches: savedSearches.length,
            sentEnquiries: enquiries.length,
            unreadNotifications: unreadCount,
          }}
          savedPropertiesPreview={savedProps}
          savedSearches={savedSearches}
          recentEnquiries={enquiries.map((e) => ({
            id: e.id,
            propertyTitle: e.property?.title ?? "Property Enquiry",
            propertySlug: e.property?.slug ?? null,
            isLive: Boolean(e.property?.isLive),
            locality: e.property?.locality ?? null,
            city: e.property?.city ?? null,
            price: e.property?.price ?? null,
            buyerStatusLabel: e.buyerStatusLabel,
            buyerStatusTone: e.buyerStatusTone,
            createdAt: e.createdAt,
            siteVisitCount: e.siteVisits.length,
          }))}
          onSelectSection={setTab}
        />
      ) : tab === "saved" ? (
        <SavedPropertiesView
          initialItems={savedProps}
          initialUnavailableItems={
            emptyMode
              ? []
              : [
                  {
                    propertyId: "preview-unavailable-1",
                    statusLabel: "Property marked sold / no longer active",
                    savedAt: "2026-11-18T11:00:00.000Z",
                    notes: null,
                  },
                ]
          }
          initialSavedSearches={savedSearches}
          unreadNotifications={unreadCount}
          dbStatus="connected"
          onSelectSection={setTab}
        />
      ) : tab === "enquiries" ? (
        <BuyerEnquiriesView
          initialItems={enquiries}
          cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          unreadNotifications={unreadCount}
          onSelectSection={setTab}
        />
      ) : (
        <NotificationCenterWorkspace
          initialData={{
            items: notifications,
            totalCount: notifications.length,
            unreadCount,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          }}
          cmsConfig={DEFAULT_NOTIFICATIONS_CMS_CONFIG}
          onSelectSection={setTab}
        />
      )}
    </DashboardFrame>
  );
}
