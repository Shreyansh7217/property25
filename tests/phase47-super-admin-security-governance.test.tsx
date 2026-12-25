import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import {
  AdminGlobalSettingsConsole,
  type AdminGlobalSettingsData,
} from "@/components/admin/admin-global-settings-console";
import {
  AdminSecurityCenterConsole,
  type AdminSecurityCenterData,
} from "@/components/admin/admin-security-center-console";
import { AuditLogConsole } from "@/components/admin/audit-log-console";
import {
  SensitiveGovernanceConfirmDialog,
  parseUserAgentSummary,
  redactSensitiveAuditFields,
} from "@/components/admin/security-governance-primitives";
import { hasPermission, resolveActorPermissions, type AuthorizationActor } from "@/lib/auth/rbac";
import { AuthorizationError, assertPermission, assertRole } from "@/lib/auth/session";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/security",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

function makeActor(
  roles: AuthorizationActor["roles"],
  isAuthenticated = true,
  organizations: AuthorizationActor["organizations"] = []
): AuthorizationActor {
  return {
    userId: isAuthenticated ? `usr_${roles[0]?.toLowerCase()}` : null,
    roles,
    organizations,
    isAuthenticated,
    activeRole: roles[0] ?? null,
  };
}

const SAMPLE_SECURITY_DATA: AdminSecurityCenterData = {
  actorRoles: ["SUPER_ADMIN"],
  canManageRoles: true,
  canViewAuditLogs: true,
  canManageSystemSettings: true,
  mfaOptInEnabled: false,
  databaseConnected: true,
  staffAccounts: [
    {
      id: "usr_sa_01",
      fullName: "Arjun Deshmukh",
      email: "superadmin@property25.in",
      status: "ACTIVE",
      roles: ["SUPER_ADMIN"],
      emailVerified: true,
      activeSessionCount: 2,
      lastLoginAt: "2026-12-17T06:15:00.000Z",
      createdAt: "2026-10-01T08:00:00.000Z",
    },
    {
      id: "usr_mod_02",
      fullName: "Kavita Kulkarni",
      email: "moderator@property25.in",
      status: "ACTIVE",
      roles: ["MODERATOR"],
      emailVerified: true,
      activeSessionCount: 1,
      lastLoginAt: "2026-12-16T14:20:00.000Z",
      createdAt: "2026-11-05T10:00:00.000Z",
    },
  ],
  activeAdminSessions: [
    {
      id: "sess_01",
      userId: "usr_sa_01",
      userName: "Arjun Deshmukh",
      userEmail: "superadmin@property25.in",
      activeRole: "SUPER_ADMIN",
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      createdAt: "2026-12-16T08:00:00.000Z",
      lastSeenAt: "2026-12-17T06:15:00.000Z",
      expiresAt: "2026-12-23T08:00:00.000Z",
    },
  ],
  recentSecurityEvents: [
    {
      id: "aud_sec_1",
      action: "admin.user.role.assign",
      entityType: "User",
      entityId: "usr_mod_02",
      actorName: "Arjun Deshmukh",
      createdAt: "2026-12-16T10:00:00.000Z",
    },
  ],
};

const SAMPLE_SETTINGS_DATA: AdminGlobalSettingsData = {
  brandName: "Property25",
  publicAppUrl: "https://property25-new-476a7f.vercel.app",
  postingSummary: {
    maxImages: 15,
    maxVideos: 2,
    maxFloorPlans: 4,
    maxBrochures: 2,
    moderationRequired: true,
    reReviewOnPublishedEdit: true,
    allowedPurposes: ["BUY", "RENT", "LEASE"],
    allowedRoles: ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER"],
  },
  mediaSummary: {
    maxImageSizeMb: 8,
    maxVideoSizeMb: 50,
    maxDocSizeMb: 10,
    orphanRetentionDays: 30,
    storageModeLabel: "Cloudinary Signed Cloud Storage",
    storageAvailable: true,
  },
  integrations: [
    {
      id: "postgresql",
      category: "Primary Database",
      name: "PostgreSQL (Prisma ORM)",
      status: "CONFIGURED",
      environment: "production",
      details: "DATABASE_URL configured server-side.",
      manageHref: "/admin/system/performance",
      manageLabel: "System Health",
    },
    {
      id: "razorpay",
      category: "Payment Gateway",
      name: "Razorpay Checkout & Webhooks",
      status: "NOT_CONFIGURED",
      environment: "test",
      details: "Awaiting live keys and webhook secret.",
      manageHref: "/admin/payments",
      manageLabel: "Payment Operations",
    },
  ],
};

