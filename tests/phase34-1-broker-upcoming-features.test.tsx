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
import {
  buildBrokerNavigationSections,
  resolveActiveBrokerNavId,
  resolveBrokerBreadcrumbs,
} from "@/components/broker/broker-navigation-config";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import { BrokerUpcomingFeaturesDirectory } from "@/components/broker/broker-upcoming-features-directory";
import {
  BROKER_FUTURE_FEATURE_REGISTRY,
  getAvailableRegisteredFeatures,
  getComingSoonFeatures,
  getFeatureAvailability,
  getFeatureCapabilities,
  getFeatureDefinition,
  getNavigationLockedFeatures,
  getPartiallyImplementedFeatures,
  getUpcomingFeatures,
  isFeatureAvailable,
  isFeatureComingSoon,
} from "@/lib/broker/broker-feature-registry";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/broker",
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

describe("Bonus Phase 34.1 — Centralized Broker Feature Registry", () => {
  it("registers all 25 proposed Broker OS features with honest availability classifications and zero duplicates", () => {
    expect(BROKER_FUTURE_FEATURE_REGISTRY).toHaveLength(25);

    const ids = new Set(BROKER_FUTURE_FEATURE_REGISTRY.map((f) => f.id));
    expect(ids.size).toBe(25);

    const available = getAvailableRegisteredFeatures();
    const partial = getPartiallyImplementedFeatures();
    const comingSoon = getComingSoonFeatures();

    expect(available.map((f) => f.id)).toEqual(["team-management"]);
    expect(partial).toHaveLength(6);
    expect(comingSoon).toHaveLength(18);
    expect(available.length + partial.length + comingSoon.length).toBe(25);

    // Helpers
    expect(getFeatureAvailability("team-management")).toBe("AVAILABLE");
    expect(isFeatureAvailable("team-management")).toBe(true);
    expect(isFeatureComingSoon("smart-property-matching")).toBe(true);
    expect(isFeatureAvailable("ai-broker-assistant")).toBe(false);
    expect(getFeatureCapabilities("ai-voice-calling-agent").length).toBeGreaterThanOrEqual(4);

    // Navigation locked items match strictly COMING_SOON unavailable features (zero live routes locked)
    const navLocked = getNavigationLockedFeatures();
    expect(navLocked).toHaveLength(18);
    for (const feature of navLocked) {
      expect(feature.availability).toBe("COMING_SOON");
      expect(feature.existingRoute).toBeUndefined();
    }

    // Partially implemented features MUST preserve their real working routes
    for (const feature of partial) {
      expect(feature.existingRoute).toMatch(/^\/dashboard\/broker/);
      expect(feature.existingCapabilitiesSummary).toBeTruthy();
      expect(feature.showInNavigation).toBe(false);
    }

    // Zero fake launch dates or waitlist promises anywhere in registry metadata
    for (const feature of BROKER_FUTURE_FEATURE_REGISTRY) {
      const combined = `${feature.name} ${feature.description} ${feature.plannedCapabilities.join(" ")}`.toLowerCase();
      expect(combined).not.toContain("launching next week");
      expect(combined).not.toContain("join waitlist");
      expect(combined).not.toContain("upgrade to unlock");
    }
  });

  it("integrates collapsible groups & locked items into broker navigation without duplicating or locking live routes", () => {
    const sections = buildBrokerNavigationSections({
      unreadNotifications: 2,
      brokerAgency: {
        id: "ag-1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: "OWNER",
      },
      canPost: true,
      whatsappInboxEnabled: false,
    });

    const allItems = sections.flatMap((s) => s.items);
    const ids = new Set(allItems.map((i) => i.id));
    expect(ids.size).toBe(allItems.length);

    // Existing operational routes remain live and unlocked
    const liveHrefs = allItems.filter((i) => i.href).map((i) => i.href);
    expect(liveHrefs).toContain("/dashboard/broker");
    expect(liveHrefs).toContain("/dashboard/broker/leads");
    expect(liveHrefs).toContain("/dashboard/broker/properties");
    expect(liveHrefs).toContain("/dashboard/broker/properties/new");
    expect(liveHrefs).toContain("/dashboard/broker/analytics");
    expect(liveHrefs).toContain("/dashboard/broker/payments");
    expect(liveHrefs).toContain("/dashboard/broker/listing-checkout");
    expect(liveHrefs).toContain("/dashboard/broker/agency");
    expect(liveHrefs).toContain("/dashboard/broker/profile");
    expect(liveHrefs).toContain("/dashboard/broker/settings");
    expect(liveHrefs).toContain("/dashboard/broker/upcoming-features");
    // Disabled inbox flag should NOT expose a 404 link
    expect(liveHrefs).not.toContain("/dashboard/broker/inbox");

    // All 18 locked items appear cleanly with zero hrefs
    const lockedItems = allItems.filter((i) => i.lockedFeatureId);
    expect(lockedItems).toHaveLength(18);
    for (const item of lockedItems) {
      expect(item.href).toBeUndefined();
    }

    // Active route & breadcrumb resolution remain 100% intact
    expect(resolveActiveBrokerNavId("/dashboard/broker/upcoming-features", sections)).toBe(
      "upcoming-features"
    );
    expect(resolveActiveBrokerNavId("/dashboard/broker/leads/lead-1", sections)).toBe(
      "leads"
    );
    expect(
      resolveBrokerBreadcrumbs("/dashboard/broker/upcoming-features").map((c) => c.label)
    ).toEqual(["Broker Workspace", "Upcoming Features"]);
  });
});

