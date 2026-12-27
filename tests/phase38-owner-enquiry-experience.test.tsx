import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  OwnerEnquiriesConsole,
  type OwnerEnquiryWorkspaceItem,
} from "@/components/owner/owner-enquiries-console";
import {
  buildMailtoHref,
  buildOwnerEnquiryTimeline,
  buildTelHref,
  buildWhatsAppHref,
  flattenOwnerSiteVisits,
  getOwnerEnquiryIntentLabel,
  getOwnerEnquiryStatusMeta,
  getSiteVisitStatusMeta,
  groupVisitsChronologically,
} from "@/components/owner/owner-enquiry-helpers";
import { OwnerRecentEnquiriesCard } from "@/components/owner/owner-enquiry-preview";
import { OwnerPropertyCard } from "@/components/owner/owner-property-card";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/owner/enquiries",
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_PROPERTIES = [
  {
    id: "prop-1",
    title: "Sunlit 3 BHK Corner Residence",
    referenceCode: "P25-101",
    slug: "sunlit-3bhk-residence",
    status: "ACTIVE",
    purposeCode: "BUY",
    city: "Bengaluru",
    locality: "Indiranagar",
    price: 24500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/residential-apartment.jpg",
    enquiryCount: 2,
  },
  {
    id: "prop-2",
    title: "4 BHK Courtyard Villa",
    referenceCode: "P25-202",
    slug: "courtyard-villa",
    status: "ACTIVE",
    purposeCode: "BUY",
    city: "Bengaluru",
    locality: "Whitefield",
    price: 42000000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/luxury-villa.jpg",
    enquiryCount: 1,
  },
];

const SAMPLE_ENQUIRIES: OwnerEnquiryWorkspaceItem[] = [
  {
    id: "enq-1",
    leadId: "lead-1",
    propertyId: "prop-1",
    propertyTitle: "Sunlit 3 BHK Corner Residence",
    propertySlug: "sunlit-3bhk-residence",
    propertyReferenceCode: "P25-101",
    senderDisplayName: "Priya Deshmukh",
    senderPhone: "+919800000101",
    senderEmail: "priya@property25.test",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Evening IST",
    message: "Would like to schedule a walkthrough this weekend.",
    intent: "SITE_VISIT_REQUEST",
    status: "NEW",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: null,
    respondedAt: null,
    createdAt: "2026-12-16T06:00:00.000Z",
    siteVisits: [
      {
        id: "visit-1",
        scheduledAt: "2026-12-18T05:30:00.000Z",
        requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
        timezone: "Asia/Kolkata",
        status: "REQUESTED",
        agentNotes: null,
      },
    ],
  },
  {
    id: "enq-2",
    leadId: "lead-2",
    propertyId: "prop-2",
    propertyTitle: "4 BHK Courtyard Villa",
    propertySlug: "courtyard-villa",
    propertyReferenceCode: "P25-202",
    senderDisplayName: "Meera Kulkarni",
    senderPhone: null,
    senderEmail: null,
    senderContactSummary: "Masked per buyer preference",
    preferredContactMethod: "EMAIL",
    preferredCallbackTime: null,
    message: "Please confirm carpet area details.",
    intent: "BUY_ENQUIRY",
    status: "CONTACTED",
    source: "PROPERTY_DETAIL",
    nextFollowUpAt: "2026-12-19T06:30:00.000Z",
    respondedAt: "2026-12-15T09:00:00.000Z",
    createdAt: "2026-12-15T06:00:00.000Z",
    siteVisits: [
      {
        id: "visit-2",
        scheduledAt: "2026-12-20T10:30:00.000Z",
        requestedWindow: "Afternoon (12:30 PM – 4:00 PM IST)",
        timezone: "Asia/Kolkata",
        status: "CONFIRMED",
        agentNotes: "Gate pass confirmed",
      },
    ],
  },
];

beforeEach(() => {
  vi.restoreAllMocks();
});

/** The same enquiries with their visits still ahead: only those can be confirmed or moved. */
const UPCOMING_ENQUIRIES = SAMPLE_ENQUIRIES.map((item) => ({
  ...item,
  siteVisits: item.siteVisits?.map((visit) => ({
    ...visit,
    scheduledAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  })),
}));

