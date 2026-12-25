// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import {
  buildOwnerNavigationSections,
  resolveActiveOwnerNavId,
} from "@/components/owner/owner-navigation-config";
import {
  canRoleDiscoverOwnerFutureFeature,
  getOwnerFeaturesByStatus,
  getOwnerFutureCategoryMeta,
  getOwnerFutureFeatureById,
  getOwnerFutureFeatureCounts,
  getOwnerFutureFeaturesByCategory,
  getOwnerLockedNavigationFeatures,
  isOwnerFeatureAvailable,
  isOwnerFeatureComingSoon,
  isOwnerFeaturePartial,
  OWNER_FUTURE_CATEGORIES,
  OWNER_FUTURE_FEATURE_REGISTRY,
  OWNER_UPCOMING_SUPPORTING_MESSAGE,
} from "@/lib/owner/owner-feature-registry";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/owner",
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

beforeEach(() => {
  mockPush.mockReset();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Bonus Phase 39.1 — Complete 38-Feature Owner Registry Integrity", () => {
  it("registers all 38 proposed owner capabilities across 6 categories with zero duplicates and honest classifications", () => {
    expect(OWNER_FUTURE_CATEGORIES).toHaveLength(6);
    expect(OWNER_FUTURE_FEATURE_REGISTRY).toHaveLength(38);

    const uniqueIds = new Set(OWNER_FUTURE_FEATURE_REGISTRY.map((f) => f.id));
    expect(uniqueIds.size).toBe(38);

    // Exact per-category counts from Section 06
    expect(getOwnerFutureFeaturesByCategory("ai-intelligence")).toHaveLength(6);
    expect(getOwnerFutureFeaturesByCategory("rental-management")).toHaveLength(7);
    expect(getOwnerFutureFeaturesByCategory("property-operations")).toHaveLength(6);
    expect(getOwnerFutureFeaturesByCategory("documents-marketing")).toHaveLength(6);
    expect(getOwnerFutureFeaturesByCategory("communication-automation")).toHaveLength(7);
    expect(getOwnerFutureFeaturesByCategory("portfolio-finance")).toHaveLength(6);

    // Exact status classification honesty
    const counts = getOwnerFutureFeatureCounts();
    expect(counts).toEqual({
      total: 38,
      available: 0,
      comingSoon: 30,
      partial: 8,
      restricted: 0,
      lockedInSidebar: 38,
    });

    expect(getOwnerLockedNavigationFeatures()).toHaveLength(38);
    expect(getOwnerFeaturesByStatus("coming-soon")).toHaveLength(30);
    expect(getOwnerFeaturesByStatus("partial")).toHaveLength(8);
    expect(isOwnerFeatureComingSoon("ai-property-valuation")).toBe(true);
    expect(isOwnerFeaturePartial("whatsapp-business-automation")).toBe(true);
    expect(isOwnerFeatureAvailable("tenant-management")).toBe(false);

    // Every single registry entry must have non-empty copy, capabilities, valid category, and ZERO fake launch/waitlist promises
    for (const feature of OWNER_FUTURE_FEATURE_REGISTRY) {
      expect(feature.name.length).toBeGreaterThan(3);
      expect(feature.description.length).toBeGreaterThan(20);
      expect(feature.plannedCapabilities.length).toBeGreaterThanOrEqual(3);
      expect(getOwnerFutureCategoryMeta(feature.category).id).toBe(feature.category);

      const text = `${feature.name} ${feature.description} ${feature.plannedCapabilities.join(" ")}`.toLowerCase();
      expect(text).not.toMatch(/notify me|join waitlist|launching next|free forever|guaranteed return/);

      if (feature.status === "partial") {
        expect(feature.existingRoute).toMatch(/^\/dashboard\/owner/);
        expect(feature.existingCapabilitiesSummary).toBeTruthy();
      } else {
        expect(feature.existingRoute).toBeUndefined();
      }
    }
  });

  it("enforces role-based isolation so owner future features are scoped strictly to OWNER/SUPER_ADMIN and never mutate operational navigation", () => {
    const sample = getOwnerFutureFeatureById("tenant-management");
    expect(canRoleDiscoverOwnerFutureFeature(sample, ["OWNER"])).toBe(true);
    expect(canRoleDiscoverOwnerFutureFeature(sample, ["SUPER_ADMIN"])).toBe(true);
    expect(canRoleDiscoverOwnerFutureFeature(sample, ["BUYER"])).toBe(false);
    expect(canRoleDiscoverOwnerFutureFeature(sample, ["BROKER"])).toBe(false);

    // Operational owner routes stay intact and unlocked
    const sections = buildOwnerNavigationSections({
      canPost: true,
      unreadNotifications: 1,
    });
    const hrefs = sections.flatMap((s) => s.items.map((i) => i.href));
    expect(hrefs).toContain("/dashboard/owner");
    expect(hrefs).toContain("/dashboard/owner/properties");
    expect(hrefs).toContain("/dashboard/owner/enquiries");
    expect(hrefs).toContain("/dashboard/owner/analytics");
    expect(hrefs).toContain("/dashboard/owner/payments");
    expect(hrefs).toContain("/dashboard/owner/tools");
    expect(hrefs).not.toContain("/dashboard/broker");
    expect(resolveActiveOwnerNavId(sections, "/dashboard/owner/analytics")).toBe("owner-analytics");
  });
});