describe("Phase 47 — Mandatory RBAC Access-Control Matrix & Platform Governance", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. Server-Side RBAC Access-Control Matrix & Cross-Dashboard Isolation", () => {
    it("enforces strict role separation across Guest, Buyer, Owner, Broker, Moderator, Support, Admin, and Super Admin", () => {
      const guest = makeActor(["GUEST"], false);
      const buyer = makeActor(["BUYER"]);
      const owner = makeActor(["OWNER"]);
      const broker = makeActor(["BROKER"]);
      const moderator = makeActor(["MODERATOR"]);
      const support = makeActor(["SUPPORT_STAFF"]);
      const opsAdmin = makeActor(["ADMIN"]);
      const superAdmin = makeActor(["SUPER_ADMIN"]);

      // Public Visitor (Guest)
      expect(() => assertPermission(guest, "property:read_public")).not.toThrow();
      expect(() => assertPermission(guest, "enquiry:create")).not.toThrow();
      expect(() => assertPermission(guest, "admin:access_dashboard")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(guest, "property:create_draft")).toThrow(
        AuthorizationError
      );

      // Registered Customer (Buyer)
      expect(hasPermission(buyer, "property:save")).toBe(true);
      expect(hasPermission(buyer, "enquiry:read_own")).toBe(true);
      expect(() => assertPermission(buyer, "admin:access_dashboard")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(buyer, "admin:manage_roles")).toThrow(
        AuthorizationError
      );

      // Property Owner
      expect(hasPermission(owner, "property:create_draft")).toBe(true);
      expect(hasPermission(owner, "property:publish_own")).toBe(true);
      expect(hasPermission(owner, "property:manage_org_inventory")).toBe(false);
      expect(() => assertPermission(owner, "admin:view_audit_logs")).toThrow(
        AuthorizationError
      );

      // Broker
      expect(hasPermission(broker, "property:publish_own")).toBe(true);
      expect(hasPermission(broker, "site_visit:manage")).toBe(true);
      expect(() => assertPermission(broker, "admin:manage_roles")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(broker, "admin:manage_system_settings")).toThrow(
        AuthorizationError
      );

      // Restricted Staff: Moderator
      expect(hasPermission(moderator, "property:moderate")).toBe(true);
      expect(hasPermission(moderator, "moderation:review_queue")).toBe(true);
      expect(() => assertPermission(moderator, "support:access_tickets")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(moderator, "admin:manage_roles")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(moderator, "admin:view_audit_logs")).toThrow(
        AuthorizationError
      );

      // Restricted Staff: Support Staff
      expect(hasPermission(support, "support:access_tickets")).toBe(true);
      expect(() => assertPermission(support, "property:moderate")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(support, "admin:manage_system_settings")).toThrow(
        AuthorizationError
      );

      // Operations Admin (strictly separated from Super Admin)
      expect(hasPermission(opsAdmin, "admin:access_dashboard")).toBe(true);
      expect(hasPermission(opsAdmin, "admin:view_users")).toBe(true);
      expect(hasPermission(opsAdmin, "admin:suspend_users")).toBe(true);
      expect(() => assertPermission(opsAdmin, "admin:manage_roles")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(opsAdmin, "admin:manage_system_settings")).toThrow(
        AuthorizationError
      );
      expect(() => assertPermission(opsAdmin, "admin:view_audit_logs")).toThrow(
        AuthorizationError
      );

      // Super Admin
      expect(resolveActorPermissions(superAdmin).size).toBe(31);
      expect(() => assertPermission(superAdmin, "admin:manage_roles")).not.toThrow();
      expect(() => assertPermission(superAdmin, "admin:manage_system_settings")).not.toThrow();
      expect(() => assertPermission(superAdmin, "admin:view_audit_logs")).not.toThrow();
      expect(() => assertRole(buyer, ["SUPER_ADMIN"])).toThrow(AuthorizationError);
    });

    it("enforces organization-level scope isolation so unrelated org IDs never inherit agency permissions", () => {
      const orgAgent = makeActor(["BROKER"], true, [
        { organizationId: "org_alpha", role: "OWNER", isActive: true },
      ]);

      expect(hasPermission(orgAgent, "property:manage_org_inventory", "org_alpha")).toBe(true);
      expect(hasPermission(orgAgent, "organization:manage_billing", "org_alpha")).toBe(true);

      // Unrelated organization MUST be denied
      expect(hasPermission(orgAgent, "property:manage_org_inventory", "org_beta")).toBe(false);
      expect(hasPermission(orgAgent, "organization:manage_billing", "org_beta")).toBe(false);
    });
  });

  describe("2. Secret Redaction & User-Agent Sanitization Utilities", () => {
    it("recursively redacts sensitive credential/token fields while preserving safe audit fields", () => {
      const redacted = redactSensitiveAuditFields({
        status: "ACTIVE",
        passwordHash: "scrypt$secret",
        tokenHash: "hmac_digest_123",
        nested: {
          razorpayWebhookSecret: "whsec_live_123",
          apiKey: "rzp_live_key",
          recoveryCodes: ["AAAA-BBBB"],
          city: "Gurugram",
        },
      }) as Record<string, unknown>;

      expect(redacted.status).toBe("ACTIVE");
      expect(redacted.passwordHash).toBe("[REDACTED]");
      expect(redacted.tokenHash).toBe("[REDACTED]");
      const nested = redacted.nested as Record<string, unknown>;
      expect(nested.razorpayWebhookSecret).toBe("[REDACTED]");
      expect(nested.apiKey).toBe("[REDACTED]");
      expect(nested.recoveryCodes).toBe("[REDACTED]");
      expect(nested.city).toBe("Gurugram");
    });

    it("parses browser and OS summary safely from user-agent without fabricating location", () => {
      expect(
        parseUserAgentSummary(
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36"
        )
      ).toBe("Google Chrome · macOS");
      expect(parseUserAgentSummary(null)).toBe("Not recorded");
    });
  });

  describe("3. Security Center Console, Staff Effective Access & RBAC Permission Matrix UI", () => {
    it("renders honest Security Overview, Staff Directory drawer, authoritative RBAC Matrix, and Active Sessions", () => {
      render(<AdminSecurityCenterConsole data={SAMPLE_SECURITY_DATA} initialTab="OVERVIEW" />);

      expect(screen.getByTestId("admin-security-center")).toBeInTheDocument();
      expect(screen.getByText("Not Enforced")).toBeInTheDocument();
      expect(screen.getByText("admin.user.role.assign")).toBeInTheDocument();

      // Switch to Admin Staff tab & open Effective Access drawer
      fireEvent.click(screen.getByRole("tab", { name: /Admin Staff \(2\)/i }));
      expect(screen.getByText("Kavita Kulkarni")).toBeInTheDocument();

      const accessButtons = screen.getAllByRole("button", { name: /Effective Access/i });
      fireEvent.click(accessButtons[1]!);
      expect(screen.getByTestId("staff-effective-access-drawer")).toBeInTheDocument();
      expect(screen.getByText("moderation:review_queue")).toBeInTheDocument();

      // Switch to Roles & Permission Matrix tab
      fireEvent.click(screen.getByRole("tab", { name: /Roles & Permission Matrix/i }));
      expect(screen.getByText(/Super Admin Permissions \(31 \/ 31\)/i)).toBeInTheDocument();

      // Select Property Moderator and verify exact 3/31 count from server RBAC
      fireEvent.click(screen.getByRole("button", { name: /Property Moderator/i }));
      expect(screen.getByText(/Property Moderator Permissions \(3 \/ 31\)/i)).toBeInTheDocument();

      // Switch to Active Admin Sessions tab
      fireEvent.click(screen.getByRole("tab", { name: /Active Admin Sessions \(1\)/i }));
      expect(screen.getByText("Google Chrome · macOS")).toBeInTheDocument();
    });
  });

  describe("4. Global Platform Settings, Integrations Center, Audit Log Redaction & Confirmation Dialogs", () => {
    it("navigates Global Settings categories and displays honest Integration readiness states", () => {
      render(<AdminGlobalSettingsConsole data={SAMPLE_SETTINGS_DATA} initialSection="GENERAL" />);

      expect(screen.getByTestId("admin-global-settings")).toBeInTheDocument();
      expect(screen.getByText("Property25")).toBeInTheDocument();

      // Registration & Access section
      fireEvent.click(screen.getByRole("button", { name: /Registration & Access/i }));
      expect(
        screen.getByText(/SUPER_ADMIN, ADMIN, MODERATOR, SUPPORT_STAFF cannot be requested/i)
      ).toBeInTheDocument();

      // Integrations Center section
      fireEvent.click(screen.getByRole("button", { name: /Integrations Center/i }));
      expect(screen.getByText("PostgreSQL (Prisma ORM)")).toBeInTheDocument();
      expect(screen.getByText("Razorpay Checkout & Webhooks")).toBeInTheDocument();
      expect(screen.getByText("Configured")).toBeInTheDocument();
      expect(screen.getByText("Not Configured")).toBeInTheDocument();

      // Maintenance & Backups honestly locked
      fireEvent.click(screen.getByRole("button", { name: /Maintenance & Backups/i }));
      expect(screen.getByText("Public Maintenance Mode Toggle")).toBeInTheDocument();
      expect(screen.getByTestId("locked-security-governance-card")).toBeInTheDocument();
    });

    it("redacts sensitive fields in AuditLogConsole detail drawer and supports SensitiveGovernanceConfirmDialog & AdminAccessNotice", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: "aud_redact_1",
                actorId: "usr_sa_01",
                action: "admin.user.role.assign",
                entityType: "User",
                entityId: "usr_mod_02",
                previousState: { role: "BUYER", tokenHash: "SENSITIVE_SECRET_TOKEN" },
                nextState: { role: "MODERATOR", passwordHash: "SENSITIVE_HASH" },
                ipAddress: "127.0.0.1",
                userAgent: "Vitest",
                createdAt: "2026-12-17T06:00:00.000Z",
                actor: { id: "usr_sa_01", fullName: "Arjun Deshmukh", email: "sa@property25.in" },
              },
            ],
            total: 1,
            page: 1,
          }),
          { status: 200 }
        )
      );

      render(<AuditLogConsole />);
      expect(await screen.findByText("admin.user.role.assign")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /Inspect Change/i }));
      const drawer = await screen.findByTestId("audit-detail-drawer");
      expect(drawer).toBeInTheDocument();
      expect(drawer.textContent).not.toContain("SENSITIVE_SECRET_TOKEN");
      expect(drawer.textContent).not.toContain("SENSITIVE_HASH");
      expect(drawer.textContent).toContain("[REDACTED]");

      // Verify SensitiveGovernanceConfirmDialog & AdminAccessNotice
      const onConfirm = vi.fn();
      render(
        <div>
          <SensitiveGovernanceConfirmDialog
            open={true}
            onOpenChange={vi.fn()}
            title="Confirm Role Change?"
            description="Reviews administrative role transition."
            currentValue="BUYER"
            proposedValue="MODERATOR"
            affectedScope="Target user gains moderation queue access."
            onConfirm={onConfirm}
          />
          <AdminAccessNotice area="Security Center" />
        </div>
      );

      expect(screen.getByText("Security Center requires an administrator session")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: /Confirm Change/i }));
      await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    });
  });
});
