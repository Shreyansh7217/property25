"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  OwnerEnquiriesConsole,
  type OwnerEnquiryWorkspaceItem,
} from "@/components/owner/owner-enquiries-console";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

const SYNTHETIC_PROPERTIES = [
  {
    id: "prop-syn-1",
    title: "Sunlit 3 BHK Corner Residence with Park View",
    referenceCode: "P25-BLR-401",
    slug: "sunlit-3bhk-indiranagar",
    status: "ACTIVE",
    purposeCode: "BUY",
    city: "Bengaluru",
    locality: "Indiranagar",
    price: 24500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    enquiryCount: 3,
  },
  {
    id: "prop-syn-2",
    title: "4 BHK Courtyard Villa in Whitefield Gated Enclave",
    referenceCode: "P25-BLR-409",
    slug: "courtyard-villa-whitefield",
    status: "ACTIVE",
    purposeCode: "BUY",
    city: "Bengaluru",
    locality: "Whitefield",
    price: 42000000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/independent-villas.jpg",
    enquiryCount: 2,
  },
  {
    id: "prop-syn-3",
    title: "East-Facing Residential Plot Near Sarjapur Road",
    referenceCode: "P25-BLR-415",
    slug: "east-facing-plot-sarjapur",
    status: "PAUSED",
    purposeCode: "BUY",
    city: "Bengaluru",
    locality: "Sarjapur Road",
    price: 13800000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/land-plots.jpg",
    enquiryCount: 1,
  },
];

const SYNTHETIC_ENQUIRIES: OwnerEnquiryWorkspaceItem[] = [
  {
    id: "enq-syn-1",
    leadId: "lead-syn-1",
    propertyId: "prop-syn-1",
    propertyTitle: "Sunlit 3 BHK Corner Residence with Park View",
    propertySlug: "sunlit-3bhk-indiranagar",
    propertyReferenceCode: "P25-BLR-401",
    senderDisplayName: "Priya Deshmukh",
    senderPhone: "+919800000101",
    senderEmail: "priya.deshmukh@property25.test",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Weekday evenings (5 PM – 7 PM IST)",
    message:
      "Hello, our family is looking to move into Indiranagar within 60 days. Could we inspect the 3 BHK corner flat this weekend and review the society maintenance and parking allocation details?",
    intent: "SITE_VISIT_REQUEST",
    status: "NEW",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: "2026-12-18T11:30:00.000Z",
    respondedAt: null,
    createdAt: "2026-12-16T05:45:00.000Z",
    siteVisits: [
      {
        id: "visit-syn-1",
        scheduledAt: "2026-12-17T05:30:00.000Z",
        requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
        timezone: "Asia/Kolkata",
        status: "REQUESTED",
        agentNotes: null,
      },
    ],
  },
  {
    id: "enq-syn-2",
    leadId: "lead-syn-2",
    propertyId: "prop-syn-2",
    propertyTitle: "4 BHK Courtyard Villa in Whitefield Gated Enclave",
    propertySlug: "courtyard-villa-whitefield",
    propertyReferenceCode: "P25-BLR-409",
    senderDisplayName: "Siddharth Nair",
    senderPhone: "+919800000202",
    senderEmail: "siddharth.nair@property25.test",
    preferredContactMethod: "WHATSAPP",
    preferredCallbackTime: "Morning (10 AM – 1 PM IST)",
    message:
      "Interested in the Whitefield courtyard villa. We have pre-approved home loan eligibility and would like to confirm the scheduled Saturday walkthrough.",
    intent: "SITE_VISIT_REQUEST",
    status: "SITE_VISIT_SCHEDULED",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: "2026-12-19T06:00:00.000Z",
    respondedAt: "2026-12-15T10:15:00.000Z",
    createdAt: "2026-12-15T07:20:00.000Z",
    siteVisits: [
      {
        id: "visit-syn-2",
        scheduledAt: "2026-12-18T10:30:00.000Z",
        requestedWindow: "Afternoon (12:30 PM – 4:00 PM IST)",
        timezone: "Asia/Kolkata",
        status: "CONFIRMED",
        agentNotes: "Gate pass registered at Main Club Entrance.",
      },
    ],
  },
  {
    id: "enq-syn-3",
    leadId: "lead-syn-3",
    propertyId: "prop-syn-1",
    propertyTitle: "Sunlit 3 BHK Corner Residence with Park View",
    propertySlug: "sunlit-3bhk-indiranagar",
    propertyReferenceCode: "P25-BLR-401",
    senderDisplayName: "Meera Kulkarni",
    senderPhone: null,
    senderEmail: null,
    senderContactSummary:
      "Masked per buyer preference · Contact restricted to verified Property25 status updates.",
    preferredContactMethod: "EMAIL",
    preferredCallbackTime: "Afternoons",
    message:
      "Could you please share whether the carpet area includes the utility balcony and confirm the building completion year?",
    intent: "BUY_ENQUIRY",
    status: "CONTACTED",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: null,
    respondedAt: "2026-12-14T12:10:00.000Z",
    createdAt: "2026-12-14T09:05:00.000Z",
    siteVisits: [],
  },
  {
    id: "enq-syn-4",
    leadId: "lead-syn-4",
    propertyId: "prop-syn-2",
    propertyTitle: "4 BHK Courtyard Villa in Whitefield Gated Enclave",
    propertySlug: "courtyard-villa-whitefield",
    propertyReferenceCode: "P25-BLR-409",
    senderDisplayName: "Rohan Verma",
    senderPhone: "+919800000404",
    senderEmail: "rohan.verma@property25.test",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Anytime before 6 PM IST",
    message:
      "Thank you for hosting us yesterday. Sharing our revised offer discussion notes soon.",
    intent: "BUY_ENQUIRY",
    status: "NEGOTIATION",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: null,
    respondedAt: "2026-12-12T08:00:00.000Z",
    createdAt: "2026-12-11T06:15:00.000Z",
    siteVisits: [
      {
        id: "visit-syn-3",
        scheduledAt: "2026-12-14T06:00:00.000Z",
        requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
        timezone: "Asia/Kolkata",
        status: "COMPLETED",
        agentNotes: "Visited with family; reviewed Khata & floor plans.",
      },
    ],
  },
];

