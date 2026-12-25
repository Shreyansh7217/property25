"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileKey2,
  HardDrive,
  History,
  Lock,
  Settings,
  ShieldCheck,
  Sliders,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  resolveActorPermissions,
  type PermissionCode,
} from "@/lib/auth/rbac";
import { cn } from "@/lib/utils/cn";
import type { PlatformRoleType } from "@/types";

export type GovernanceSubnavSection =
  | "security"
  | "staff"
  | "audit-logs"
  | "settings"
  | "features"
  | "health"
  | "posting"
  | "media-settings";

const GOVERNANCE_SUBNAV_ITEMS: Array<{
  id: GovernanceSubnavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "security", label: "Security Center", href: "/admin/security", icon: ShieldCheck },
  { id: "staff", label: "Staff & Users", href: "/admin/users", icon: Users },
  { id: "audit-logs", label: "Audit Logs", href: "/admin/audit-logs", icon: History },
  { id: "settings", label: "Global Settings", href: "/admin/settings", icon: Settings },
  { id: "features", label: "Feature Flags", href: "/admin/settings/features", icon: Lock },
  { id: "health", label: "System Health", href: "/admin/system/performance", icon: Activity },
  { id: "posting", label: "Listing Policies", href: "/admin/properties/settings", icon: Building2 },
  { id: "media-settings", label: "Media Quotas", href: "/admin/settings/media", icon: HardDrive },
];

export function AdminGovernanceSubnav({
  active,
  rightSlot,
}: {
  active?: GovernanceSubnavSection;
  rightSlot?: React.ReactNode;
}) {
  return (
    <nav
      aria-label="Security, RBAC, audit and platform governance navigation"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-p25-neutral-200 bg-surface px-2.5 py-2 shadow-subtle"
    >
      <div className="flex flex-wrap items-center gap-1">
        {GOVERNANCE_SUBNAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
      {rightSlot ? <div className="flex flex-wrap items-center gap-2">{rightSlot}</div> : null}
    </nav>
  );
}

const GOVERNANCE_STATUS_STYLES: Record<
  string,
  { label: string; dot: string; classes: string }
> = {
  CONFIGURED: {
    label: "Configured",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  HEALTHY: {
    label: "Healthy",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  ACTIVE: {
    label: "Active",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  ENFORCED: {
    label: "Enforced",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  PROTECTED: {
    label: "System Protected",
    dot: "bg-burgundy-700",
    classes: "border-burgundy-200 bg-burgundy-50 text-burgundy-900",
  },
  DEV_CAPTURE: {
    label: "Dev Capture",
    dot: "bg-slate-blue-700",
    classes: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-900",
  },
  READ_ONLY: {
    label: "System-Defined · Read-Only",
    dot: "bg-slate-blue-700",
    classes: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-900",
  },
  NOT_ENFORCED: {
    label: "Optional · Not Enforced",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  NOT_CONFIGURED: {
    label: "Not Configured",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  DEGRADED: {
    label: "Degraded",
    dot: "bg-rose-600",
    classes: "border-rose-200 bg-rose-50 text-rose-900",
  },
  SUSPENDED: {
    label: "Suspended",
    dot: "bg-rose-600",
    classes: "border-rose-200 bg-rose-50 text-rose-900",
  },
  REVOKED: {
    label: "Revoked",
    dot: "bg-rose-600",
    classes: "border-rose-200 bg-rose-50 text-rose-900",
  },
  LOCKED: {
    label: "Locked · Coming Soon",
    dot: "bg-slate-blue-600",
    classes: "border-p25-neutral-200 bg-ivory-100 text-slate-blue-800",
  },
  UNKNOWN: {
    label: "Unknown Status",
    dot: "bg-p25-neutral-500",
    classes: "border-p25-neutral-200 bg-ivory-50 text-p25-neutral-700",
  },
};

export function GovernanceStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = status.toUpperCase();
  const entry = GOVERNANCE_STATUS_STYLES[key] ?? {
    label: status.replaceAll("_", " "),
    dot: "bg-slate-blue-600",
    classes: "border-p25-neutral-200 bg-ivory-50 text-p25-neutral-800",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight",
        entry.classes,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", entry.dot)} aria-hidden="true" />
      <span>{entry.label}</span>
    </span>
  );
}

export function formatGovernanceIstDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  try {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dt);
  } catch {
    return String(value).slice(0, 16);
  }
}

/**
 * Extracts a safe, concise browser/platform label from a persisted User-Agent string
 * without inventing geographic or device fingerprint metadata.
 */
export function parseUserAgentSummary(userAgent: string | null | undefined): string {
  if (!userAgent || !userAgent.trim()) return "Not recorded";
  const ua = userAgent.trim();
  const browser = /Edg\//i.test(ua)
    ? "Microsoft Edge"
    : /Chrome\//i.test(ua) && !/Chromium/i.test(ua)
      ? "Google Chrome"
      : /Firefox\//i.test(ua)
        ? "Mozilla Firefox"
        : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
          ? "Apple Safari"
          : ua.slice(0, 36);
  const os = /Mac OS X|Macintosh/i.test(ua)
    ? "macOS"
    : /Windows/i.test(ua)
      ? "Windows"
      : /Android/i.test(ua)
        ? "Android"
        : /iPhone|iPad/i.test(ua)
          ? "iOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : null;
  return os ? `${browser} · ${os}` : browser;
}

const SENSITIVE_AUDIT_KEY_PATTERN =
  /(password|secret|token|hash|apikey|api_key|credential|cookie|otp|recovery|authorization|signature|privatekey|private_key)/i;

/**
 * Defense-in-depth redactor preventing accidental exposure of sensitive secrets or hashes
 * inside Administrative Audit Event JSON inspection drawers.
 */
export function redactSensitiveAuditFields(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveAuditFields(item, depth + 1));
  }
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_AUDIT_KEY_PATTERN.test(key)) {
        output[key] = "[REDACTED]";
      } else {
        output[key] = redactSensitiveAuditFields(val, depth + 1);
      }
    }
    return output;
  }
  return value;
}

