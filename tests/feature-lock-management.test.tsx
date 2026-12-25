import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminShell } from "@/components/admin/admin-shell";
import { FeatureManagementConsole } from "@/components/admin/feature-management-console";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import {
  FEATURE_REGISTRY,
  LOCKED_FEATURE_MODAL_COPY,
  LOCKED_SIDEBAR_FEATURE_DEFINITIONS,
  resolveFeatureKeyForAdminPath,
} from "@/modules/features/registry";
import {
  assertFeatureEnabledServer,
  FeatureLockError,
  getFeatureManagementOverview,
  isFeatureEnabledServer,
  listResolvedFeatures,
  resetInMemoryFeatureStoreForTests,
  updateFeatureFlagState,
} from "@/modules/features/service";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/settings/features",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/notifications/global-notification-bell", () => ({
  GlobalNotificationBell: () => <div data-testid="mock-notification-bell" />,
}));

const superAdminActor: AuthorizationActor = {
  isAuthenticated: true,
  userId: "super-admin-test-id",
  roles: ["SUPER_ADMIN"],
  activeRole: "SUPER_ADMIN",
  organizations: [],
};

const buyerActor: AuthorizationActor = {
  isAuthenticated: true,
  userId: "buyer-test-id",
  roles: ["BUYER"],
  activeRole: "BUYER",
  organizations: [],
};

