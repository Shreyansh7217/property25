import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  evaluatePasswordPolicy,
  getInitials,
  getVerificationStatusMeta,
  parseUserAgentSummary,
} from "@/components/account/account-settings-utils";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import { AccountSettings } from "@/components/dashboard/account-settings";
import { ProfileEditor } from "@/components/dashboard/profile-editor";
import { SessionManager } from "@/components/dashboard/session-manager";
import { NotificationPreferencesConsole } from "@/components/notifications/notification-preferences-console";
import { DEFAULT_NOTIFICATIONS_CMS_CONFIG } from "@/validations/notifications";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/profile",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth/firebase-client", () => ({
  isFirebaseGoogleConfigured: () => false,
  signInWithFirebaseGooglePopup: vi.fn(),
}));

describe("Phase 27 — Account Settings, Profile, Security, Sessions, Notifications & Recovery", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("parses browser/OS user agents cleanly and evaluates exact 12-char backend password policy", () => {
    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toMatchObject({
      browserLabel: "Chrome",
      osLabel: "macOS",
      deviceType: "desktop",
      summary: "Chrome on macOS",
    });

    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
      )
    ).toMatchObject({
      browserLabel: "Safari",
      osLabel: "iOS",
      deviceType: "mobile",
      summary: "Safari on iOS",
    });

    expect(getInitials("Aarav Sharma")).toBe("AS");
    expect(getInitials("Meera")).toBe("ME");

    expect(evaluatePasswordPolicy("short", "short").allMet).toBe(false);
    expect(evaluatePasswordPolicy("            ", "            ").allMet).toBe(false);
    expect(
      evaluatePasswordPolicy("Property25SecurePass", "Property25SecurePass").allMet
    ).toBe(true);
    expect(getVerificationStatusMeta("PENDING_REVIEW").tone).toBe("warning");
  });

  it("tracks unsaved changes, discards cleanly, saves profile via PUT /api/account/profile, and submits business review", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "PENDING_REVIEW" }), {
          status: 200,
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ProfileEditor
        account={{
          fullName: "Rohan Verma",
          email: "rohan@example.test",
          phone: "+919876543210",
          status: "ACTIVE",
          emailVerifiedAt: "2026-10-01T08:00:00.000Z",
          phoneVerifiedAt: "2026-10-02T08:00:00.000Z",
          createdAt: "2026-09-15T08:00:00.000Z",
          lastLoginAt: "2026-12-15T08:00:00.000Z",
          roleAssignments: [{ role: "BUILDER", status: "ACTIVE" }],
          profile: { accountType: "BUILDER", preferredCity: "Pune" },
          ownerProfile: null,
          brokerProfile: null,
          builderProfile: {
            companyName: "Skyline Realty",
            authorizedRepresentative: "Rohan Verma",
            companyEmail: "desk@skyline.test",
            contactPhone: "+919876543210",
            registeredBusinessName: "Skyline Realty LLP",
            operatingCities: ["Pune", "Mumbai"],
            reraRegistrationNo: "P52100001234",
          },
          businessVerification: [{ type: "BUILDER", status: "NOT_SUBMITTED" }],
        }}
      />
    );

    // Builder verification reset honesty notice is visible
    expect(
      screen.getByText(/resets builder verification status/i)
    ).toBeInTheDocument();
    // Masked phone displayed honestly
    expect(screen.getAllByText("+91 ••••• ••210").length).toBeGreaterThan(0);

    const saveBtn = screen.getByRole("button", { name: /Save changes/i });
    expect(saveBtn).toBeDisabled();

    const cityInput = screen.getByLabelText(/Preferred city/i);
    fireEvent.change(cityInput, { target: { value: "Bengaluru" } });
    expect(screen.getByText(/Unsaved changes/i)).toBeInTheDocument();
    expect(saveBtn).toBeEnabled();

    // Discard restores cleanly
    fireEvent.click(screen.getByRole("button", { name: /^Discard$/i }));
    expect(cityInput).toHaveValue("Pune");
    expect(saveBtn).toBeDisabled();

    // Edit again and save
    fireEvent.change(cityInput, { target: { value: "Bengaluru" } });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Your personal profile has been updated/i)
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/account/profile",
      expect.objectContaining({ method: "PUT" })
    );

    // Submit business verification
    fireEvent.click(
      screen.getByRole("button", { name: /Submit for business review/i })
    );
    await waitFor(() => {
      expect(
        screen.getByText(/Your business profile has been submitted for review/i)
      ).toBeInTheDocument();
    });
  });

  it("handles password change, privacy data summary inspection, and AlertDialog confirmation before account deactivation", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            privacy: {
              emailVerified: true,
              phoneMasked: "+91 ••••• ••210",
              phoneVerified: true,
              status: "ACTIVE",
              accountType: "BUYER",
              activeRoles: ["BUYER"],
              createdAt: "2026-09-01T00:00:00.000Z",
              lastLoginAt: "2026-12-15T00:00:00.000Z",
              termsAcceptedAt: "2026-09-01T00:00:00.000Z",
              preferences: {
                emailEnquiries: true,
                emailSavedSearches: true,
                productUpdates: false,
                securityAlerts: true,
              },
              dataFootprint: {
                activeSessions: 2,
                savedProperties: 5,
                savedSearches: 3,
                submittedEnquiries: 4,
                ownedProperties: 0,
                consentRecords: 2,
              },
              privacyPolicyNote:
                "Your personal contact records are never sold to third-party telemarketers.",
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, signInRequired: true }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "DEACTIVATED",
            message: "Your account has been deactivated.",
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AccountSettings
        email="meera@example.test"
        preferences={{
          emailEnquiries: true,
          emailSavedSearches: true,
          productUpdates: false,
          securityAlerts: true,
        }}
        accountMeta={{
          accountType: "BUYER",
          emailVerified: true,
          phone: "+919876543210",
          phoneVerified: true,
          isAdmin: false,
        }}
      />
    );

    // Inspect privacy summary
    fireEvent.click(
      screen.getByRole("button", { name: /Inspect my data summary/i })
    );
    await waitFor(() => {
      expect(
        screen.getByText(/never sold to third-party telemarketers/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByText("5 / 3")).toBeInTheDocument();

    // Update password with checklist validation
    fireEvent.change(screen.getByLabelText(/^Current password/i), {
      target: { value: "OldPassword12345" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 12 characters"), {
      target: { value: "BrandNewPassphrase2026" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter your new password"), {
      target: { value: "BrandNewPassphrase2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Update password/i }));

    await waitFor(() => {
      expect(screen.getByRole("link", { name: /Sign in again/i })).toHaveAttribute(
        "href",
        "/login"
      );
    });

    // Deactivation requires explicit AlertDialog confirmation
    const deactivatePasswordInputs = screen.getAllByPlaceholderText(
      "Enter your current password"
    );
    const deactivateInput = deactivatePasswordInputs[deactivatePasswordInputs.length - 1]!;
    fireEvent.change(deactivateInput, { target: { value: "BrandNewPassphrase2026" } });
    fireEvent.click(
      screen.getByLabelText(/all active sessions will end immediately/i)
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Deactivate my account/i })
    );

    expect(
      screen.getByText(/Deactivate your Property25 account\?/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Yes, deactivate account/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Your account has been deactivated\./i)
      ).toBeInTheDocument();
    });
  });

  it("displays administrator self-deactivation lockout guard honestly when isAdmin=true", () => {
    render(
      <AccountSettings
        email="admin@example.test"
        preferences={null}
        accountMeta={{ accountType: "BUYER", isAdmin: true }}
      />
    );

    expect(
      screen.getByText(/Admin and Super Admin accounts cannot self-deactivate/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Deactivate my account/i })
    ).not.toBeInTheDocument();
  });

  it("renders parsed devices in SessionManager and confirms revocation via AlertDialog", async () => {
    const mockSessions = [
      {
        id: "sess-current",
        activeRole: "BUYER",
        persistent: true,
        createdAt: "2026-12-10T09:00:00.000Z",
        lastSeenAt: "2026-12-15T09:00:00.000Z",
        expiresAt: "2027-01-10T09:00:00.000Z",
        userAgent:
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36",
        current: true,
      },
      {
        id: "sess-mobile",
        activeRole: "OWNER",
        persistent: false,
        createdAt: "2026-12-12T09:00:00.000Z",
        lastSeenAt: "2026-12-14T18:00:00.000Z",
        expiresAt: "2026-12-20T09:00:00.000Z",
        userAgent:
          "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Version/18.1 Mobile/15E148 Safari/604.1",
        current: false,
      },
    ];

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sessions: mockSessions }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, currentSessionRevoked: false }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sessions: [mockSessions[0]] }), {
          status: 200,
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<SessionManager />);

    await waitFor(() => {
      expect(screen.getByText(/This device · Chrome on macOS/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Safari on iOS")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Sign out other devices \(1\)/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^End session$/i }));
    expect(screen.getByText(/End this active session\?/i)).toBeInTheDocument();

    // Confirm inside AlertDialog
    const confirmButtons = screen.getAllByRole("button", { name: /^End session$/i });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]!);

    await waitFor(() => {
      expect(
        screen.getByText(/The selected session has been signed out/i)
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/account/sessions/sess-mobile",
      expect.objectContaining({ method: "DELETE" })
    );
  });

  it("renders NotificationPreferencesConsole with accessible switches and saves updates", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          data: {
            emailEnquiries: true,
            emailSavedSearches: false,
            productUpdates: false,
            securityAlerts: true,
            inAppProperties: true,
            emailProperties: true,
            smsProperties: false,
            whatsappProperties: false,
            inAppEnquiriesLeads: true,
            smsEnquiriesLeads: false,
            whatsappEnquiriesLeads: false,
            inAppSiteVisits: true,
            emailSiteVisits: true,
            smsSiteVisits: false,
            whatsappSiteVisits: false,
            inAppFollowUps: true,
            emailFollowUps: true,
            smsFollowUps: false,
            whatsappFollowUps: false,
            inAppSavedSearches: true,
            smsSavedSearches: false,
            whatsappSavedSearches: false,
            inAppSupport: true,
            emailSupport: true,
            inAppAgency: true,
            emailAgency: true,
            digestFrequency: "WEEKLY",
            quietHoursEnabled: true,
            quietHoursStart: "22:00",
            quietHoursEnd: "08:00",
            timezone: "Asia/Kolkata",
            preferredLocale: "en-IN",
            marketingOptIn: false,
          },
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <NotificationPreferencesConsole
        initialPreferences={{
          emailEnquiries: true,
          emailSavedSearches: true,
          productUpdates: false,
          securityAlerts: true,
          inAppProperties: true,
          emailProperties: true,
          smsProperties: false,
          whatsappProperties: false,
          inAppEnquiriesLeads: true,
          smsEnquiriesLeads: false,
          whatsappEnquiriesLeads: false,
          inAppSiteVisits: true,
          emailSiteVisits: true,
          smsSiteVisits: false,
          whatsappSiteVisits: false,
          inAppFollowUps: true,
          emailFollowUps: true,
          smsFollowUps: false,
          whatsappFollowUps: false,
          inAppSavedSearches: true,
          smsSavedSearches: false,
          whatsappSavedSearches: false,
          inAppSupport: true,
          emailSupport: true,
          inAppAgency: true,
          emailAgency: true,
          digestFrequency: "DAILY",
          quietHoursEnabled: false,
          quietHoursStart: "22:00",
          quietHoursEnd: "08:00",
          timezone: "Asia/Kolkata",
          preferredLocale: "en-IN",
          marketingOptIn: false,
        }}
        cmsConfig={DEFAULT_NOTIFICATIONS_CMS_CONFIG}
      />
    );

    const switchEl = screen.getByRole("switch", {
      name: "Property Listing Activity SMS",
    });
    fireEvent.click(switchEl);
    expect(screen.getByText(/Unsaved changes/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Save Notification Preferences/i })
    );
    await waitFor(() => {
      expect(
        screen.getByText(
          /Your notification & communication preferences have been saved/i
        )
      ).toBeInTheDocument();
    });
  });

  it("renders RecoveryConfirmation on forgot-password and actionable RecoveryErrorState on missing reset token", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          success: true,
          deliveryAvailable: true,
          message:
            "If an eligible account exists for this email, reset instructions will be sent.",
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(
      <AuthFlowForm
        mode="forgot-password"
        title="Reset password"
        summary="Enter your account email to receive reset instructions."
      />
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: "customer@example.test" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Send reset instructions/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Check your email for reset instructions/i)
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: /Return to sign in/i })
    ).toHaveAttribute("href", "/login");
    unmount();

    // Missing token on reset-password renders actionable RecoveryErrorState
    render(
      <AuthFlowForm
        mode="reset-password"
        title="Choose a new password"
        summary="Create a strong new password for your Property25 account."
      />
    );
    expect(
      screen.getByText(/Reset link is missing or incomplete/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Request a new reset link/i })
    ).toHaveAttribute("href", "/forgot-password");
    expect(
      screen.getByRole("link", { name: /Contact support/i })
    ).toHaveAttribute("href", "/contact");
  });
});