export function SensitiveGovernanceConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  currentValue,
  proposedValue,
  affectedScope,
  confirmLabel = "Confirm Change",
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  currentValue?: string;
  proposedValue?: string;
  affectedScope: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-p25-neutral-200 bg-surface">
        <DialogHeader>
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-burgundy-200 bg-burgundy-50 text-burgundy-700">
            <FileKey2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
            {description}
          </DialogDescription>
        </DialogHeader>

        {currentValue || proposedValue ? (
          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-600">
                Current Value
              </span>
              <p className="mt-1 font-mono font-semibold text-p25-neutral-900">
                {currentValue ?? "—"}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy-700">
                Proposed Value
              </span>
              <p className="mt-1 font-mono font-semibold text-burgundy-800">
                {proposedValue ?? "—"}
              </p>
            </div>
          </div>
        ) : null}

        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Affected Scope &amp; Audit Requirement</p>
              <p className="mt-0.5 text-amber-900">{affectedScope}</p>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            className="bg-burgundy-700 text-white hover:bg-burgundy-800"
            onClick={() => void onConfirm()}
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? "Applying..." : confirmLabel}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Authoritative RBAC Metadata — Effective permissions are ALWAYS resolved directly
 * from `resolveActorPermissions` in `@/lib/auth/rbac` (zero duplicated rules).
 */
export interface PlatformRoleCatalogEntry {
  role: PlatformRoleType;
  label: string;
  tier: "INTERNAL_ADMIN" | "MARKETPLACE_ACCOUNT" | "PUBLIC";
  description: string;
  selfRegistrable: boolean;
}

export const PLATFORM_ROLE_CATALOG: readonly PlatformRoleCatalogEntry[] = [
  {
    role: "SUPER_ADMIN",
    label: "Super Admin",
    tier: "INTERNAL_ADMIN",
    description:
      "Full platform governance, RBAC role assignment, system settings, audit logs, billing governance, and feature locks.",
    selfRegistrable: false,
  },
  {
    role: "ADMIN",
    label: "Operations Admin",
    tier: "INTERNAL_ADMIN",
    description:
      "Operational administration across property moderation, user suspension, business verification, CMS, taxonomy, and support.",
    selfRegistrable: false,
  },
  {
    role: "MODERATOR",
    label: "Property Moderator",
    tier: "INTERNAL_ADMIN",
    description:
      "Scoped listing quality review and moderation queue decisions without access to user roles, billing, or system settings.",
    selfRegistrable: false,
  },
  {
    role: "SUPPORT_STAFF",
    label: "Support Staff",
    tier: "INTERNAL_ADMIN",
    description:
      "Scoped customer support ticket inbox and resolution threads without property moderation or administrative configuration access.",
    selfRegistrable: false,
  },
  {
    role: "BUYER",
    label: "Buyer",
    tier: "MARKETPLACE_ACCOUNT",
    description: "Public discovery, saved properties, enquiries, and site visit requests.",
    selfRegistrable: true,
  },
  {
    role: "TENANT",
    label: "Tenant",
    tier: "MARKETPLACE_ACCOUNT",
    description: "Rental search, saved properties, enquiries, and site visit requests.",
    selfRegistrable: true,
  },
  {
    role: "OWNER",
    label: "Property Owner",
    tier: "MARKETPLACE_ACCOUNT",
    description: "Individual owner listing creation, publishing, buyer enquiries, and site visits.",
    selfRegistrable: true,
  },
  {
    role: "BROKER",
    label: "Broker / Agent",
    tier: "MARKETPLACE_ACCOUNT",
    description:
      "Requires business verification approval before activation; manages own listings, enquiries, and site visits.",
    selfRegistrable: true,
  },
  {
    role: "AGENCY_ADMIN",
    label: "Agency Admin",
    tier: "MARKETPLACE_ACCOUNT",
    description: "Organization-scoped brokerage inventory, lead routing, team members, and billing.",
    selfRegistrable: false,
  },
  {
    role: "BUILDER",
    label: "Builder / Developer",
    tier: "MARKETPLACE_ACCOUNT",
    description:
      "Requires business verification approval; manages real estate projects, towers, units, and organization inventory.",
    selfRegistrable: true,
  },
  {
    role: "BUILDER_STAFF",
    label: "Builder Staff",
    tier: "MARKETPLACE_ACCOUNT",
    description: "Organization-scoped project unit management, draft listings, and buyer enquiries.",
    selfRegistrable: false,
  },
  {
    role: "GUEST",
    label: "Public Visitor (Guest)",
    tier: "PUBLIC",
    description: "Unauthenticated public marketplace browsing and initial enquiry submission.",
    selfRegistrable: false,
  },
];

