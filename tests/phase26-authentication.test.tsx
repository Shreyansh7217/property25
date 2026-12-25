import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccessReviewPage from "@/app/(public)/account/access-review/page";
import RestrictedAccountPage from "@/app/(public)/account/restricted/page";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import {
  maskPhoneNumber,
  PasswordInputField,
  PhoneNumberInput,
} from "@/components/auth/auth-inputs";
import { resolveContextualAuthPrompt } from "@/components/auth/auth-layout";
import { BrokerApplicationForm } from "@/components/auth/broker-application-form";
import { PhoneCompletion } from "@/components/auth/phone-completion";
import { safeRedirectPath } from "@/validations/auth";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth/firebase-client", () => ({
  isFirebaseGoogleConfigured: () => true,
  signInWithFirebaseGooglePopup: vi.fn(),
}));

describe("Phase 26 — Premium Authentication Experience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("masks Indian and international phone destinations cleanly without exposing full numbers", () => {
    expect(maskPhoneNumber("+91 98765 43210")).toBe("+91 ••••• ••210");
    expect(maskPhoneNumber("9876543210")).toBe("+91 ••••• ••210");
    expect(maskPhoneNumber("+447700900123")).toBe("+44 ••••••123");
  });

  it("resolves contextual return-to-intent and session-expired prompts honestly while blocking open redirects", () => {
    expect(
      resolveContextualAuthPrompt({ redirectTo: "/property/lodha-worli" })?.title
    ).toMatch(/Continue to this property listing/i);
    expect(
      resolveContextualAuthPrompt({ redirectTo: "/post-property" })?.description
    ).toMatch(/does not publish or charge automatically/i);
    expect(
      resolveContextualAuthPrompt({ reason: "session_expired" })?.tone
    ).toBe("warning");
    expect(
      resolveContextualAuthPrompt({ context: "offer-25" })?.description
    ).toMatch(/does not charge your account or auto-enroll/i);

    // Unsafe external redirects remain rejected
    expect(safeRedirectPath("https://evil.example/phish", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.example/phish", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/property/sample-home", "/dashboard")).toBe("/property/sample-home");
  });

  it("renders PhoneNumberInput normalization hint and PasswordInputField visibility & length indicator", () => {
    const toggle = vi.fn();
    const { rerender } = render(
      <>
        <PhoneNumberInput value="9876543210" onChange={vi.fn()} required />
        <PasswordInputField
          visible={false}
          onToggleVisible={toggle}
          showMinLengthCue
          value="shortpass"
          onChange={vi.fn()}
        />
      </>
    );

    expect(screen.getByText(/Will normalize to \+91 98765 43210/i)).toBeInTheDocument();
    expect(screen.getByText("9/12+ chars")).toBeInTheDocument();

    const showBtn = screen.getByRole("button", { name: "Show password" });
    expect(showBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(showBtn);
    expect(toggle).toHaveBeenCalledTimes(1);

    rerender(
      <PasswordInputField
        visible={true}
        onToggleVisible={toggle}
        showMinLengthCue
        value="a-strong-12plus-passphrase"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByText("26/12+ chars")).toBeInTheDocument();
  });

  it("enforces clickable legal links on signup, exposes zero Super Admin public role, and renders contextual prompt", () => {
    const prompt = resolveContextualAuthPrompt({ redirectTo: "/post-property" });
    render(
      <AuthFlowForm
        mode="register"
        title="Create your account"
        summary="Join property25"
        initialIntent="LISTER"
        contextualPrompt={prompt}
      />
    );

    expect(screen.getByText(/Continue to Post Property/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms of Use" })).toHaveAttribute(
      "href",
      "/terms-and-conditions"
    );
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privacy-policy"
    );
    // Super Admin is never a publicly selectable role
    expect(screen.queryByRole("radio", { name: /Super Admin|Admin/i })).not.toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
  });

  it("handles OTP send, 6-slot paste, 60-second resend cooldown, invalid error, and change-number reset in PhoneCompletion", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sent: true, expiresIn: 600 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "OTP_INVALID",
            message: "The verification code is incorrect or expired.",
          }),
          { status: 400 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <PhoneCompletion
        name="Rohan Verma"
        email="rohan@example.test"
        initialPhone="+91 98765 43210"
        next="/property/sample-home"
        requireOtp={true}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Send verification code/i }));

    await waitFor(() => {
      expect(screen.getByText("+91 ••••• ••210")).toBeInTheDocument();
    });
    // Cooldown countdown appears immediately
    expect(screen.getByText(/Resend code in 0[01]:/i)).toBeInTheDocument();

    // Paste 6-digit OTP into first slot
    const firstDigit = screen.getByLabelText("Digit 1 of 6");
    fireEvent.paste(firstDigit, {
      clipboardData: { getData: () => "123456" },
    });
    expect(screen.getByLabelText("Digit 6 of 6")).toHaveValue("6");

    // Submit invalid test OTP and verify error alert
    fireEvent.click(screen.getByRole("button", { name: /Verify & continue/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /verification code is incorrect or expired/i
      );
    });

    // Change number cleanly resets OTP state
    fireEvent.click(screen.getByRole("button", { name: /Change number/i }));
    expect(screen.queryByLabelText("Digit 1 of 6")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Send verification code/i })).toBeInTheDocument();
  });

  it("saves Property Viewer mobile number without OTP when requireOtp=false", async () => {
    const fetchMock = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ saved: true }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      value: { ...window.location, assign: assignMock },
      writable: true,
    });

    render(
      <PhoneCompletion
        name="Meera Iyer"
        email="meera@example.test"
        initialPhone="9876543210"
        next="/properties"
        requireOtp={false}
      />
    );

    expect(screen.getByRole("heading", { name: /Add your mobile number/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Save & view properties/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/account/phone/save",
        expect.objectContaining({ method: "POST" })
      );
    });
    expect(assignMock).toHaveBeenCalledWith("/properties");
  });

  it("opens contextual AuthDialog and switches seamlessly between login and signup modes", () => {
    render(
      <AuthDialog
        open={true}
        onOpenChange={vi.fn()}
        initialMode="login"
        context="wishlist"
        redirectTo="/"
        initialIntent="VIEWER"
      />
    );

    expect(screen.getByText(/Sign in to save this property/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Welcome back/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create an account/i }));
    expect(screen.getByRole("heading", { name: /Create your account/i })).toBeInTheDocument();
  });

  it("renders upgraded Account Status pages and BrokerApplicationForm status cards cleanly", () => {
    const { unmount: u1 } = render(<AccessReviewPage />);
    expect(screen.getByRole("heading", { name: /Account access review/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contact support/i })).toHaveAttribute("href", "/support");
    u1();

    const { unmount: u2 } = render(<RestrictedAccountPage />);
    expect(screen.getByRole("heading", { name: /Account access restricted/i })).toBeInTheDocument();
    u2();

    render(<BrokerApplicationForm initialStatus="VERIFIED" />);
    expect(screen.getByRole("link", { name: /Open Broker Dashboard/i })).toHaveAttribute(
      "href",
      "/dashboard/broker"
    );
  });
});