describe("Bonus Phase 39.1 — Collapsible Sidebar, Coming Soon Dialog, Collapsed Rail & Sheet", () => {
  it("renders all 6 future categories collapsed by default, opens feature-specific Coming Soon dialog without API calls or navigation, and preserves workspace state", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    function StatefulOwnerWorkspace() {
      const [draftNote, setDraftNote] = React.useState("");
      return (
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
          <label htmlFor="owner-draft-note">Owner Workspace Note</label>
          <input
            id="owner-draft-note"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
          />
        </OwnerDashboardShell>
      );
    }

    render(<StatefulOwnerWorkspace />);

    // Enter unsaved workspace text
    fireEvent.change(screen.getByLabelText("Owner Workspace Note"), {
      target: { value: "Verify Indiranagar tenant checklist" },
    });

    // Section heading present (and does NOT collide with Broker's "Upcoming Capabilities")
    expect(screen.getByText("Explore Upcoming Tools")).toBeTruthy();
    expect(screen.queryByText("Upcoming Capabilities")).toBeNull();

    // All 6 categories start collapsed by default
    for (const cat of OWNER_FUTURE_CATEGORIES) {
      const toggle = screen.getByRole("button", { name: new RegExp(cat.name, "i") });
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
    }

    // Expand AI & Intelligence and open AI Property Valuation
    const aiToggle = screen.getByRole("button", { name: /AI & Intelligence/i });
    fireEvent.click(aiToggle);
    expect(aiToggle.getAttribute("aria-expanded")).toBe("true");

    const valuationBtn = screen.getByRole("button", {
      name: "AI Property Valuation — Coming soon",
    });
    expect(valuationBtn).not.toBeDisabled();
    fireEvent.click(valuationBtn);

    const dialog = await screen.findByTestId("owner-coming-soon-dialog");
    expect(within(dialog).getByText("AI Property Valuation")).toBeTruthy();
    expect(
      within(dialog).getByText(
        getOwnerFutureFeatureById("ai-property-valuation").description
      )
    ).toBeTruthy();
    expect(within(dialog).getByText("Comparable property analysis")).toBeTruthy();
    expect(within(dialog).getByText(OWNER_UPCOMING_SUPPORTING_MESSAGE)).toBeTruthy();
    expect(within(dialog).queryByText(/Notify Me/i)).toBeNull();

    // Zero network requests and zero route navigation
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    // Dismiss via Got it -> dialog closes and workspace state remains untouched
    fireEvent.click(within(dialog).getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("owner-coming-soon-dialog")).toBeNull();
    });
    expect(
      (screen.getByLabelText("Owner Workspace Note") as HTMLInputElement).value
    ).toBe("Verify Indiranagar tenant checklist");
  });

  it("validates every single one of the 38 locked features opens its own accurate Coming Soon dialog (including live workspace links for partial features)", async () => {
    render(
      <OwnerDashboardShell
        fullName="Aarav Mehta"
        email="aarav@example.com"
        emailVerified={true}
        roles={["OWNER"]}
        activeRole="OWNER"
        canPost={true}
        isAdmin={false}
        unreadNotifications={0}
        initialExpandedFutureCategories={OWNER_FUTURE_CATEGORIES.map((c) => c.id)}
      >
        <div>Owner Workspace</div>
      </OwnerDashboardShell>
    );

    for (const feature of OWNER_FUTURE_FEATURE_REGISTRY) {
      const trigger = screen.getByRole("button", {
        name: `${feature.name} — Coming soon`,
      });
      fireEvent.click(trigger);

      const dialog = await screen.findByTestId("owner-coming-soon-dialog");
      expect(within(dialog).getByText(feature.name)).toBeTruthy();
      expect(within(dialog).getByText(feature.description)).toBeTruthy();
      expect(within(dialog).getByText(feature.plannedCapabilities[0]!)).toBeTruthy();

      if (feature.status === "partial" && feature.existingRoute) {
        expect(within(dialog).getByText("Available today in your workspace")).toBeTruthy();
        const liveLink = within(dialog).getByRole("link", {
          name: new RegExp(feature.existingRouteLabel ?? "Open", "i"),
        });
        expect(liveLink.getAttribute("href")).toBe(feature.existingRoute);
      }

      fireEvent.click(within(dialog).getByRole("button", { name: "Got it" }));
      await waitFor(() => {
        expect(screen.queryByTestId("owner-coming-soon-dialog")).toBeNull();
      });
    }
  }, 45_000);

  it("opens Coming Soon dialog from collapsed desktop sidebar popover without expanding the sidebar", async () => {
    render(
      <OwnerDashboardShell
        fullName="Aarav Mehta"
        email="aarav@example.com"
        emailVerified={true}
        roles={["OWNER"]}
        activeRole="OWNER"
        canPost={true}
        isAdmin={false}
        unreadNotifications={0}
        initialCollapsed={true}
      >
        <div>Collapsed Owner Workspace</div>
      </OwnerDashboardShell>
    );

    const shell = document.querySelector("[data-owner-shell='true']");
    expect(shell?.getAttribute("data-sidebar-collapsed")).toBe("true");

    // Click Rental Management category icon on collapsed rail
    const rentalRailBtn = screen.getByRole("button", {
      name: /Rental Management — 7 upcoming tools/i,
    });
    fireEvent.click(rentalRailBtn);

    // Click Tenant Management inside the right-side popover
    const tenantBtn = await screen.findByRole("button", {
      name: "Tenant Management — Coming soon",
    });
    fireEvent.click(tenantBtn);

    const dialog = await screen.findByTestId("owner-coming-soon-dialog");
    expect(within(dialog).getByText("Tenant Management")).toBeTruthy();
    // Sidebar must stay collapsed
    expect(shell?.getAttribute("data-sidebar-collapsed")).toBe("true");
  });

  it("hides owner future tools when roles do not include OWNER/SUPER_ADMIN and opens compact Upcoming Tools Sheet cleanly", async () => {
    const { rerender } = render(
      <OwnerDashboardShell
        fullName="Guest Buyer"
        email="buyer@example.com"
        emailVerified={true}
        roles={["BUYER"]}
        activeRole="BUYER"
        canPost={false}
        isAdmin={false}
        unreadNotifications={0}
      >
        <div>Restricted View</div>
      </OwnerDashboardShell>
    );

    expect(screen.queryByTestId("owner-upcoming-tools-section")).toBeNull();

    // Re-render as OWNER and test compact Discovery Sheet
    rerender(
      <OwnerDashboardShell
        fullName="Aarav Mehta"
        email="aarav@example.com"
        emailVerified={true}
        roles={["OWNER"]}
        activeRole="OWNER"
        canPost={true}
        isAdmin={false}
        unreadNotifications={0}
      >
        <div>Owner View</div>
      </OwnerDashboardShell>
    );

    fireEvent.click(screen.getByRole("button", { name: /Browse all upcoming tools/i }));
    const sheet = await screen.findByTestId("owner-upcoming-tools-sheet");
    expect(within(sheet).getByText("Explore upcoming owner tools")).toBeTruthy();
    expect(within(sheet).getByText(/38 Planned Owner Tools/i)).toBeTruthy();

    fireEvent.change(within(sheet).getByLabelText("Search upcoming owner tools"), {
      target: { value: "Document Vault" },
    });
    fireEvent.click(within(sheet).getByRole("button", { name: /Property Document Vault/i }));

    const dialog = await screen.findByTestId("owner-coming-soon-dialog");
    expect(within(dialog).getByText("Property Document Vault")).toBeTruthy();
  });
});
