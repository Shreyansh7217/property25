import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import OwnerDashboardError from "@/app/dashboard/owner/error";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";
import { OwnerNotificationsConsole } from "@/components/owner/owner-notifications-console";
import { OwnerProfileEditor } from "@/components/owner/owner-profile-editor";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerSettingsConsole } from "@/components/owner/owner-settings-console";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/owner",
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
  mockRefresh.mockReset();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Phase 40 — Owner Dashboard Finalization, Profile, Settings, Verification & Notifications", () => {
  it("shows truthful Email Verified status (never bare Verified Owner) and supports Header Quick-Jump to live pages & Coming Soon tools", async () => {
    render(
      <OwnerDashboardShell
        fullName="Aarav Mehta"
        email="aarav@example.com"
        emailVerified={true}
        roles={["OWNER"]}
        activeRole="OWNER"
        canPost={true}
        isAdmin={false}
        unreadNotifications={2}
        initialPathname="/dashboard/owner"
      >
        <div>Owner Content</div>
      </OwnerDashboardShell>
    );

    // Truthful verification pill
    expect(screen.getByText("Email Verified")).toBeInTheDocument();

    // Open Header Quick Jump via button
    fireEvent.click(screen.getByTestId("owner-quick-jump-trigger"));
    const jumpDialog = await screen.findByTestId("owner-quick-jump-dialog");
    expect(jumpDialog).toBeInTheDocument();

    const searchInput = screen.getByLabelText(
      "Jump to owner dashboard section or upcoming tool"
    );

    // Searching an upcoming locked tool opens OwnerComingSoonDialog without router.push
    fireEvent.change(searchInput, { target: { value: "AI Property Valuation" } });
    const valuationOption = await screen.findByRole("option", {
      name: /AI Property Valuation/i,
    });
    fireEvent.click(valuationOption);

    const comingSoonDialog = await screen.findByTestId("owner-coming-soon-dialog");
    expect(comingSoonDialog).toHaveTextContent("AI Property Valuation");
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("owner-coming-soon-dialog")).not.toBeInTheDocument();
    });

    // Searching an operational route navigates via router.push
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const inputAgain = await screen.findByLabelText(
      "Jump to owner dashboard section or upcoming tool"
    );
    fireEvent.change(inputAgain, { target: { value: "Listing Performance" } });
    const perfOption = await screen.findByRole("option", {
      name: /Listing Performance/i,
    });
    fireEvent.click(perfOption);
    expect(mockPush).toHaveBeenCalledWith("/dashboard/owner/analytics");
  });

  it("renders redesigned OwnerProfileEditor with initials avatar, dirty tracking, error preservation, and confirmed persistence", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Handle already taken." }), {
          status: 409,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ updated: true, phoneReVerificationRequired: false }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <OwnerProfileEditor
        initialProfile={{
          id: "owner-1",
          fullName: "Aarav Mehta",
          email: "aarav@example.com",
          emailVerifiedAt: "2026-11-01T00:00:00Z",
          phone: "+919845012345",
          phoneVerifiedAt: "2026-11-02T00:00:00Z",
          preferredCity: "Bengaluru",
          ownershipType: "Individual Owner",
          displayName: "Aarav Mehta",
          bio: "Indiranagar residential owner.",
          publicIdentifier: "aarav-blr",
          publicContactPreference: "ENQUIRY_AND_PHONE",
          showPublicProfile: true,
          verification: null,
        }}
      />
    );

    expect(screen.getByText("Standard Self-Owner")).toBeInTheDocument();
    expect(screen.getByText("Email Verified")).toBeInTheDocument();
    expect(screen.getByText("Mobile Verified")).toBeInTheDocument();
    // Zero raw markdown backticks in labels
    expect(screen.queryByText(/`\/owner\/handle`/)).not.toBeInTheDocument();

    const cityInput = screen.getByLabelText(/Preferred City/i);
    fireEvent.change(cityInput, { target: { value: "Pune" } });
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();

    // Recoverable error preserves user edits
    fireEvent.click(screen.getByRole("button", { name: "Save Owner Profile" }));
    expect(await screen.findByText(/Handle already taken/i)).toBeInTheDocument();
    expect((cityInput as HTMLInputElement).value).toBe("Pune");

    // Successful save clears dirty state and confirms persistence
    fireEvent.click(screen.getByRole("button", { name: "Save Owner Profile" }));
    expect(
      await screen.findByText(/Owner profile and public display preferences saved/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("renders 4-tab OwnerSettingsConsole with Radix switches, truthful verification, and real PUT /api/account/password change flow", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url === "/api/owner/settings") {
        return new Response(JSON.stringify({ updated: true }), { status: 200 });
      }
      if (url === "/api/account/password") {
        return new Response(
          JSON.stringify({ success: true, signInRequired: true }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <OwnerSettingsConsole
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
          email: "aarav@example.com",
          emailVerifiedAt: "2026-11-01T00:00:00Z",
          phone: "+919845012345",
          phoneVerifiedAt: null,
          verification: null,
        }}
      />
    );

    // Tab 1: Notifications uses accessible Switches
    const productSwitch = screen.getByRole("switch", {
      name: "Property25 Feature Updates",
    });
    expect(productSwitch).not.toBeChecked();
    fireEvent.click(productSwitch);
    expect(productSwitch).toBeChecked();
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save Owner Settings" }));
    expect(
      await screen.findByText(/Owner alert and privacy settings updated/i)
    ).toBeInTheDocument();

    // Tab 3: Verification is truthful — never demands Aadhaar/PAN or claims Verified Owner
    fireEvent.click(screen.getByTestId("owner-settings-tab-verification"));
    expect(
      screen.getByText(/Self-Owner Identity & Ownership Review/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/without uploading government IDs/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Verified Owner/i)).not.toBeInTheDocument();

    // Tab 4: Security — real password change validates mismatch then posts to /api/account/password
    fireEvent.click(screen.getByTestId("owner-settings-tab-security"));
    fireEvent.change(screen.getByLabelText("Current Password"), {
      target: { value: "OldPass@1234" },
    });
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "NewSecure@2026!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "Mismatch@2026!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));
    expect(
      await screen.findByText(/New password and confirmation do not match/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "NewSecure@2026!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/account/password",
        expect.objectContaining({ method: "PUT" })
      );
      expect(mockReplace).toHaveBeenCalledWith("/login?passwordUpdated=1");
    });
  });

  it("renders redesigned OwnerNotificationsConsole with category filters, sync broadcast, rollback on failed mark-read, and safe URL filtering", async () => {
    const syncSpy = vi.fn();
    window.addEventListener(NOTIFICATION_SYNC_EVENT, syncSpy);

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Server error" }), { status: 500 })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <OwnerNotificationsConsole
        initialData={{
          items: [
            {
              id: "n-1",
              type: "LISTING_MODERATION",
              title: "Listing Approved",
              body: "Your flat in Indiranagar is live.",
              actionUrl: "/dashboard/owner/properties/prop-1",
              metadata: null,
              readAt: null,
              createdAt: "2026-12-16T08:00:00Z",
            },
            {
              id: "n-2",
              type: "SUBSCRIPTION_BILLING",
              title: "Plan Activated",
              body: "30-day listing slot active.",
              actionUrl: "javascript:alert(1)",
              metadata: null,
              readAt: "2026-12-15T10:00:00Z",
              createdAt: "2026-12-15T09:00:00Z",
            },
          ],
          totalCount: 2,
          unreadCount: 1,
          page: 1,
          pageSize: 25,
          totalPages: 2,
        }}
      />
    );

    expect(syncSpy).toHaveBeenCalled();
    // Unsafe javascript: URL is stripped (only 1 valid Open link renders)
    expect(screen.getAllByRole("link", { name: /Open/i })).toHaveLength(1);
    // Pagination controls visible when totalPages > 1
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    // Category filter isolates Payments
    fireEvent.click(screen.getByRole("button", { name: "Payments" }));
    expect(screen.getByText("Plan Activated")).toBeInTheDocument();
    expect(screen.queryByText("Listing Approved")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "All Categories" }));
    // Failed mark-read rolls back unread state and renders error banner
    fireEvent.click(screen.getByRole("button", { name: "Mark read" }));
    expect(
      await screen.findByText(/Could not mark that notification as read/i)
    ).toBeInTheDocument();
    expect(screen.getByText("1 unread")).toBeInTheDocument();

    window.removeEventListener(NOTIFICATION_SYNC_EVENT, syncSpy);
  });

  it("renders accessible OwnerDashboardError recovery and notifications/settings route skeletons", () => {
    const resetSpy = vi.fn();
    render(
      <OwnerDashboardError
        error={new Error("Internal prisma connection timeout")}
        reset={resetSpy}
      />
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    // Never leaks raw internal technical stack message
    expect(screen.queryByText(/prisma/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(resetSpy).toHaveBeenCalledTimes(1);

    cleanup();
    render(
      <div>
        <OwnerRouteSkeleton variant="notifications" label="Loading alerts" />
        <OwnerRouteSkeleton variant="settings" label="Loading settings" />
      </div>
    );
    expect(screen.getByLabelText("Loading alerts")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByLabelText("Loading settings")).toHaveAttribute("aria-busy", "true");
  });
});
