import * as React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LaunchWaitlistGate } from "@/components/auth/launch-waitlist-gate";
import { isPublicLaunchMode, isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";
import type { EarlyAccessCampaignConfig } from "@/lib/config/early-access";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

const sampleConfig: EarlyAccessCampaignConfig = {
  enabled: true,
  campaignEnabled: true,
  displayDelayMs: 2_000,
  repeatFrequencyDays: 0,
  headline: "Hazaaron rupaye kharch kiye, phir bhi genuine property leads nahi mili?",
  offerPrice: 25,
  ctaText: "Unlock ₹25 Offer",
  campaignId: "property25-early-access-once-test",
  startsAt: null,
  endsAt: null,
};

describe("Unlocked marketplace defaults & one-time Early Access popup", () => {
  const savedEnv = {
    PUBLIC_WAITLIST_MODE: process.env.PUBLIC_WAITLIST_MODE,
    PUBLIC_LAUNCH_MODE: process.env.PUBLIC_LAUNCH_MODE,
    NEXT_PUBLIC_PUBLIC_LAUNCH_MODE: process.env.NEXT_PUBLIC_PUBLIC_LAUNCH_MODE,
    TEST_PUBLIC_LAUNCH_MODE: process.env.TEST_PUBLIC_LAUNCH_MODE,
  };

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 })));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it("keeps the marketplace unlocked by default across production/staging/dev when lock env flags are unset", () => {
    delete process.env.PUBLIC_WAITLIST_MODE;
    delete process.env.PUBLIC_LAUNCH_MODE;
    delete process.env.NEXT_PUBLIC_PUBLIC_LAUNCH_MODE;
    delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VITEST", "");

    expect(isPublicWaitlistMode()).toBe(false);
    expect(isPublicLaunchMode()).toBe(false);
    expect(rejectPublicWrite(null)).toBeNull();
  });

  it("shows the Early Access popup exactly once and never repeats after dismissal or reload", async () => {
    vi.useFakeTimers();

    const { unmount } = render(
      <LaunchWaitlistGate enabled={true} config={sampleConfig} cityOptions={["Bengaluru", "Pune"]} />
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // First appearance after displayDelayMs
    await act(async () => {
      vi.advanceTimersByTime(2_100);
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Unlock ₹25 Offer/i)).toBeInTheDocument();

    // Dismiss the popup via Maybe Later
    fireEvent.click(screen.getByRole("button", { name: "Maybe Later" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Advancing 60 seconds (12x the old 5s loop) must NEVER re-open the popup
    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Remounting (simulating page reload / route navigation) must NEVER re-open the popup
    unmount();
    render(
      <LaunchWaitlistGate enabled={true} config={sampleConfig} cityOptions={["Bengaluru", "Pune"]} />
    );
    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
