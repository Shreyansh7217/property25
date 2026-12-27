import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminCrmSettingsConsole } from "@/components/admin/admin-crm-settings-console";
import { AdminCrmWorkspace } from "@/components/admin/admin-crm-workspace";
import { CrmCmsEditor } from "@/components/admin/crm-cms-editors";
import { BrokerLeadDetailWorkspace } from "@/components/broker/broker-lead-detail-workspace";
import { BrokerLeadsConsole } from "@/components/broker/broker-leads-console";
import { BuyerEnquiriesView } from "@/components/buyer/buyer-enquiries-view";
import { OwnerEnquiriesConsole } from "@/components/owner/owner-enquiries-console";
import { PropertyAdvertiserSidebar } from "@/components/property/detail/property-advertiser-sidebar";
import { getDemoPropertyDetailBySlug } from "@/lib/property/demo-details";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
} from "@/validations/crm";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/broker/leads",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("Prompt 13 CRM & Enquiry UI Component Tests", () => {
  it("renders Demo listing guard inside PropertyContactModal and prevents submission on Demo Previews", () => {
    const demoProp = getDemoPropertyDetailBySlug("sample-residential-plot-noida-preview");
    expect(demoProp).not.toBeNull();

    render(
      <PropertyAdvertiserSidebar
        property={demoProp!}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
      />
    );

    fireEvent.click(screen.getAllByRole("button", { name: /Contact Advertiser/i })[0]!);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/Enquiries disabled for preview or inactive listings/i)
    ).toBeInTheDocument();
  });

  it("renders BuyerEnquiriesView with buyer-safe status badge & handles Site Visit cancellation", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "visit_1", status: "CANCELLED" }), { status: 200 })
    );

    render(
      <BuyerEnquiriesView
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        initialItems={[
          {
            id: "enq_1",
            intent: "SITE_VISIT_REQUEST",
            message: "Looking to visit this Saturday morning.",
            preferredContactMethod: "PHONE",
            preferredCallbackTime: "Morning",
            buyerStatusLabel: "Site Visit Coordinated",
            buyerStatusTone: "success",
            createdAt: "2026-11-16T08:00:00Z",
            respondedAt: "2026-11-16T09:00:00Z",
            property: {
              id: "prop_1",
              slug: "dlf-phase-4-flat",
              referenceCode: "BHM-101",
              title: "DLF Phase 4 Residence",
              isLive: true,
              price: 25000000,
              priceFrequency: "TOTAL",
              city: "Gurugram",
              locality: "DLF Phase 4",
              advertiserDisplayName: "Apex Properties",
              coverImageUrl: null,
            },
            siteVisits: [
              {
                id: "visit_1",
                scheduledAt: "2026-11-20T05:00:00Z",
                requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
                timezone: "Asia/Kolkata",
                status: "REQUESTED",
                canCancel: true,
                cancellationReason: null,
                respondedAt: null,
              },
            ],
          },
        ]}
      />
    );

    expect(screen.getByText("Site Visit Coordinated")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Cancel Visit/i }));
    fireEvent.change(screen.getByPlaceholderText(/Reason for cancelling/i), {
      target: { value: "Traveling out of station" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Confirm Cancel/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/buyer/site-visits/visit_1",
        expect.objectContaining({ method: "PATCH" })
      );
    });
  });

  it("renders OwnerEnquiriesConsole with contact details & confirms Site Visit via API", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 }),
          { status: 200 }
        )
      );

    render(
      <OwnerEnquiriesConsole
        properties={[{ id: "prop_1", title: "DLF Phase 4 Residence", referenceCode: "BHM-101" }]}
        enquiryFeatureNotice="Respond to genuine enquiries."
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        allowOwnerFollowUps
        initialData={{
          items: [
            {
              id: "enq_1",
              propertyId: "prop_1",
              propertyTitle: "DLF Phase 4 Residence",
              propertySlug: "dlf-phase-4-residence",
              propertyReferenceCode: "BHM-101",
              senderDisplayName: "Rohan Mehta",
              senderPhone: "+919876543210",
              senderEmail: "rohan@example.com",
              preferredContactMethod: "PHONE",
              message: "Please confirm a site visit on Friday.",
              intent: "SITE_VISIT_REQUEST",
              status: "NEW",
              source: "PROPERTY_DETAIL",
              respondedAt: null,
              createdAt: "2026-11-16T08:00:00Z",
              siteVisits: [
                {
                  id: "visit_1",
                  scheduledAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
                  requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
                  timezone: "Asia/Kolkata",
                  status: "REQUESTED",
                },
              ],
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        }}
      />
    );

    expect(screen.getByText("+919876543210")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confirm Visit/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/owner/enquiries/enq_1",
        expect.objectContaining({ method: "PATCH" })
      );
    });
  });

  it("renders BrokerLeadsConsole in Table & Kanban Pipeline modes plus Follow-Ups tab and BrokerLeadDetailWorkspace", () => {
    render(
      <BrokerLeadsConsole
        eligibleAgents={[{ userId: "ag_1", fullName: "Agent Ananya", roleLabel: "Agent" }]}
        crmHeading={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerWelcomeHeading}
        crmIntro={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerCrmInstructions}
        crmEmptyTitle="No CRM Leads"
        crmEmptyDescription={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerEmptyDescription}
        crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        initialFollowUps={{
          overdue: [],
          today: [],
          upcoming: [],
          completed: [],
        }}
        crmInitialData={{
          items: [
            {
              id: "lead_1",
              enquiryId: "enq_1",
              contactName: "Neha Kapoor",
              contactEmail: null,
              contactPhone: null,
              intent: "BUY_ENQUIRY",
              preferredContactMethod: "PHONE",
              preferredCallbackTime: null,
              messagePreview: "Interested in 3 BHK corner unit",
              status: "NEW",
              priority: "HOT",
              source: "PROPERTY_DETAIL",
              version: 1,
              nextFollowUpAt: null,
              lastActivityAt: "2026-11-16T08:00:00Z",
              createdAt: "2026-11-16T08:00:00Z",
              assignedAgent: { id: "ag_1", fullName: "Agent Ananya" },
              property: {
                id: "prop_1",
                slug: "sky-tower",
                referenceCode: "BHM-101",
                title: "Sky Tower 3 BHK",
                price: 18500000,
                priceFrequency: "TOTAL",
                city: "Noida",
                locality: "Sector 150",
              },
              nextVisit: null,
              counts: { notes: 1, followUps: 0, siteVisits: 0 },
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
          statusCounts: { NEW: 1 },
          dueSummary: { overdue: 0, dueToday: 0, unassigned: 0 },
          canManageAgency: true,
          isViewerStaff: true,
          agencyName: "Apex Realty",
        }}
      />
    );

    // STAFF redaction alert visible
    expect(screen.getByText(/Agency Staff View/i)).toBeInTheDocument();
    expect(screen.getByText("Neha Kapoor")).toBeInTheDocument();

    // Switch to Kanban Pipeline view
    fireEvent.click(screen.getByRole("button", { name: /Kanban Pipeline/i }));
    expect(screen.getByText("SITE VISIT SCHEDULED")).toBeInTheDocument();

    // Switch to Follow-Ups tab
    fireEvent.click(screen.getByRole("button", { name: /Follow-Ups \(0\)/i }));
    expect(screen.getAllByText(/Overdue Follow-Ups/i).length).toBeGreaterThanOrEqual(2);

    // Also verify BrokerLeadDetailWorkspace renders notes & activity log
    render(
      <BrokerLeadDetailWorkspace
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        initialDetail={{
          id: "lead_1",
          enquiryId: "enq_1",
          status: "NEW",
          allowedTransitions: ["CONTACTED", "QUALIFIED"],
          priority: "HOT",
          source: "PROPERTY_DETAIL",
          version: 1,
          qualificationNote: null,
          budgetNote: "₹2 Cr",
          preferredLocality: "Sector 150",
          timelineNote: "Within 45 days",
          financingStatus: "Pre-approved",
          nextFollowUpAt: null,
          lastActivityAt: "2026-11-16T08:00:00Z",
          closedAt: null,
          closeReason: null,
          createdAt: "2026-11-16T08:00:00Z",
          canEdit: true,
          canAssign: true,
          contact: {
            fullName: "Neha Kapoor",
            email: "neha@example.com",
            phone: "+919876500000",
            preferredContactMethod: "PHONE",
            preferredCallbackTime: "Evening IST",
            message: "Looking for 3 BHK.",
            intent: "BUY_ENQUIRY",
            whatsappOptIn: true,
            consentAccepted: true,
            consentVersion: "v1.0",
          },
          property: {
            id: "prop_1",
            slug: "sky-tower",
            referenceCode: "BHM-101",
            title: "Sky Tower 3 BHK",
            price: 18500000,
            priceFrequency: "TOTAL",
            status: "ACTIVE",
            city: "Noida",
            locality: "Sector 150",
            coverImageUrl: null,
          },
          organization: { id: "org_a", name: "Apex Realty", status: "VERIFIED" },
          assignedAgent: { id: "ag_1", fullName: "Agent Ananya", email: "ananya@apex.in" },
          eligibleAgents: [{ userId: "ag_1", fullName: "Agent Ananya", role: "AGENT" }],
          activities: [
            {
              id: "act_1",
              activityType: "ENQUIRY_CREATED",
              summary: "Lead created from property page.",
              actorName: "System",
              createdAt: "2026-11-16T08:00:00Z",
            },
          ],
          notes: [],
          followUps: [],
          siteVisits: [],
          assignmentHistory: [],
        }}
      />
    );

    expect(screen.getByText(/Lead created from property page/i)).toBeInTheDocument();
  });

  it("renders AdminCrmWorkspace masked contacts, AdminCrmSettingsConsole WhatsApp honesty, and CrmCmsEditor", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ items: [] }), { status: 200 })
    );

    render(
      <AdminCrmWorkspace
        title="Platform Enquiries"
        description="Audit CRM operations"
        initialData={{
          enquiries: {
            items: [
              {
                id: "enq_1",
                leadId: "lead_1",
                propertyId: "prop_1",
                propertyTitle: "Sky Tower 3 BHK",
                propertyRef: "BHM-101",
                buyerName: "Neha Kapoor",
                maskedEmail: "ne***@example.com",
                maskedPhone: "+919****00",
                intent: "BUY_ENQUIRY",
                status: "NEW",
                leadPriority: "HOT",
                recipientName: "Agent Ananya",
                organizationName: "Apex Realty",
                assignedAgentName: "Agent Ananya",
                source: "PROPERTY_DETAIL",
                createdAt: "2026-11-16T08:00:00Z",
              },
            ],
            totalCount: 1,
            page: 1,
            pageSize: 25,
          },
          visits: [],
          outbox: [
            {
              id: "ob_1",
              channel: "WHATSAPP",
              eventType: "ENQUIRY_ACKNOWLEDGEMENT",
              entityType: "Enquiry",
              entityId: "enq_1",
              status: "NOT_CONFIGURED",
              attemptCount: 1,
              providerName: "meta_whatsapp_cloud",
              lastError: "Credentials missing",
              createdAt: "2026-11-16T08:00:00Z",
              processedAt: null,
            },
          ],
          canRevealSensitiveContacts: true,
        }}
      />
    );

    expect(screen.getByText("+919****00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reveal/i })).toBeInTheDocument();

    render(
      <AdminCrmSettingsConsole
        initialSettings={DEFAULT_CRM_PLATFORM_SETTINGS}
        whatsappStatus={{
          configured: false,
          hasAccessToken: false,
          hasPhoneNumberId: false,
          hasVerifyToken: false,
          hasAppSecret: false,
        }}
      />
    );
    expect(screen.getByText(/Not Configured \(Safe Mock-Free Fallback\)/i)).toBeInTheDocument();

    render(<CrmCmsEditor focus="contact-advertiser" />);
    expect(screen.getByText(/Contact Advertiser Modal Copy/i)).toBeInTheDocument();
  });
});