describe("Phase 38 — Owner Buyer Enquiry & Site Visit Experience", () => {
  it("maps plain-language statuses, contact links, timelines, and IST agenda groups accurately", () => {
    expect(getOwnerEnquiryStatusMeta("NEW").label).toBe("New");
    expect(getOwnerEnquiryStatusMeta("CONTACTED").label).toBe("Responded");
    expect(getOwnerEnquiryStatusMeta("SITE_VISIT_SCHEDULED").label).toBe("Visit Scheduled");
    expect(getOwnerEnquiryIntentLabel("SITE_VISIT_REQUEST")).toBe("Site visit request");

    // Pending request vs confirmed visit distinction
    expect(getSiteVisitStatusMeta("REQUESTED").isConfirmed).toBe(false);
    expect(getSiteVisitStatusMeta("REQUESTED").isPendingRequest).toBe(true);
    expect(getSiteVisitStatusMeta("CONFIRMED").isConfirmed).toBe(true);
    expect(getSiteVisitStatusMeta("RESCHEDULED").label).toBe("New Time Proposed");

    // Safe user-triggered contact hrefs (null when missing/restricted)
    expect(buildTelHref("+919800000101")).toBe("tel:+919800000101");
    expect(buildTelHref(null)).toBeNull();
    expect(buildWhatsAppHref("9800000101", "Hello")).toContain("https://wa.me/919800000101?text=Hello");
    expect(buildMailtoHref("priya@property25.test", "Villa", "Priya")).toContain("mailto:priya%40property25.test");

    // Honest timeline uses only actual recorded fields
    const timeline = buildOwnerEnquiryTimeline(SAMPLE_ENQUIRIES[0]!);
    expect(timeline.some((e) => e.kind === "received")).toBe(true);
    expect(timeline.some((e) => e.kind === "responded")).toBe(false);
    expect(timeline.some((e) => e.kind === "visit")).toBe(true);

    // IST chronological visit grouping
    const propMap = new Map(SAMPLE_PROPERTIES.map((p) => [p.id, p]));
    const flat = flattenOwnerSiteVisits(SAMPLE_ENQUIRIES, propMap);
    expect(flat).toHaveLength(2);
    const groups = groupVisitsChronologically(flat, new Date("2026-12-18T02:00:00.000Z"));
    expect(groups[0]?.heading).toContain("Today");
  });

  it("renders authorized contact actions without auto-triggering and protects restricted buyer contacts", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(
      <OwnerEnquiriesConsole
        initialData={{
          items: SAMPLE_ENQUIRIES,
          totalCount: 2,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        }}
        properties={SAMPLE_PROPERTIES}
        enquiryFeatureNotice="Direct owner enquiries"
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        allowOwnerFollowUps
      />
    );

    // Selected Priya Deshmukh displays authorized Call, WhatsApp, Email controls
    expect(screen.getAllByRole("link", { name: /Call Buyer/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: /^WhatsApp$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Email Buyer/i })).toBeInTheDocument();
    // Never displays private phone numbers inside the inbox list rows themselves
    expect(screen.getAllByText("+919800000101")).toHaveLength(1);
    // Zero automatic API mutations on initial load
    expect(fetchSpy).not.toHaveBeenCalled();

    // Open reviewable WhatsApp draft dialog
    fireEvent.click(screen.getByRole("button", { name: /^WhatsApp$/i }));
    expect(screen.getByText(/Review WhatsApp message/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open WhatsApp/i })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/919800000101")
    );
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Switch to restricted contact buyer (Meera Kulkarni) on desktop width (>= 1280)
    Object.defineProperty(window, "innerWidth", { value: 1440, writable: true, configurable: true });
    fireEvent.click(screen.getByRole("button", { name: /Meera Kulkarni/i }));
    expect(
      screen.getByText(/Direct phone and email are not exposed on this record/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Masked per buyer preference/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Call Buyer/i })).toBeNull();

    // Verify tablet/mobile width (< 1280) opens the accessible detail Sheet on tap
    Object.defineProperty(window, "innerWidth", { value: 390, writable: true, configurable: true });
    fireEvent.click(screen.getByRole("button", { name: /Priya Deshmukh/i }));
    expect(screen.getByRole("button", { name: /Enquiries/i })).toBeInTheDocument();
  });

  it("supports status updates with close-reason validation, IST follow-up scheduling, and Site Visit dialogs", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            items: UPCOMING_ENQUIRIES,
            totalCount: 2,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          }),
          { status: 200 }
        )
      );

    render(
      <OwnerEnquiriesConsole
        initialData={{
          items: UPCOMING_ENQUIRIES,
          totalCount: 2,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        }}
        properties={SAMPLE_PROPERTIES}
        enquiryFeatureNotice="Direct owner enquiries"
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        allowOwnerFollowUps
      />
    );

    // Close reason validation when switching to Not Proceeding (CLOSED_LOST)
    fireEvent.change(screen.getByLabelText(/Enquiry status update/i), {
      target: { value: "CLOSED_LOST" },
    });
    expect(screen.getByRole("button", { name: /Save Status/i })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Reason for closing enquiry/i), {
      target: { value: "Buyer selected another locality" },
    });
    expect(screen.getByRole("button", { name: /Save Status/i })).not.toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Save Status/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/owner/enquiries/enq-1",
        expect.objectContaining({ method: "PATCH" })
      );
    });

    // Site visit Reschedule dialog opens and submits RESCHEDULE_REQUEST
    fireEvent.click(screen.getByRole("button", { name: /Propose New Time/i }));
    expect(screen.getByText(/Propose a new visit time/i)).toBeInTheDocument();
    const dialogButtons = screen.getAllByRole("button", { name: /Propose New Time/i });
    fireEvent.click(dialogButtons[dialogButtons.length - 1]!);
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/owner/enquiries/enq-1",
        expect.objectContaining({
          method: "PATCH",
          body: expect.stringContaining("RESCHEDULE_REQUEST"),
        })
      );
    });

    // Switch to Site Visits tab and open Review & Confirm dialog
    fireEvent.click(screen.getByRole("tab", { name: /Site Visits/i }));
    expect(screen.getByRole("heading", { name: "Site visits" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Review & Confirm/i }));
    expect(screen.getByText(/Confirm site visit appointment/i)).toBeInTheDocument();
  });

  it("renders first-time empty state, unselected desktop state, error recovery, and property-specific links", () => {
    const { unmount } = render(
      <OwnerEnquiriesConsole
        initialData={{ items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 }}
        properties={SAMPLE_PROPERTIES}
        enquiryFeatureNotice="Direct owner enquiries"
      />
    );
    expect(screen.getByText("No buyer enquiries yet")).toBeInTheDocument();
    unmount();

    render(
      <OwnerEnquiriesConsole
        initialData={{
          items: SAMPLE_ENQUIRIES,
          totalCount: 2,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        }}
        properties={SAMPLE_PROPERTIES}
        enquiryFeatureNotice="Direct owner enquiries"
        initialNoSelection
        initialError="Temporary network outage"
      />
    );
    expect(screen.getByText("Select an enquiry")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Temporary network outage");
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();

    // Overview preview links directly to enquiryId + propertyId
    render(
      <OwnerRecentEnquiriesCard
        enquiries={[
          {
            id: "enq-1",
            propertyId: "prop-1",
            propertyTitle: "Sunlit 3 BHK Corner Residence",
            propertySlug: "sunlit-3bhk-residence",
            propertyReferenceCode: "P25-101",
            senderDisplayName: "Priya Deshmukh",
            senderContactSummary: null,
            message: "Looking for 3 BHK",
            intent: "SITE_VISIT_REQUEST",
            status: "NEW",
            source: "PROPERTY_DETAIL",
            respondedAt: null,
            createdAt: "2026-12-16T06:00:00.000Z",
          },
        ]}
        totalEnquiries={1}
        emptyNotice="No enquiries"
      />
    );
    const previewLink = screen.getByRole("link", { name: /Priya Deshmukh/i });
    expect(previewLink).toHaveAttribute(
      "href",
      "/dashboard/owner/enquiries?enquiryId=enq-1&propertyId=prop-1"
    );

    // OwnerPropertyCard renders property-scoped enquiries href inside its popover
    render(
      <OwnerPropertyCard
        property={{
          id: "prop-1",
          slug: "sunlit-3bhk-residence",
          referenceCode: "P25-101",
          title: "Sunlit 3 BHK Corner Residence",
          status: "ACTIVE",
          version: 1,
          purposeCode: "BUY",
          categoryName: "Residential",
          propertyTypeName: "Apartment",
          city: "Bengaluru",
          locality: "Indiranagar",
          price: 24500000,
          priceFrequency: null,
          coverImageUrl: null,
          mediaCount: 2,
          viewsTotal: 50,
          uniqueViewsTotal: 35,
          enquiryCount: 2,
          favoriteCount: 4,
          hasPendingRevision: false,
          moderationReason: null,
          isVerified: true,
          updatedAt: "2026-12-16T06:00:00.000Z",
          publishedAt: "2026-12-10T06:00:00.000Z",
        }}
      />
    );
    fireEvent.click(
      screen.getByRole("button", { name: /More actions for Sunlit 3 BHK Corner Residence/i })
    );
    expect(screen.getByRole("link", { name: /Property Enquiries/i })).toHaveAttribute(
      "href",
      "/dashboard/owner/enquiries?propertyId=prop-1"
    );
  });
});