export interface PermissionGroupDefinition {
  id: string;
  label: string;
  permissions: Array<{
    code: PermissionCode;
    label: string;
    sensitive?: boolean;
  }>;
}

export const RBAC_PERMISSION_GROUPS: readonly PermissionGroupDefinition[] = [
  {
    id: "platform-admin",
    label: "Platform Governance & Security",
    permissions: [
      { code: "admin:access_dashboard", label: "Access Admin Console" },
      { code: "admin:manage_roles", label: "Assign & Revoke Roles", sensitive: true },
      { code: "admin:manage_system_settings", label: "Manage Global System Settings", sensitive: true },
      { code: "admin:view_audit_logs", label: "Inspect Immutable Audit Logs", sensitive: true },
    ],
  },
  {
    id: "users-verification",
    label: "Users & Business Verification",
    permissions: [
      { code: "admin:view_users", label: "View User Directory" },
      { code: "admin:manage_users", label: "Manage User Accounts", sensitive: true },
      { code: "admin:suspend_users", label: "Suspend / Reactivate Accounts", sensitive: true },
      { code: "admin:review_business_verifications", label: "Review Broker/Builder Verifications" },
    ],
  },
  {
    id: "properties-moderation",
    label: "Properties & Listing Moderation",
    permissions: [
      { code: "property:read_public", label: "Read Public Properties" },
      { code: "property:save", label: "Save / Shortlist Properties" },
      { code: "property:create_draft", label: "Create Property Drafts" },
      { code: "property:publish_own", label: "Publish Own Listings" },
      { code: "property:manage_org_inventory", label: "Manage Organization Inventory" },
      { code: "property:moderate", label: "Approve / Reject Listings", sensitive: true },
      { code: "moderation:review_queue", label: "Access Moderation Queue" },
    ],
  },
  {
    id: "projects-orgs",
    label: "Projects & Organizations",
    permissions: [
      { code: "project:create", label: "Create Real Estate Projects" },
      { code: "project:manage_towers_units", label: "Manage Project Towers & Units" },
      { code: "organization:manage_members", label: "Manage Organization Members" },
      { code: "organization:manage_billing", label: "Manage Organization Billing", sensitive: true },
    ],
  },
  {
    id: "crm-visits",
    label: "Enquiries, Leads & Site Visits",
    permissions: [
      { code: "enquiry:create", label: "Submit Property Enquiries" },
      { code: "enquiry:read_own", label: "Read Own Enquiries" },
      { code: "enquiry:manage_org_leads", label: "Manage Organization Leads" },
      { code: "site_visit:request", label: "Request Site Visits" },
      { code: "site_visit:manage", label: "Manage Scheduled Site Visits" },
    ],
  },
  {
    id: "cms-media",
    label: "Website CMS, Branding & Media",
    permissions: [
      { code: "admin:manage_cms_content", label: "Edit & Publish CMS Content" },
      { code: "admin:manage_cms_settings", label: "Manage Site & Brand Settings", sensitive: true },
      { code: "admin:manage_cms_media", label: "Manage Centralized Media Library" },
    ],
  },
  {
    id: "support-taxonomy",
    label: "Support, Taxonomy, Locations & Search",
    permissions: [
      { code: "support:access_tickets", label: "Access Customer Support Tickets" },
      { code: "admin:manage_taxonomy", label: "Manage Property Categories & Fields" },
      { code: "admin:manage_locations", label: "Manage Cities & Localities" },
      { code: "admin:manage_search", label: "Manage Search Filter Config" },
    ],
  },
];

