import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  ADMIN_COMING_SOON_MESSAGE,
  buildAdminActorPermissionContext,
  getSuperAdminCategoryPanels,
  getSuperAdminPanelById,
  getSuperAdminRegistryCounts,
  resolveAdminPanelEffectiveStatus,
  SUPER_ADMIN_ADVANCED_FEATURES,
  SUPER_ADMIN_CATEGORIES,
  SUPER_ADMIN_COMPLETE_REGISTRY,
  SUPER_ADMIN_CORE_PANELS,
} from "@/lib/admin/super-admin-feature-registry";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/components/notifications/global-notification-bell", () => ({
  GlobalNotificationBell: () => <div data-testid="mock-notification-bell" />,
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

describe("Bonus Super Admin Phase — 174-Panel Registry Integrity & Truthfulness", () => {
  it("registers all 76 core panels + 98 enumerated advanced capabilities = 174 definitions across 23 categories", () => {
    expect(SUPER_ADMIN_CORE_PANELS).toHaveLength(76);
    expect(SUPER_ADMIN_ADVANCED_FEATURES).toHaveLength(98);
    expect(SUPER_ADMIN_COMPLETE_REGISTRY).toHaveLength(174);
    expect(SUPER_ADMIN_CATEGORIES).toHaveLength(23);

    const categoryNumbers = SUPER_ADMIN_CATEGORIES.map((c) => c.number);
    expect(categoryNumbers).toEqual(Array.from({ length: 23 }, (_, i) => i + 1));

    const validCategoryIds = new Set(SUPER_ADMIN_CATEGORIES.map((c) => c.id));
    const uniquePanelIds = new Set<string>();
    const uniqueDescriptions = new Set<string>();

    for (const panel of SUPER_ADMIN_COMPLETE_REGISTRY) {
      expect(validCategoryIds.has(panel.category)).toBe(true);
      expect(uniquePanelIds.has(panel.id)).toBe(false);
      uniquePanelIds.add(panel.id);

      expect(panel.name.trim().length).toBeGreaterThan(2);
      expect(panel.description.trim().length).toBeGreaterThan(20);
      expect(uniqueDescriptions.has(panel.description)).toBe(false);
      uniqueDescriptions.add(panel.description);

      expect(panel.plannedCapabilities).toHaveLength(3);
      expect(new Set(panel.plannedCapabilities).size).toBe(3);

      // Truthfulness guard: zero fake release dates or nonfunctional waitlist claims
      const combinedCopy = [
        panel.description,
        ...panel.plannedCapabilities,
        panel.existingCapabilitiesSummary ?? "",
      ].join(" ");
      expect(combinedCopy).not.toMatch(/notify me|join waitlist|launching q[1-4]|coming in 202\d/i);
    }

    expect(ADMIN_COMING_SOON_MESSAGE).toBe(
      "This module is part of the planned Property25 platform expansion and is not available yet."
    );

    // Every category has at least 5 panels
    for (const category of SUPER_ADMIN_CATEGORIES) {
      const panels = getSuperAdminCategoryPanels(category.id);
      expect(panels.length).toBeGreaterThanOrEqual(5);
    }
  });

  it("keeps operational modules unlocked (including Feature Flag Management) and classifies key Section 12 capabilities accurately", () => {
    const counts = getSuperAdminRegistryCounts();
    expect(counts.total).toBe(174);
    expect(counts.coreCount).toBe(76);
    expect(counts.advancedCount).toBe(98);
    expect(counts.categoryCount).toBe(23);
    expect(counts.restricted).toBe(0);
    expect(counts.available + counts.partial + counts.comingSoon).toBe(174);
    expect(counts.available).toBe(48);
    expect(counts.partial).toBe(25);
    expect(counts.comingSoon).toBe(101);

    // Operational Feature Flag Management MUST stay AVAILABLE (never locked!)
    const featureFlags = getSuperAdminPanelById("adv-feature-flag-management");
    expect(featureFlags?.status).toBe("AVAILABLE");
    expect(featureFlags?.existingRoute).toBe("/admin/settings/features");

    // Operational Executive Dashboard & Properties remain AVAILABLE
    expect(getSuperAdminPanelById("core-executive-dashboard")?.status).toBe("AVAILABLE");
    expect(getSuperAdminPanelById("core-all-properties")?.status).toBe("AVAILABLE");
    expect(getSuperAdminPanelById("core-audit-logs")?.status).toBe("AVAILABLE");

    // Key Section 12 planned modules exist with exact tailored copy
    const aiFraud = getSuperAdminPanelById("adv-ai-fraud-detection");
    expect(aiFraud?.status).toBe("COMING_SOON");
    expect(aiFraud?.plannedCapabilities).toContain("Suspicious activity indicators");

    const voiceAgent = getSuperAdminPanelById("adv-automated-voice-calling-agent");
    expect(voiceAgent?.status).toBe("COMING_SOON");

    const leadDist = getSuperAdminPanelById("adv-lead-distribution-engine");
    expect(leadDist?.status).toBe("COMING_SOON");

    const payRecon = getSuperAdminPanelById("adv-payment-reconciliation");
    expect(payRecon?.status).toBe("COMING_SOON");

    const seoCmd = getSuperAdminPanelById("adv-seo-command-center");
    expect(seoCmd?.status).toBe("PARTIAL");
    expect(seoCmd?.existingRoute).toBe("/admin/seo");

    const sysHealth = getSuperAdminPanelById("adv-system-health-monitoring");
    expect(sysHealth?.status).toBe("PARTIAL");
    expect(sysHealth?.existingRoute).toBe("/admin/system/performance");
  });

  it("enforces strict RBAC separation: unauthorized roles resolve to RESTRICTED, never COMING_SOON", () => {
    const moderatorCtx = buildAdminActorPermissionContext({
      roles: ["MODERATOR"],
    });
    const supportCtx = buildAdminActorPermissionContext({
      roles: ["SUPPORT_STAFF"],
    });
    const adminCtx = buildAdminActorPermissionContext({
      roles: ["ADMIN"],
    });

    const modCounts = getSuperAdminRegistryCounts(moderatorCtx);
    const supCounts = getSuperAdminRegistryCounts(supportCtx);
    const adminCounts = getSuperAdminRegistryCounts(adminCtx);

    expect(modCounts.restricted).toBeGreaterThan(100);
    expect(supCounts.restricted).toBeGreaterThan(100);
    expect(adminCounts.restricted).toBeGreaterThan(30);

    // Super-admin-only security, finance & infrastructure panels are RESTRICTED for MODERATOR
    for (const restrictedId of [
      "core-admin-management",
      "core-roles-and-permissions",
      "adv-feature-flag-management",
      "adv-payment-reconciliation",
      "adv-ai-fraud-detection",
      "adv-system-health-monitoring",
    ]) {
      const panel = getSuperAdminPanelById(restrictedId);
      expect(panel).toBeDefined();
      expect(resolveAdminPanelEffectiveStatus(panel!, moderatorCtx)).toBe("RESTRICTED");
      expect(resolveAdminPanelEffectiveStatus(panel!, supportCtx)).toBe("RESTRICTED");
    }

    // MODERATOR retains legitimate moderation access
    expect(
      resolveAdminPanelEffectiveStatus(
        getSuperAdminPanelById("core-pending-properties")!,
        moderatorCtx
      )
    ).toBe("AVAILABLE");

    // SUPPORT_STAFF retains legitimate support ticket access
    expect(
      resolveAdminPanelEffectiveStatus(
        getSuperAdminPanelById("core-support-tickets")!,
        supportCtx
      )
    ).toBe("AVAILABLE");
  });
});