export function OwnerEnquiryPreviewClient() {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "inbox";

  const isEmpty = mode === "empty";
  const isEmptyVisits = mode === "empty-visits";
  const isSkeleton = mode === "skeleton";
  const isError = mode === "error";
  const isFilteredProp = mode === "filtered-property";

  const items = isEmpty || isSkeleton
    ? []
    : isEmptyVisits
      ? SYNTHETIC_ENQUIRIES.map((e) => ({ ...e, siteVisits: [] }))
      : isFilteredProp
        ? SYNTHETIC_ENQUIRIES.filter((e) => e.propertyId === "prop-syn-1")
        : SYNTHETIC_ENQUIRIES;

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
    >
      <OwnerEnquiriesConsole
        initialData={{
          items,
          totalCount: items.length,
          page: 1,
          pageSize: 20,
          totalPages: items.length > 0 ? 1 : 0,
        }}
        properties={SYNTHETIC_PROPERTIES}
        enquiryFeatureNotice="Respond directly to verified buyer enquiries submitted through Property25."
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        allowOwnerFollowUps
        initialPropertyId={isFilteredProp ? "prop-syn-1" : "ALL"}
        initialTab={
          mode === "visits" || mode === "calendar" || isEmptyVisits ? "visits" : "inbox"
        }
        initialVisitsView={mode === "calendar" ? "calendar" : "agenda"}
        initialEnquiryId={mode === "restricted" ? "enq-syn-3" : null}
        initialNoSelection={mode === "unselected"}
        initialError={
          isError
            ? "Could not reach the Property25 enquiry service. Your last confirmed enquiries remain visible below."
            : null
        }
        initialLoading={isSkeleton}
        summaryCounts={
          isEmpty || isSkeleton
            ? { total: 0, newCount: 0, contactedCount: 0, visitScheduledCount: 0 }
            : { total: 4, newCount: 1, contactedCount: 1, visitScheduledCount: 1 }
        }
      />
    </OwnerDashboardShell>
  );
}