export const TOTAL_RBAC_PERMISSIONS_COUNT = RBAC_PERMISSION_GROUPS.reduce(
  (sum, group) => sum + group.permissions.length,
  0
);

export function getAuthoritativePermissionsForRole(
  role: PlatformRoleType
): Set<PermissionCode> {
  return resolveActorPermissions({
    userId: role === "GUEST" ? null : "rbac-audit-preview",
    roles: [role],
    organizations: [],
    isAuthenticated: role !== "GUEST",
    activeRole: role,
  });
}

export type LockedGovernanceDomain = "security" | "rbac" | "settings-system" | "all";

interface LockedGovernanceItem {
  id: string;
  title: string;
  category: string;
  domain: Exclude<LockedGovernanceDomain, "all">;
  description: string;
}

const LOCKED_GOVERNANCE_CAPABILITIES: readonly LockedGovernanceItem[] = [
  {
    id: "mfa-admin-enforcement",
    title: "Multi-Factor Authentication Administration",
    category: "Authentication Security",
    domain: "security",
    description:
      "Mandatory TOTP enforcement policies, recovery code resets, and per-role MFA rollout controls beyond current opt-in readiness.",
  },
  {
    id: "sso-saml-enterprise",
    title: "Single Sign-On (SSO), SAML & IP Allowlists",
    category: "Enterprise Identity",
    domain: "security",
    description:
      "IdP federation, corporate SAML login, trusted device policies, and admin IP allowlist enforcement.",
  },
  {
    id: "threat-incident-siem",
    title: "Threat Detection, Incidents & External SIEM",
    category: "Security Operations",
    domain: "security",
    description:
      "Automated anomaly detection, incident case management, and external audit log streaming.",
  },
  {
    id: "custom-admin-roles",
    title: "Custom Administrative Roles & Editable Policies",
    category: "Access Control",
    domain: "rbac",
    description:
      "Database-backed custom role creation and fine-grained policy overrides beyond the 12 system-enforced RBAC roles.",
  },
  {
    id: "staff-invitations-approval",
    title: "Staff Invitation Onboarding & Dual-Control Approvals",
    category: "Governance Workflows",
    domain: "rbac",
    description:
      "Expiring admin invitation links and four-eyes dual approval for high-risk financial or privilege changes.",
  },
  {
    id: "privacy-retention-compliance",
    title: "Data Retention & Automated Privacy Requests",
    category: "Compliance",
    domain: "rbac",
    description:
      "Scheduled data retention schedules, automated DSAR export workflows, and compliance reporting.",
  },
  {
    id: "maintenance-mode-switch",
    title: "Scheduled Maintenance Mode Governance",
    category: "System Operations",
    domain: "settings-system",
    description:
      "Controlled runtime maintenance window banner, public read-only freeze, and service outage notifications.",
  },
  {
    id: "automated-backups-dr",
    title: "Automated Backup & Disaster Recovery Console",
    category: "Infrastructure",
    domain: "settings-system",
    description:
      "Point-in-time snapshot verification, backup retention metadata, and governed recovery runbooks.",
  },
  {
    id: "config-versioning-rollback",
    title: "Global Configuration Versioning & Rollback",
    category: "Platform Settings",
    domain: "settings-system",
    description:
      "Unified diff snapshots across platform settings with one-click audited configuration rollbacks.",
  },
];

export function LockedSecurityGovernanceCard({
  domain = "all",
  title = "Planned Governance & Security Capabilities (Locked · Coming Soon)",
  description = "Enterprise security, custom RBAC, and infrastructure capabilities below remain intentionally locked in Property25's feature registry until dedicated backend enforcement is built and verified.",
}: {
  domain?: LockedGovernanceDomain;
  title?: string;
  description?: string;
}) {
  const items =
    domain === "all"
      ? LOCKED_GOVERNANCE_CAPABILITIES
      : LOCKED_GOVERNANCE_CAPABILITIES.filter((i) => i.domain === domain);

  return (
    <section
      aria-label={title}
      data-testid="locked-security-governance-card"
      className="rounded-2xl border border-p25-neutral-200 bg-ivory-50/70 p-5 shadow-subtle"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-p25-neutral-200 bg-surface text-slate-blue-700">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-base font-bold text-p25-neutral-900">
              {title}
            </h2>
          </div>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-blue-700">
            {description}
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
          <Link href="/admin/settings/features">
            <Sliders className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
            <span>Feature Governance</span>
          </Link>
        </Button>
      </div>

      <div
        className={cn(
          "mt-4 grid gap-3",
          items.length === 1
            ? "grid-cols-1 max-w-2xl"
            : items.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-p25-neutral-200 bg-surface p-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                  {item.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-p25-neutral-200 bg-ivory-100 px-2 py-0.5 text-[10px] font-semibold text-slate-blue-800">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Coming Soon</span>
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-p25-neutral-900">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-blue-700">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