describe("Bonus Super Admin Phase — AdminShell Sidebar, Coming Soon Dialog, Rail Popover & Registry Sheet", () => {
  it("starts all 23-category groups collapsed, opens reusable Coming Soon dialog with zero network/nav side effects, and keeps live routes unlocked", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminFeatureProvider
        initialActiveFeatureKeys={[
          "admin_dashboard_auth",
          "admin_feature_management",
          "admin_property_management",
          "admin_media_library",
          "admin_website_cms",
        ]}
        adminProfile={{
          fullName: "Aarav Mehta",
          email: "superadmin@property25.test",
          roleLabel: "SUPER ADMIN",
          roles: ["SUPER_ADMIN"],
        }}
      >
        <AdminShell title="Executive Dashboard" eyebrow="Platform Overview">
          <div data-testid="preserved-workspace-state">Operational Content Active</div>
        </AdminShell>
      </AdminFeatureProvider>
    );

    // Core Platform & Future Expansion categories start collapsed by default
    const aiToggle = screen.getByTestId("admin-category-toggle-ai-command-center");
    expect(aiToggle).toHaveAttribute("aria-expanded", "false");
    const infraToggle = screen.getByTestId("admin-category-toggle-platform-infrastructure");
    expect(infraToggle).toHaveAttribute("aria-expanded", "false");

    // Expand AI Command Center and click AI Fraud Detection
    fireEvent.click(aiToggle);
    expect(aiToggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(screen.getByTestId("admin-panel-item-adv-ai-fraud-detection"));

    const dialog = await screen.findByTestId("admin-coming-soon-dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent("AI Fraud Detection");
    expect(dialog).toHaveTextContent("12 · AI Command Center");
    expect(dialog).toHaveTextContent("Suspicious activity indicators");
    expect(dialog).toHaveTextContent("Risk review workflows");
    expect(dialog).toHaveTextContent("Human investigation support");
    expect(dialog).toHaveTextContent(ADMIN_COMING_SOON_MESSAGE);
    expect(dialog).not.toHaveTextContent(/Notify Me|Join Waitlist/i);

    // Zero API requests and zero route navigation triggered
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    // Dismiss via Got it button and verify workspace content preserved
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("admin-coming-soon-dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("preserved-workspace-state")).toBeInTheDocument();

    // Expand Platform Infrastructure: Feature Flag Management is LIVE link, System Health Monitoring is PARTIAL dialog
    fireEvent.click(infraToggle);
    const featureFlagLink = screen.getByTestId("admin-panel-item-adv-feature-flag-management");
    expect(featureFlagLink.tagName).toBe("A");
    expect(featureFlagLink).toHaveAttribute("href", "/admin/settings/features");

    fireEvent.click(screen.getByTestId("admin-panel-item-adv-system-health-monitoring"));
    const healthDialog = await screen.findByTestId("admin-coming-soon-dialog");
    expect(healthDialog).toHaveTextContent("System Health Monitoring");
    expect(healthDialog).toHaveTextContent("Available today in your workspace");
    const liveHealthLink = screen.getByRole("link", { name: /Open Performance Monitor/i });
    expect(liveHealthLink).toHaveAttribute("href", "/admin/system/performance");

    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("admin-coming-soon-dialog")).not.toBeInTheDocument();
    });
  });

  it("supports collapsed desktop rail Popover, searchable Registry Sheet, and Command Center (Ctrl+K) discovery", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    }));

    render(
      <AdminFeatureProvider
        initialActiveFeatureKeys={["admin_dashboard_auth"]}
        adminProfile={{
          fullName: "Aarav Mehta",
          email: "superadmin@property25.test",
          roleLabel: "SUPER ADMIN",
          roles: ["SUPER_ADMIN"],
        }}
      >
        <AdminShell title="Executive Dashboard" eyebrow="Platform Overview">
          <div>Workspace</div>
        </AdminShell>
      </AdminFeatureProvider>
    );

    // 1. Open Registry Sheet, search "Voice Calling", click result -> Coming Soon Dialog
    fireEvent.click(screen.getByTestId("open-admin-registry-sheet"));
    const sheet = await screen.findByTestId("admin-feature-registry-sheet");
    expect(sheet).toBeInTheDocument();
    expect(sheet).toHaveTextContent("174 Modules");

    const sheetSearch = screen.getByLabelText(
      "Search Super Admin panels and capabilities"
    );
    fireEvent.change(sheetSearch, { target: { value: "Voice Calling" } });
    const voiceBtn = await screen.findByRole("button", {
      name: /Automated Voice Calling Agent/i,
    });
    fireEvent.click(voiceBtn);

    const voiceDialog = await screen.findByTestId("admin-coming-soon-dialog");
    expect(voiceDialog).toHaveTextContent("Automated Voice Calling Agent");
    expect(voiceDialog).toHaveTextContent("14 · Communication Center");
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("admin-coming-soon-dialog")).not.toBeInTheDocument();
    });

    // 2. Collapse desktop sidebar -> open AI rail popover -> click AI Fraud Detection without expanding sidebar
    const aside = screen.getByLabelText("Desktop admin sidebar");
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(aside).toHaveClass("w-20");

    fireEvent.click(screen.getByTestId("admin-rail-category-ai-command-center"));
    const popover = await screen.findByTestId("admin-rail-popover-ai-command-center");
    expect(popover).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("admin-rail-panel-adv-ai-fraud-detection"));
    const railDialog = await screen.findByTestId("admin-coming-soon-dialog");
    expect(railDialog).toHaveTextContent("AI Fraud Detection");
    expect(aside).toHaveClass("w-20"); // Sidebar stays collapsed!
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => {
      expect(screen.queryByTestId("admin-coming-soon-dialog")).not.toBeInTheDocument();
    });

    // 3. Command Center (Ctrl+K) search finds planned module and opens Coming Soon dialog without router.push
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const cmdInput = await screen.findByLabelText(
      /Search admin navigation, properties, enquiries, locations, or CMS pages/i
    );
    fireEvent.change(cmdInput, { target: { value: "Payment Reconciliation" } });

    const plannedOption = await screen.findByRole("option", {
      name: /Payment Reconciliation/i,
    });
    fireEvent.click(plannedOption);

    const reconDialog = await screen.findByTestId("admin-coming-soon-dialog");
    expect(reconDialog).toHaveTextContent("Payment Reconciliation");
    expect(reconDialog).toHaveTextContent("16 · Financial Operations");
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("hides restricted Administration & Infrastructure categories from MODERATOR role in sidebar and Registry Sheet", async () => {
    render(
      <AdminFeatureProvider
        initialActiveFeatureKeys={["admin_dashboard_auth"]}
        adminProfile={{
          fullName: "Meera Nair",
          email: "moderator@property25.test",
          roleLabel: "MODERATOR",
          roles: ["MODERATOR"],
        }}
      >
        <AdminShell title="Moderation Queue" eyebrow="Property Moderation">
          <div>Moderation Workspace</div>
        </AdminShell>
      </AdminFeatureProvider>
    );

    // Administration & Security, Financial Ops, Infrastructure are completely hidden for MODERATOR
    expect(
      screen.queryByTestId("admin-sidebar-administration-security")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("admin-category-toggle-financial-operations")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("admin-category-toggle-platform-infrastructure")
    ).not.toBeInTheDocument();

    // Legitimate Property Management & AI Command Center moderation groups remain visible
    expect(
      screen.getByTestId("admin-category-toggle-property-management")
    ).toBeInTheDocument();

    // Registry Sheet omits restricted modules
    fireEvent.click(screen.getByTestId("open-admin-registry-sheet"));
    const sheet = await screen.findByTestId("admin-feature-registry-sheet");
    expect(sheet).not.toHaveTextContent("Payment Reconciliation");
    expect(sheet).not.toHaveTextContent("Admin Management");
  });
});