describe("Bonus Phase 34.1 — Locked Sidebar Interactions, Dialog Preservation & Directory", () => {
  beforeEach(() => {
    mockPush.mockReset();
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("expands secondary groups, opens feature-specific Coming Soon dialog without API calls or route navigation, and preserves unsaved workspace state", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    function StatefulWorkspace() {
      const [note, setNote] = React.useState("");
      return (
        <BrokerDashboardShell
          fullName="Meera Kapoor"
          email="meera@apexrealty.in"
          emailVerified={true}
          roles={["BROKER", "AGENCY_ADMIN"]}
          activeRole="AGENCY_ADMIN"
          canPost={true}
          brokerAgency={{
            id: "ag-1",
            name: "Apex Realty Partners",
            status: "VERIFIED",
            role: "OWNER",
          }}
          isAdmin={false}
          unreadNotifications={3}
          initialPathname="/dashboard/broker"
        >
          <label htmlFor="unsaved-draft">Unsaved Draft Note</label>
          <input
            id="unsaved-draft"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </BrokerDashboardShell>
      );
    }

    render(<StatefulWorkspace />);

    // Enter unsaved form state in the underlying workspace
    const draftInput = screen.getByLabelText("Unsaved Draft Note");
    fireEvent.change(draftInput, { target: { value: "Follow up on DLF Phase 5" } });

    // AI & Automation group starts collapsed by default
    const aiGroupToggle = screen.getByRole("button", { name: /AI & Automation/i });
    expect(aiGroupToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(aiGroupToggle);
    expect(aiGroupToggle).toHaveAttribute("aria-expanded", "true");

    // Click locked AI Broker Assistant button
    const aiBtn = screen.getByRole("button", {
      name: /AI Assistant — Coming soon/i,
    });
    expect(aiBtn).not.toBeDisabled();
    fireEvent.click(aiBtn);

    const dialog = await screen.findByTestId("broker-coming-soon-dialog");
    expect(within(dialog).getByText("AI Broker Assistant")).toBeInTheDocument();
    expect(
      within(dialog).getByText(getFeatureDefinition("ai-broker-assistant").description)
    ).toBeInTheDocument();
    expect(within(dialog).getByText("What you will be able to do")).toBeInTheDocument();
    expect(within(dialog).getByText(/currently in development/i)).toBeInTheDocument();
    expect(within(dialog).getByText("Explore upcoming features")).toBeInTheDocument();
    expect(within(dialog).queryByText(/Notify Me/i)).not.toBeInTheDocument();

    // Zero network requests & zero route navigation triggered
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    // Dismiss via Got it and verify unsaved workspace input is preserved intact
    fireEvent.click(within(dialog).getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("broker-coming-soon-dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByLabelText("Unsaved Draft Note")).toHaveValue(
      "Follow up on DLF Phase 5"
    );
  });

  it("opens Coming Soon dialog from collapsed sidebar icon rail without expanding the sidebar", async () => {
    render(
      <BrokerDashboardShell
        fullName="Meera Kapoor"
        email="meera@apexrealty.in"
        emailVerified={true}
        roles={["BROKER"]}
        activeRole="BROKER"
        canPost={true}
        brokerAgency={null}
        isAdmin={false}
        unreadNotifications={0}
        initialCollapsed={true}
        initialPathname="/dashboard/broker"
      >
        <div>Overview</div>
      </BrokerDashboardShell>
    );

    const shell = document.querySelector("[data-broker-shell='true']");
    expect(shell).toHaveAttribute("data-sidebar-collapsed", "true");

    const matchingBtn = screen.getByRole("button", {
      name: /Smart Matching — Coming soon/i,
    });
    fireEvent.click(matchingBtn);

    const dialog = await screen.findByTestId("broker-coming-soon-dialog");
    expect(within(dialog).getByText("Smart Property Matching")).toBeInTheDocument();
    // Sidebar must stay collapsed
    expect(shell).toHaveAttribute("data-sidebar-collapsed", "true");
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("supports searching locked upcoming features in Cmd+K without navigating to broken routes", async () => {
    render(
      <BrokerDashboardShell
        fullName="Meera Kapoor"
        email="meera@apexrealty.in"
        emailVerified={true}
        roles={["BROKER"]}
        activeRole="BROKER"
        canPost={true}
        brokerAgency={null}
        isAdmin={false}
        unreadNotifications={0}
      >
        <div>Workspace</div>
      </BrokerDashboardShell>
    );

    fireEvent.keyDown(window, { key: "k", metaKey: true });
    const searchInput = await screen.findByPlaceholderText(
      /Jump to broker pages or quick actions/i
    );
    fireEvent.change(searchInput, { target: { value: "Voice" } });
    expect(screen.getByText("AI Voice Agent")).toBeInTheDocument();

    fireEvent.keyDown(searchInput, { key: "Enter" });
    const dialog = await screen.findByTestId("broker-coming-soon-dialog");
    expect(within(dialog).getByText("AI Voice Calling Agent")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("renders the Upcoming Features Directory with category filtering, search, partial-feature honesty, and shared Coming Soon dialog", async () => {
    render(<BrokerUpcomingFeaturesDirectory />);

    expect(screen.getByText("What's coming to Property25")).toBeInTheDocument();
    expect(getUpcomingFeatures().length).toBe(24);

    // Filter to Live + Enhancements (6 partially implemented modules)
    fireEvent.click(
      screen.getByRole("button", { name: /Live \+ Enhancements \(6\)/i })
    );
    expect(screen.getByText("Calendar & Reminders")).toBeInTheDocument();
    expect(screen.queryByText("AI Voice Calling Agent")).not.toBeInTheDocument();

    // Open a partially implemented feature modal and verify live workspace notice + link
    const calendarCard = screen
      .getByText("Calendar & Reminders")
      .closest("article");
    expect(calendarCard).toBeTruthy();
    fireEvent.click(
      within(calendarCard!).getByRole("button", { name: /Learn more/i })
    );

    const dialog = await screen.findByTestId("broker-coming-soon-dialog");
    expect(within(dialog).getByText("Live today in your workspace")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("link", { name: /Open Leads & Sales Calendar/i })
    ).toHaveAttribute("href", "/dashboard/broker/leads");
    // Directory already open — hideExploreDirectoryLink hides duplicate Explore link
    expect(
      within(dialog).queryByText("Explore upcoming features")
    ).not.toBeInTheDocument();
  });
});
