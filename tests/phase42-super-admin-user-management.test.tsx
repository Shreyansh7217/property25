import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminBrokersConsole } from "@/components/admin/admin-brokers-console";
import { AdminOwnersConsole } from "@/components/admin/admin-owners-console";
import { AdminUserDetail } from "@/components/admin/admin-user-detail";
import { AdminUsersConsole } from "@/components/admin/admin-users-console";
import { BusinessVerificationConsole } from "@/components/admin/business-verification-console";
import { VerificationDetailsViewer } from "@/components/admin/people-management-primitives";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/users",
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
  mockRefresh.mockReset();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Phase 42 — Enterprise Super Admin User Management & Verification System", () => {
  it("defensively redacts sensitive keys in VerificationDetailsViewer and avoids raw JSON dumps", () => {
    render(
      <VerificationDetailsViewer
        details={{
          agencyName: "Skyline Realty Group",
          reraRegistrationNo: "PRM/KA/RERA/1251/446",
          aadhaarNumber: "1234-5678-9012",
          panCard: "ABCDE1234F",
          operatingCities: ["Bengaluru", "Pune"],
        }}
      />
    );

    expect(screen.getByText("Skyline Realty Group")).toBeInTheDocument();
    expect(screen.getByText("PRM/KA/RERA/1251/446")).toBeInTheDocument();
    expect(screen.getByText("Bengaluru, Pune")).toBeInTheDocument();
    expect(screen.queryByText("1234-5678-9012")).not.toBeInTheDocument();
    expect(screen.queryByText("ABCDE1234F")).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/Protected — restricted from inline display/i)
    ).toHaveLength(2);
  });

  it("renders AdminUsersConsole with clickable KPIs, Quick-View Drawer tabs, and confirmation-gated suspension", async () => {
    const fetchMock = vi.fn().mockImplementation((input: string, init?: RequestInit) => {
      if (input.includes("/api/admin/users/u-1/status") && init?.method === "PUT") {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true }), { status: 200 })
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            users: [
              {
                id: "u-1",
                fullName: "Rohan Deshmukh",
                email: "rohan@property25.test",
                phone: "+919845012345",
                status: "SUSPENDED",
                emailVerifiedAt: "2026-11-01T10:00:00.000Z",
                createdAt: "2026-11-01T10:00:00.000Z",
                lastLoginAt: "2026-12-15T10:00:00.000Z",
                profile: { preferredCity: "Bengaluru" },
                roleAssignments: [{ role: "BUYER", status: "ACTIVE" }],
                businessVerification: [],
              },
            ],
            total: 1,
            page: 1,
            pageSize: 25,
            totalPages: 1,
          }),
          { status: 200 }
        )
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminUsersConsole
        disableUrlSync
        initialData={{
          users: [
            {
              id: "u-1",
              fullName: "Rohan Deshmukh",
              email: "rohan@property25.test",
              phone: "+919845012345",
              status: "ACTIVE",
              emailVerifiedAt: "2026-11-01T10:00:00.000Z",
              createdAt: "2026-11-01T10:00:00.000Z",
              lastLoginAt: "2026-12-15T10:00:00.000Z",
              profile: { preferredCity: "Bengaluru" },
              roleAssignments: [{ role: "BUYER", status: "ACTIVE" }],
              businessVerification: [],
            },
          ],
          total: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
          summary: {
            totalAccounts: 42,
            activeAccounts: 38,
            pendingVerificationAccounts: 2,
            suspendedAccounts: 2,
            newlyRegistered30d: 11,
          },
        }}
        preloadedDrawerUsers={{
          "u-1": {
            id: "u-1",
            fullName: "Rohan Deshmukh",
            email: "rohan@property25.test",
            phone: "+919845012345",
            status: "ACTIVE",
            emailVerifiedAt: "2026-11-01T10:00:00.000Z",
            phoneVerifiedAt: null,
            createdAt: "2026-11-01T10:00:00.000Z",
            lastLoginAt: "2026-12-15T10:00:00.000Z",
            profile: { preferredCity: "Bengaluru", accountType: "BUYER" },
            roleAssignments: [{ role: "BUYER", status: "ACTIVE" }],
            businessVerification: [],
            activitySummary: {
              propertyTotal: 0,
              activeListings: 0,
              pendingListings: 0,
              enquiryCount: 3,
              savedPropertyCount: 5,
            },
            recentProperties: [],
            auditLogs: [],
          },
        }}
      />
    );

    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Rohan Deshmukh")).toBeInTheDocument();

    // Open Quick-View Drawer & switch tabs without losing table context
    fireEvent.click(screen.getByTestId("user-quick-view-u-1"));
    const drawer = await screen.findByTestId("admin-user-quick-drawer");
    expect(drawer).toHaveTextContent("Rohan Deshmukh");
    expect(drawer).toHaveTextContent("Open Full Profile");
    fireEvent.click(screen.getByRole("tab", { name: "Verification" }));
    expect(drawer).toHaveTextContent("No business verification submitted");
    fireEvent.click(screen.getByRole("button", { name: /Close Rohan Deshmukh/i }));

    // Row Actions -> Suspend Account opens Confirmation Dialog
    fireEvent.click(screen.getByRole("button", { name: "More actions for Rohan Deshmukh" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Suspend Account" }));
    expect(await screen.findByText(/Suspend Rohan Deshmukh\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Confirm Suspension" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/users/u-1/status",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ status: "SUSPENDED" }),
        })
      );
    });
  });

  it("renders AdminUserDetail with structured verification, role confirmation, properties, sessions, and audit timeline", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminUserDetail
        canManageRoles
        canManageStatus
        isSelf={false}
        user={{
          id: "u-owner-1",
          fullName: "Aarav Mehta",
          email: "aarav@property25.test",
          phone: "+919845012345",
          status: "ACTIVE",
          emailVerifiedAt: "2026-10-01T10:00:00.000Z",
          phoneVerifiedAt: "2026-10-02T10:00:00.000Z",
          createdAt: "2026-10-01T10:00:00.000Z",
          lastLoginAt: "2026-12-16T08:00:00.000Z",
          profile: { accountType: "OWNER", preferredCity: "Bengaluru" },
          ownerProfile: null,
          brokerProfile: null,
          builderProfile: null,
          roleAssignments: [
            {
              id: "ra-1",
              role: "OWNER",
              status: "ACTIVE",
              assignedAt: "2026-10-01T10:00:00.000Z",
              revokedAt: null,
            },
          ],
          businessVerification: [],
          authSessions: [
            {
              id: "s-1",
              activeRole: "OWNER",
              createdAt: "2026-12-16T08:00:00.000Z",
              lastSeenAt: "2026-12-16T08:30:00.000Z",
              expiresAt: "2026-12-23T08:00:00.000Z",
              userAgent: "Chrome 131 on macOS",
            },
          ],
          activitySummary: {
            propertyTotal: 2,
            activeListings: 1,
            pendingListings: 1,
            enquiryCount: 4,
            savedPropertyCount: 3,
          },
          recentProperties: [
            {
              id: "prop-1",
              title: "3 BHK Residence, Indiranagar",
              referenceCode: "P25-OWN-101",
              status: "ACTIVE",
              category: "RESIDENTIAL",
              price: 18500000,
              city: "Bengaluru",
              locality: "Indiranagar",
              updatedAt: "2026-12-15T10:00:00.000Z",
            },
          ],
          auditLogs: [
            {
              id: "aud-1",
              action: "admin.user.active",
              entityType: "User",
              actorName: "Super Admin",
              previousState: { status: "SUSPENDED" },
              nextState: { status: "ACTIVE" },
              createdAt: "2026-12-10T10:00:00.000Z",
            },
          ],
        }}
      />
    );

    expect(screen.getByText("3 BHK Residence, Indiranagar")).toBeInTheDocument();
    expect(screen.getByText("Chrome 131 on macOS")).toBeInTheDocument();
    expect(screen.getByText(/Admin · User · Active/i)).toBeInTheDocument();

    // BROKER checkbox stays disabled because no VERIFIED BROKER verification exists
    const brokerCheckbox = screen.getByLabelText(/BROKER/i);
    expect(brokerCheckbox).toBeDisabled();

    // Granting BUYER opens confirmation dialog before PUT /roles
    fireEvent.click(screen.getByLabelText(/BUYER/i));
    expect(await screen.findByText(/Grant BUYER role\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Grant Role" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/users/u-owner-1/roles",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ role: "BUYER", assigned: true }),
        })
      );
    });
  });

  it("submits schema-compliant VERIFIED / REJECTED decisions from AdminBrokersConsole without window.prompt", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, decision: "VERIFIED" }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminBrokersConsole
        initialData={{
          items: [
            {
              id: "brk-1",
              fullName: "Vikramaditya Rao",
              email: "vikram@raorealty.test",
              phone: "+919811122233",
              status: "ACTIVE",
              roles: ["BUYER"],
              city: "Gurugram",
              reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
              agencyName: "Rao Prestige Realty",
              agencyId: "ag-1",
              agencyRole: "OWNER",
              verificationId: "ver-brk-1",
              verificationStatus: "PENDING_REVIEW",
              submittedAt: "2026-12-15T10:00:00.000Z",
              createdAt: "2026-12-10T10:00:00.000Z",
              listingCounts: { total: 5, published: 3, pending: 2, drafts: 0 },
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(await screen.findByText("Broker Verification Decision")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm Decision" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/verifications/ver-brk-1",
        expect.objectContaining({
          method: "PUT",
          body: expect.stringContaining('"decision":"VERIFIED"'),
        })
      );
    });
  });

  it("renders Centralized Verification Center 3-zone review workspace, enforces rejection reason length, and persists decisions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, decision: "REJECTED" }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BusinessVerificationConsole
        initialItems={[
          {
            id: "ver-101",
            type: "BROKER",
            status: "PENDING_REVIEW",
            submittedAt: "2026-12-16T09:00:00.000Z",
            details: {
              agencyName: "Karanveer Singh Estates",
              reraRegistrationNo: "PRM/KA/RERA/9921",
              city: "Bengaluru",
            },
            user: {
              id: "u-brk-101",
              fullName: "Karanveer Singh",
              email: "karanveer@estates.test",
              phone: "+919900112233",
              status: "ACTIVE",
            },
          },
          {
            id: "ver-102",
            type: "BUILDER",
            status: "VERIFIED",
            submittedAt: "2026-12-10T09:00:00.000Z",
            reviewedAt: "2026-12-11T12:00:00.000Z",
            decisionReason: "Verified corporate registration",
            details: { companyName: "Narmada Skyline Developers", city: "Pune" },
            user: {
              id: "u-bld-102",
              fullName: "Narmada Skyline",
              email: "compliance@narmada.test",
              phone: "+919822334455",
              status: "ACTIVE",
            },
          },
        ]}
      />
    );

    expect(screen.getByTestId("verification-submission-inspector")).toHaveTextContent(
      "Karanveer Singh Estates"
    );
    // Reject disabled until reason >= 8 chars
    const rejectBtn = screen.getByRole("button", { name: "Reject" });
    expect(rejectBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/Record clear compliance feedback/i), {
      target: { value: "RERA number could not be matched with state registry." },
    });
    expect(rejectBtn).not.toBeDisabled();
    fireEvent.click(rejectBtn);

    expect(await screen.findByText(/Reject Karanveer Singh\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm Rejection" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/verifications/ver-101",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({
            decision: "REJECTED",
            reason: "RERA number could not be matched with state registry.",
          }),
        })
      );
    });
  });

  it("renders AdminOwnersConsole with confirmation-gated Suspend & Pause Listings dialog", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ pausedListingsCount: 2 }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminOwnersConsole
        initialData={{
          items: [
            {
              id: "own-1",
              fullName: "Neha Kulkarni",
              displayName: "Neha Kulkarni",
              email: "neha@property25.test",
              phone: "+919845099887",
              status: "ACTIVE",
              emailVerifiedAt: "2026-11-01T10:00:00.000Z",
              preferredCity: "Bengaluru",
              ownershipType: "Individual Owner",
              publicIdentifier: "neha-kulkarni-blr",
              showPublicProfile: true,
              createdAt: "2026-11-01T10:00:00.000Z",
              lastLoginAt: "2026-12-16T08:00:00.000Z",
              listingCounts: {
                total: 3,
                published: 2,
                pending: 1,
                drafts: 0,
                paused: 0,
              },
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Suspend" }));
    expect(await screen.findByText(/Suspend owner Neha Kulkarni\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Suspend & Pause Listings" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/users/owners/own-1/status",
        expect.objectContaining({
          method: "PATCH",
        })
      );
    });
  });
});