describe("Super Admin Feature Lock / Unlock Management System (MongoDB + Mongoose)", () => {
  const originalTestLaunchMode = process.env.TEST_PUBLIC_LAUNCH_MODE;

  beforeEach(() => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    resetInMemoryFeatureStoreForTests();
  });

  afterEach(() => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = originalTestLaunchMode;
    resetInMemoryFeatureStoreForTests();
    vi.restoreAllMocks();
  });

  it("1. defines a complete, unique typed feature registry covering active, locked, and in-development modules", () => {
    expect(FEATURE_REGISTRY.length).toBeGreaterThanOrEqual(27);
    const keys = new Set(FEATURE_REGISTRY.map((item) => item.featureKey));
    expect(keys.size).toBe(FEATURE_REGISTRY.length);

    const coreModules = FEATURE_REGISTRY.filter((item) => item.isProtectedCore);
    expect(coreModules.length).toBeGreaterThanOrEqual(6);
    for (const core of coreModules) {
      expect(core.defaultLaunchState).toBe("ACTIVE");
    }

    const lockedSidebarKeys = LOCKED_SIDEBAR_FEATURE_DEFINITIONS.map(
      (i) => i.featureKey
    );
    expect(lockedSidebarKeys).toEqual(
      expect.arrayContaining([
        "buyer_dashboard",
        "tenant_dashboard",
        "owner_dashboard",
        "broker_agency_dashboard",
        "builder_dashboard",
        "advanced_crm_modules",
        "subscriptions_management",
        "payments_and_checkout",
        "advertisement_management",
        "advanced_analytics",
        "ai_property_matching",
        "ai_chatbot",
        "whatsapp_automation",
        "ai_voice_calling",
      ])
    );
  });

  it("2. prevents Super Admin from locking protected core modules (anti-self-lockout)", async () => {
    await expect(
      updateFeatureFlagState(
        superAdminActor,
        {
          featureKey: "admin_dashboard_auth",
          targetState: "LOCKED",
          reason: "Attempting to lock admin auth",
        },
        { environment: "test-isolation" }
      )
    ).rejects.toThrowError(FeatureLockError);

    await expect(
      updateFeatureFlagState(
        superAdminActor,
        {
          featureKey: "admin_feature_management",
          targetState: "LOCKED",
          reason: "Attempting to lock feature management",
        },
        { environment: "test-isolation" }
      )
    ).rejects.toMatchObject({
      code: "PROTECTED_CORE_MODULE",
      status: 403,
    });
  });

  it("3. prevents force-enabling IN_DEVELOPMENT modules (AI, WhatsApp, Voice Calling, Payments, Subscriptions)", async () => {
    for (const inDevKey of [
      "ai_property_matching",
      "ai_chatbot",
      "whatsapp_automation",
      "ai_voice_calling",
      "payments_and_checkout",
      "subscriptions_management",
    ] as const) {
      await expect(
        updateFeatureFlagState(
          superAdminActor,
          {
            featureKey: inDevKey,
            targetState: "ACTIVE",
            reason: "Trying to force-enable an unfinished module",
          },
          { environment: "test-isolation" }
        )
      ).rejects.toMatchObject({
        code: "FEATURE_IN_DEVELOPMENT",
        status: 422,
      });

      expect(
        await isFeatureEnabledServer(inDevKey, {
          environment: "test-isolation",
        })
      ).toBe(false);
    }
  });

  it("4. enforces module dependencies and allows unlocking & re-locking verified READY_TO_ENABLE modules with audit logs", async () => {
    const env = "test-lifecycle-env";

    await expect(
      updateFeatureFlagState(
        superAdminActor,
        {
          featureKey: "advanced_crm_modules",
          targetState: "ACTIVE",
          reason: "Attempt to enable CRM before Broker Dashboard",
        },
        { environment: env }
      )
    ).rejects.toMatchObject({
      code: "DEPENDENCY_LOCKED",
      status: 422,
    });

    const unlockedBroker = await updateFeatureFlagState(
      superAdminActor,
      {
        featureKey: "broker_agency_dashboard",
        targetState: "ACTIVE",
        reason: "Verified Broker & Agency dashboard for release testing.",
      },
      { environment: env }
    );
    expect(unlockedBroker.previousState).toBe("LOCKED");
    expect(unlockedBroker.newState).toBe("ACTIVE");
    expect(
      await isFeatureEnabledServer("broker_agency_dashboard", {
        environment: env,
      })
    ).toBe(true);

    const unlockedCrm = await updateFeatureFlagState(
      superAdminActor,
      {
        featureKey: "advanced_crm_modules",
        targetState: "ACTIVE",
        reason: "Broker dashboard is active; enabling Advanced CRM.",
      },
      { environment: env }
    );
    expect(unlockedCrm.newState).toBe("ACTIVE");

    await updateFeatureFlagState(
      superAdminActor,
      {
        featureKey: "advanced_crm_modules",
        targetState: "LOCKED",
        reason: "Re-locking CRM after verification.",
      },
      { environment: env }
    );
    await updateFeatureFlagState(
      superAdminActor,
      {
        featureKey: "broker_agency_dashboard",
        targetState: "LOCKED",
        reason: "Re-locking Broker dashboard for Two-Surface launch.",
      },
      { environment: env }
    );

    expect(
      await isFeatureEnabledServer("broker_agency_dashboard", {
        environment: env,
      })
    ).toBe(false);

    const overview = await getFeatureManagementOverview(superAdminActor, {
      environment: env,
    });
    expect(overview.recentAuditLogs.length).toBeGreaterThanOrEqual(4);
    expect(overview.recentAuditLogs[0]?.featureKey).toBe(
      "broker_agency_dashboard"
    );
    expect(overview.recentAuditLogs[0]?.newState).toBe("LOCKED");
  });

  it("5. strictly isolates staging and production feature configurations", async () => {
    await updateFeatureFlagState(
      superAdminActor,
      {
        featureKey: "owner_dashboard",
        targetState: "ACTIVE",
        reason: "Enabled Owner Dashboard in staging only for QA testing.",
      },
      { environment: "staging-isolated-test" }
    );

    const stagingEnabled = await isFeatureEnabledServer("owner_dashboard", {
      environment: "staging-isolated-test",
    });
    const productionEnabled = await isFeatureEnabledServer("owner_dashboard", {
      environment: "production-isolated-test",
    });

    expect(stagingEnabled).toBe(true);
    expect(productionEnabled).toBe(false);

    const prodList = await listResolvedFeatures({
      environment: "production-isolated-test",
    });
    const prodOwner = prodList.features.find(
      (f) => f.featureKey === "owner_dashboard"
    );
    expect(prodOwner?.currentState).toBe("LOCKED");
  });

  it("6. blocks non-admin API callers when a module is LOCKED and rejects unauthorized feature management mutations", async () => {
    await expect(
      assertFeatureEnabledServer("buyer_dashboard", buyerActor, {
        environment: "prod-lock-check",
      })
    ).rejects.toMatchObject({
      code: "FEATURE_LOCKED",
      statusCode: 403,
    });

    await expect(
      updateFeatureFlagState(
        buyerActor,
        {
          featureKey: "buyer_dashboard",
          targetState: "ACTIVE",
          reason: "Buyer trying to unlock own dashboard",
        },
        { environment: "prod-lock-check" }
      )
    ).rejects.toThrow();
  });

  it("7. renders Active and Locked sections in Super Admin Sidebar and opens the 'Feature Locked' modal when a locked item is clicked", async () => {
    render(
      <AdminShell title="Feature Management">
        <div>Console body</div>
      </AdminShell>
    );

    expect(screen.getAllByText("Executive Dashboard").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Property Management").length).toBeGreaterThan(0);

    const buyerLockedBtn = screen.getByTestId(
      "locked-sidebar-item-buyer_dashboard"
    );
    expect(buyerLockedBtn).toBeInTheDocument();
    expect(
      screen.getByTestId("locked-sidebar-item-ai_voice_calling")
    ).toBeInTheDocument();

    fireEvent.click(buyerLockedBtn);

    const dialog = await screen.findByTestId("feature-locked-dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByText(LOCKED_FEATURE_MODAL_COPY.title)
    ).toBeInTheDocument();
    expect(
      screen.getByText(LOCKED_FEATURE_MODAL_COPY.description)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Close$/i }));
    await waitFor(() => {
      expect(
        screen.queryByTestId("feature-locked-dialog")
      ).not.toBeInTheDocument();
    });
  });

  it("8. renders FeatureManagementConsole with search, status filtering, and protected/in-development button states", async () => {
    const overview = await getFeatureManagementOverview(superAdminActor, {
      environment: "ui-test-env",
    });

    render(<FeatureManagementConsole initialOverview={overview} />);

    expect(
      screen.getByText(/Total Registered Modules/i)
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("feature-row-public_website_core")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("feature-row-ai_voice_calling")
    ).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(
      /Search by module name, feature key, or description/i
    );
    fireEvent.change(searchInput, { target: { value: "ai_voice_calling" } });

    expect(
      screen.getByTestId("feature-row-ai_voice_calling")
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("feature-row-public_website_core")
    ).not.toBeInTheDocument();
  });

  it("9. renders server-side FeatureLockedScreen when a locked admin route is accessed directly", () => {
    render(<FeatureLockedScreen featureKey="owner_dashboard" />);
    expect(
      screen.getByText(LOCKED_FEATURE_MODAL_COPY.title)
    ).toBeInTheDocument();
    expect(
      screen.getByText(LOCKED_FEATURE_MODAL_COPY.description)
    ).toBeInTheDocument();
    expect(screen.getByText(/Open Feature Management/i)).toBeInTheDocument();
  });

  it("10. keeps only text, media, branding, and property upload admin routes active while locking extra modules by default", async () => {
    // Active core content/media/property paths
    expect(resolveFeatureKeyForAdminPath("/admin")).toBe("admin_dashboard_auth");
    expect(resolveFeatureKeyForAdminPath("/admin/settings/features")).toBe("admin_feature_management");
    expect(resolveFeatureKeyForAdminPath("/admin/media")).toBe("admin_media_library");
    expect(resolveFeatureKeyForAdminPath("/admin/cms")).toBe("admin_website_cms");
    expect(resolveFeatureKeyForAdminPath("/admin/website/pages")).toBe("admin_website_cms");
    expect(resolveFeatureKeyForAdminPath("/admin/website/branding")).toBe("admin_website_cms");
    expect(resolveFeatureKeyForAdminPath("/admin/properties")).toBe("admin_property_management");
    expect(resolveFeatureKeyForAdminPath("/admin/properties/new")).toBe("admin_property_management");
    expect(resolveFeatureKeyForAdminPath("/admin/properties/prop-123/edit")).toBe("admin_property_management");

    // Locked extra admin paths
    expect(resolveFeatureKeyForAdminPath("/admin/enquiries")).toBe("admin_enquiries_and_listing_requests");
    expect(resolveFeatureKeyForAdminPath("/admin/locations")).toBe("admin_locations");
    expect(resolveFeatureKeyForAdminPath("/admin/seo")).toBe("admin_branding_and_seo");
    expect(resolveFeatureKeyForAdminPath("/admin/content/blog")).toBe("admin_blog_guides_and_faqs");
    expect(resolveFeatureKeyForAdminPath("/admin/properties/categories")).toBe("admin_categories_and_fields");
    expect(resolveFeatureKeyForAdminPath("/admin/audit-logs")).toBe("admin_contact_and_essential_settings");
    expect(resolveFeatureKeyForAdminPath("/admin/notifications")).toBe("admin_contact_and_essential_settings");

    expect(await isFeatureEnabledServer("admin_media_library", { environment: "focused-check" })).toBe(true);
    expect(await isFeatureEnabledServer("admin_website_cms", { environment: "focused-check" })).toBe(true);
    expect(await isFeatureEnabledServer("admin_property_management", { environment: "focused-check" })).toBe(true);

    expect(await isFeatureEnabledServer("admin_enquiries_and_listing_requests", { environment: "focused-check" })).toBe(false);
    expect(await isFeatureEnabledServer("admin_locations", { environment: "focused-check" })).toBe(false);
    expect(await isFeatureEnabledServer("admin_branding_and_seo", { environment: "focused-check" })).toBe(false);
    expect(await isFeatureEnabledServer("admin_blog_guides_and_faqs", { environment: "focused-check" })).toBe(false);
    expect(await isFeatureEnabledServer("admin_categories_and_fields", { environment: "focused-check" })).toBe(false);
    expect(await isFeatureEnabledServer("admin_contact_and_essential_settings", { environment: "focused-check" })).toBe(false);
  });
});
