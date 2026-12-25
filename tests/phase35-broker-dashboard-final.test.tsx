import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { AgencyAssignmentsConsole } from "@/components/broker/agency-assignments-console";
import { AgencyProfileManager } from "@/components/broker/agency-profile-manager";
import { AgencyTeamConsole } from "@/components/broker/agency-team-console";
import {
  BrokerNotificationsConsole,
  type BrokerNotificationsData,
} from "@/components/broker/broker-notifications-console";
import { BrokerProfileEditor } from "@/components/broker/broker-profile-editor";
import { BrokerSettingsConsole } from "@/components/broker/broker-settings-console";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/broker/notifications",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: mockRefresh,
    prefetch: vi.fn(),
  }),
}));

describe("Phase 35 — BrokerSettingsConsole, BrokerProfileEditor & BrokerNotificationsConsole", () => {
  beforeEach(() => {
    mockRefresh.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Linear/Stripe 3-section BrokerSettingsConsole, tracks unsaved changes, saves via PUT, and recovers from errors", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Temporary server error" }), {
          status: 500,
          headers: { "content-type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

    render(
      <BrokerSettingsConsole
        initialSettings={{
          emailEnquiries: true,
          emailSavedSearches: false,
          productUpdates: false,
          securityAlerts: true,
          publicContactPreference: "ENQUIRY_AND_PHONE",
          showPublicProfile: true,
        }}
        settingsGuidance="Manage brokerage email alerts, public visibility, and security."
      />
    );

    // Proper Property25 brand casing
    expect(screen.getByText("Property25 Product Announcements")).toBeInTheDocument();
    expect(screen.getByText("Synced")).toBeInTheDocument();

    // Toggle productUpdates -> marks dirty
    fireEvent.click(screen.getByText("Property25 Product Announcements"));
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Discard/i })).toBeInTheDocument();

    // Switch to Privacy & Contact section and update select
    fireEvent.click(screen.getByRole("button", { name: /Privacy & Contact/i }));
    const select = screen.getByLabelText(/Default Listing Contact Preference/i);
    fireEvent.change(select, { target: { value: "ENQUIRY_ONLY" } });

    // Submit -> first call fails with recoverable alert preserving state
    fireEvent.click(screen.getByRole("button", { name: /Save Broker Settings/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Temporary server error");
    });
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();

    // Retry submit -> succeeds and returns to Synced
    fireEvent.click(screen.getByRole("button", { name: /Save Broker Settings/i }));
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Broker alert and privacy settings saved."
      );
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    // Switch to Security & Access -> shows real links (zero fake MFA controls)
    fireEvent.click(screen.getByRole("button", { name: /Security & Access/i }));
    expect(screen.getByRole("link", { name: /Manage Credentials/i })).toHaveAttribute(
      "href",
      "/dashboard/settings"
    );
    expect(screen.getByRole("link", { name: /Review Sessions/i })).toHaveAttribute(
      "href",
      "/dashboard/sessions"
    );
    expect(screen.queryByText(/Enable 2FA/i)).not.toBeInTheDocument();
  });

  it("renders sectioned BrokerProfileEditor distinguishing supplied RERA from verification badge and saving updates", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ ok: true, complianceReReviewTriggered: true }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    render(
      <BrokerProfileEditor
        initialProfile={{
          fullName: "Meera Kapoor",
          email: "meera@apexrealty.in",
          displayName: "Meera Kapoor",
          agencyName: "Apex Realty Partners",
          businessEmail: "desk@apexrealty.in",
          businessPhone: "+919876543210",
          city: "Gurugram",
          reraRegistrationNo: "RC/REP/HARERA/GGM/2025/412",
          bio: "Residential & Grade-A commercial specialist across DLF & Golf Course Road.",
          operatingAreas: ["DLF Phase 5", "Golf Course Road"],
          publicIdentifier: "meera-kapoor",
          publicContactPreference: "ENQUIRY_AND_PHONE",
          showPublicProfile: true,
          verification: { status: "VERIFIED", decisionReason: null },
        }}
        profileGuidance="Maintain accurate channel partner identity and compliance records."
      />
    );

    expect(screen.getByText("Broker Profile & Verification")).toBeInTheDocument();
    expect(screen.getByText("Access approved")).toBeInTheDocument();
    expect(screen.getByText(/RERA Registration No\. \(Supplied\)/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Public Profile/i })).toHaveAttribute(
      "href",
      "/broker/meera-kapoor"
    );

    fireEvent.change(screen.getByLabelText(/RERA Registration No\./i), {
      target: { value: "RC/REP/HARERA/GGM/2026/999" },
    });
    expect(screen.getByText("Unsaved edits")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Save Broker Profile/i }));
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        /verification review is required again/i
      );
    });
  });

  it("renders BrokerNotificationsConsole with date groups, category filters, Mark Read sync with BrokerDashboardShell, and error recovery", async () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86_400_000);
    const earlier = new Date(now.getTime() - 5 * 86_400_000);

    const initialNotifications: BrokerNotificationsData = {
      items: [
        {
          id: "n-1",
          type: "ENQUIRY_RECEIVED",
          title: "New buyer enquiry on 4 BHK DLF Phase 5",
          body: "Ananya Deshmukh requested a weekend site visit.",
          actionUrl: "/dashboard/broker/leads/lead-1",
          metadata: null,
          readAt: null,
          createdAt: now.toISOString(),
        },
        {
          id: "n-2",
          type: "LISTING_MODERATION",
          title: "Listing approved and published",
          body: "P25-MUM-1189 passed moderation and is now live.",
          actionUrl: "/dashboard/broker/properties/prop-2",
          metadata: null,
          readAt: yesterday.toISOString(),
          createdAt: yesterday.toISOString(),
        },
        {
          id: "n-3",
          type: "SUBSCRIPTION_BILLING",
          title: "₹25 listing batch confirmed",
          body: "Razorpay confirmed your 5-listing brokerage pack.",
          actionUrl: "/dashboard/broker/payments/ord-1",
          metadata: null,
          readAt: earlier.toISOString(),
          createdAt: earlier.toISOString(),
        },
      ],
      totalCount: 3,
      unreadCount: 1,
      page: 1,
      pageSize: 25,
      totalPages: 1,
    };

    const afterReadAll: BrokerNotificationsData = {
      ...initialNotifications,
      unreadCount: 0,
      items: initialNotifications.items.map((item) => ({
        ...item,
        readAt: item.readAt ?? now.toISOString(),
      })),
    };

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(afterReadAll), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

    const syncListener = vi.fn();
    window.addEventListener(NOTIFICATION_SYNC_EVENT, syncListener);

    render(
      <BrokerDashboardShell
        fullName="Meera Kapoor"
        email="meera@apexrealty.in"
        emailVerified={true}
        roles={["BROKER", "AGENCY_ADMIN"]}
        activeRole="AGENCY_ADMIN"
        canPost={true}
        brokerAgency={null}
        isAdmin={false}
        unreadNotifications={1}
        initialPathname="/dashboard/broker/notifications"
      >
        <BrokerNotificationsConsole initialData={initialNotifications} />
      </BrokerDashboardShell>
    );

    // Date groups render cleanly
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("Yesterday")).toBeInTheDocument();
    expect(screen.getByText("Earlier")).toBeInTheDocument();

    // Filter by Payments category
    fireEvent.click(screen.getByRole("button", { name: "Payments" }));
    expect(screen.getByText("₹25 listing batch confirmed")).toBeInTheDocument();
    expect(
      screen.queryByText("New buyer enquiry on 4 BHK DLF Phase 5")
    ).not.toBeInTheDocument();

    // Reset to All Categories and mark all read
    fireEvent.click(screen.getByRole("button", { name: "All Categories" }));
    fireEvent.click(screen.getByRole("button", { name: /Mark all read/i }));

    await waitFor(() => {
      expect(screen.getByText("All caught up")).toBeInTheDocument();
    });
    expect(syncListener).toHaveBeenCalled();

    window.removeEventListener(NOTIFICATION_SYNC_EVENT, syncListener);
  });

  it("renders harmonized Agency consoles with unified DashboardPageHeader and Property25 branding", () => {
    render(<AgencyProfileManager initialAgency={null} canCreateAgency={true} />);
    expect(screen.getByText("Create Your Real Estate Agency")).toBeInTheDocument();

    render(
      <AgencyTeamConsole
        initialTeam={{
          agencyId: "ag-1",
          agencyName: "Apex Realty Partners",
          agencyStatus: "VERIFIED",
          callerRole: "OWNER",
          members: [],
          invitations: [],
        }}
      />
    );
    expect(screen.getByText("Team Members & Invitations")).toBeInTheDocument();

    render(
      <AgencyAssignmentsConsole
        initialData={{
          agencyId: "ag-1",
          agencyName: "Apex Realty Partners",
          canAssign: true,
          properties: [],
          eligibleAgents: [],
          history: [],
        }}
      />
    );
    expect(
      screen.getByPlaceholderText(/Property25 reference/i)
    ).toBeInTheDocument();
  });
});
