"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  KeyRound,
  Lock,
  Monitor,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import { AdminSlideDrawer } from "@/components/admin/admin-primitives";
import {
  AdminGovernanceSubnav,
  GovernanceStatusBadge,
  LockedSecurityGovernanceCard,
  PLATFORM_ROLE_CATALOG,
  RBAC_PERMISSION_GROUPS,
  TOTAL_RBAC_PERMISSIONS_COUNT,
  formatGovernanceIstDateTime,
  getAuthoritativePermissionsForRole,
  parseUserAgentSummary,
} from "@/components/admin/security-governance-primitives";
import { Button } from "@/components/ui/button";
import { resolveActorPermissions, type PermissionCode } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils/cn";
import type { PlatformRoleType } from "@/types";
import { formatCodeWords } from "@/lib/property/listing-words";

export type SecurityCenterTab =
  | "OVERVIEW"
  | "STAFF"
  | "ROLES_MATRIX"
  | "SESSIONS"
  | "AUTH_POSTURE";

export interface AdminSecurityStaffItem {
  id: string;
  fullName: string;
  email: string;
  status: string;
  roles: PlatformRoleType[];
  emailVerified: boolean;
  activeSessionCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminSecuritySessionItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  activeRole: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

export interface AdminSecurityAuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorName: string;
  createdAt: string;
}

export interface AdminSecurityCenterData {
  actorRoles: PlatformRoleType[];
  canManageRoles: boolean;
  canViewAuditLogs: boolean;
  canManageSystemSettings: boolean;
  mfaOptInEnabled: boolean;
  databaseConnected: boolean;
  staffAccounts: AdminSecurityStaffItem[];
  activeAdminSessions: AdminSecuritySessionItem[];
  recentSecurityEvents: AdminSecurityAuditItem[];
}

export function AdminSecurityCenterConsole({
  data,
  initialTab = "OVERVIEW",
}: {
  data: AdminSecurityCenterData;
  initialTab?: SecurityCenterTab;
}) {
  const [activeTab, setActiveTab] = React.useState<SecurityCenterTab>(initialTab);
  const [staffSearch, setStaffSearch] = React.useState("");
  const [staffRoleFilter, setStaffRoleFilter] = React.useState<string>("ALL");
  const [selectedStaff, setSelectedStaff] = React.useState<AdminSecurityStaffItem | null>(
    null
  );

  const [selectedRole, setSelectedRole] = React.useState<PlatformRoleType>("SUPER_ADMIN");
  const [permissionSearch, setPermissionSearch] = React.useState("");
  const [expandedGroups, setExpandedGroups] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(RBAC_PERMISSION_GROUPS.map((g) => [g.id, true]))
  );

  const filteredStaff = React.useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return data.staffAccounts.filter((member) => {
      if (
        staffRoleFilter !== "ALL" &&
        !member.roles.includes(staffRoleFilter as PlatformRoleType)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        member.fullName.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q)
      );
    });
  }, [data.staffAccounts, staffSearch, staffRoleFilter]);

  const roleInfo =
    PLATFORM_ROLE_CATALOG.find((entry) => entry.role === selectedRole) ??
    PLATFORM_ROLE_CATALOG[0]!;

  const grantedPermissions = React.useMemo(
    () => getAuthoritativePermissionsForRole(selectedRole),
    [selectedRole]
  );

  const sensitivePrivilegesForSelectedRole = React.useMemo(() => {
    const result: Array<{ code: PermissionCode; label: string }> = [];
    for (const group of RBAC_PERMISSION_GROUPS) {
      for (const perm of group.permissions) {
        if (perm.sensitive && grantedPermissions.has(perm.code)) {
          result.push({ code: perm.code, label: perm.label });
        }
      }
    }
    return result;
  }, [grantedPermissions]);

  const selectedStaffPermissions = React.useMemo(() => {
    if (!selectedStaff) return new Set<PermissionCode>();
    return resolveActorPermissions({
      userId: selectedStaff.id,
      roles: selectedStaff.roles,
      organizations: [],
      isAuthenticated: true,
      activeRole: selectedStaff.roles[0] ?? null,
    });
  }, [selectedStaff]);

  const superAdminCount = data.staffAccounts.filter(
    (s) => s.status === "ACTIVE" && s.roles.includes("SUPER_ADMIN")
  ).length;

  function toggleAllGroups(expand: boolean) {
    setExpandedGroups(
      Object.fromEntries(RBAC_PERMISSION_GROUPS.map((g) => [g.id, expand]))
    );
  }

  return (
    <div className="space-y-5" data-testid="admin-security-center">
      <AdminGovernanceSubnav active="security" />

      {/* Security Center Tab Navigation */}
      <div
        role="tablist"
        aria-label="Security center sections"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-p25-neutral-200 bg-surface p-2 shadow-subtle"
      >
        {(
          [
            { id: "OVERVIEW", label: "Security Overview", icon: ShieldCheck },
            {
              id: "STAFF",
              label: `Admin Staff (${data.staffAccounts.length})`,
              icon: Users,
            },
            {
              id: "ROLES_MATRIX",
              label: "Roles & Permission Matrix",
              icon: KeyRound,
            },
            {
              id: "SESSIONS",
              label: `Active Admin Sessions (${data.activeAdminSessions.length})`,
              icon: Monitor,
            },
            {
              id: "AUTH_POSTURE",
              label: "Authentication Posture",
              icon: Lock,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
                isSelected
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SECURITY OVERVIEW */}
      {activeTab === "OVERVIEW" ? (
        <div className="space-y-6">
          <section
            aria-label="Security overview metrics"
            className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4"
          >
            <AdminMetricCard
              label="Internal Staff Accounts"
              value={data.staffAccounts.length}
              supportingText={`${superAdminCount} Super Admin · Last-admin lock on`}
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
              tone="brand"
            />
            <AdminMetricCard
              label="Active Admin Sessions"
              value={data.activeAdminSessions.length}
              supportingText="Opaque DB-verified sessions"
              icon={<Monitor className="h-4 w-4" aria-hidden="true" />}
              tone="slate"
            />
            <AdminMetricCard
              label="Role permissions"
              value={`${PLATFORM_ROLE_CATALOG.length} / ${TOTAL_RBAC_PERMISSIONS_COUNT}`}
              supportingText="12 roles · 31 server permissions"
              icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <AdminMetricCard
              label="Admin MFA Policy"
              value={data.mfaOptInEnabled ? "Opt-In Ready" : "Not Enforced"}
              supportingText={
                data.mfaOptInEnabled
                  ? "Opt-in TOTP ready · not forced"
                  : "Opt-in TOTP flag inactive"
              }
              icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
              tone="warning"
            />
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Verified Server Controls Summary */}
            <section className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-p25-neutral-200 pb-3.5">
                <div>
                  <h2 className="font-display text-base font-bold text-p25-neutral-900">
                    Active Server-Enforced Access Controls
                  </h2>
                  <p className="text-xs text-slate-blue-700">
                    Verified architectural safeguards only — no fictional security scores or simulated alerts.
                  </p>
                </div>
                <GovernanceStatusBadge status="ENFORCED" />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    title: "Opaque Database Sessions",
                    status: "ENFORCED",
                    detail:
                      "Session cookies store random opaque tokens; the database validates keyed token hashes, ACTIVE status, and verified email on every request.",
                  },
                  {
                    title: "Last Super Admin Lock",
                    status: "PROTECTED",
                    detail:
                      "Serializable transaction guard prevents revoking or suspending the last active SUPER_ADMIN account or modifying one's own roles.",
                  },
                  {
                    title: "Public Signup Isolation",
                    status: "ENFORCED",
                    detail:
                      "Internal admin roles (Super Admin, Admin, Moderator, Support Staff) cannot be created from public sign-up.",
                  },
                  {
                    title: "Admin TOTP MFA Enforcement",
                    status: data.mfaOptInEnabled ? "CONFIGURED" : "NOT_ENFORCED",
                    detail:
                      "RFC 6238 TOTP & AES-256-GCM envelope exist in auth/mfa.ts, but mandatory staff MFA rollout remains disabled by default.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-p25-neutral-900">{item.title}</h3>
                      <GovernanceStatusBadge status={item.status} className="text-[10px]" />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-blue-700">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent Security & Governance Audit Trail */}
            <section className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle xl:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-p25-neutral-200 pb-3.5">
                <div>
                  <h2 className="font-display text-base font-bold text-p25-neutral-900">
                    Recent security events
                  </h2>
                  <p className="text-xs text-slate-blue-700">
                    Persisted access, role, and system configuration audit records.
                  </p>
                </div>
                {data.canViewAuditLogs ? (
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                    <Link href="/admin/audit-logs">Full Audit Log</Link>
                  </Button>
                ) : null}
              </div>

              {!data.canViewAuditLogs ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                  Your current administrative role does not include{" "}
                  <code className="font-mono font-semibold">admin:view_audit_logs</code>.
                </div>
              ) : data.recentSecurityEvents.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-p25-neutral-200 p-6 text-center text-xs text-slate-blue-700">
                  No recent role or account status changes.
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-p25-neutral-200">
                  {data.recentSecurityEvents.map((ev) => (
                    <li key={ev.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <code className="truncate rounded bg-burgundy-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-burgundy-800">
                          <span className="block font-sans">{formatCodeWords(ev.action)}</span>
<span className="block font-mono text-[10.5px] font-normal opacity-80">{ev.action}</span>
                        </code>
                        <span className="shrink-0 whitespace-nowrap text-[11px] text-slate-blue-600">
                          {formatGovernanceIstDateTime(ev.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-blue-700">
                        <strong className="font-semibold text-p25-neutral-900">
                          {ev.actorName}
                        </strong>{" "}
                        · {ev.entityType} (
                        {ev.entityId.length > 20
                          ? `${ev.entityId.slice(0, 20)}…`
                          : ev.entityId}
                        )
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <LockedSecurityGovernanceCard domain="security" />
        </div>
      ) : null}

      {/* TAB 2: ADMINISTRATIVE STAFF DIRECTORY */}
      {activeTab === "STAFF" ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-600"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search administrative staff"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="Search staff name, email, or account ID..."
                className="h-9 w-full rounded-xl border border-p25-neutral-200 bg-ivory-50/40 pl-9 pr-3 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter staff by role"
                value={staffRoleFilter}
                onChange={(e) => setStaffRoleFilter(e.target.value)}
                className="h-9 rounded-xl border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900"
              >
                <option value="ALL">All Internal Roles</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="ADMIN">ADMIN</option>
                <option value="MODERATOR">MODERATOR</option>
                <option value="SUPPORT_STAFF">SUPPORT_STAFF</option>
              </select>

              <Button asChild variant="outline" size="sm" className="h-9 text-xs">
                <Link href="/admin/users">Manage All Accounts</Link>
              </Button>
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl border border-p25-neutral-200 bg-surface shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-p25-neutral-200 px-5 py-3.5">
              <div>
                <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                  Internal Administrative Accounts ({filteredStaff.length})
                </h2>
                <p className="text-[11px] text-slate-blue-700">
                  Passwords, recovery tokens, and raw session secrets are never retrieved or displayed.
                </p>
              </div>
              <GovernanceStatusBadge status="PROTECTED" />
            </div>

            {filteredStaff.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-blue-700">
                No administrative staff accounts matched your current search or role filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table role="table" className="p25-card-table w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead className="border-b border-p25-neutral-200 bg-ivory-50/70 text-[11px] uppercase tracking-wider text-slate-blue-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Staff Identity</th>
                      <th className="px-4 py-3 font-semibold">Assigned Roles</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Sessions</th>
                      <th className="px-4 py-3 font-semibold">Last Login (IST)</th>
                      <th className="px-4 py-3 text-right font-semibold">Access</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                    {filteredStaff.map((member) => (
                      <tr role="row" key={member.id} className="hover:bg-ivory-50/40">
                        <td role="cell" className="px-4 py-3">
                          <p className="font-semibold text-p25-neutral-900">{member.fullName}</p>
                          <p className="text-[11px] text-slate-blue-700">{member.email}</p>
                          <p className="font-mono text-[10px] text-slate-blue-600">{member.id}</p>
                        </td>
                        <td role="cell" data-label="Assigned Roles" className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {member.roles.map((r) => (
                              <span
                                key={r}
                                className={cn(
                                  "rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold",
                                  r === "SUPER_ADMIN"
                                    ? "border-burgundy-200 bg-burgundy-50 text-burgundy-800"
                                    : "border-p25-neutral-200 bg-ivory-50 text-slate-blue-800"
                                )}
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td role="cell" data-label="Status" className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <GovernanceStatusBadge status={member.status} />
                            {member.emailVerified ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-800">
                                <UserCheck className="h-3 w-3" aria-hidden="true" />
                                Verified
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td role="cell" data-label="Sessions" className="px-4 py-3 font-mono font-semibold text-p25-neutral-900">
                          {member.activeSessionCount} active
                        </td>
                        <td role="cell" data-label="Last Login (IST)" className="whitespace-nowrap px-4 py-3 text-slate-blue-700">
                          {formatGovernanceIstDateTime(member.lastLoginAt)}
                        </td>
                        <td role="cell" data-label="Access" className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 px-2.5 text-[11px]"
                              onClick={() => setSelectedStaff(member)}
                            >
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              <span>Effective Access</span>
                            </Button>
                            {data.canManageRoles ? (
                              <Button
                                asChild
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[11px] text-burgundy-700"
                              >
                                <Link href={`/admin/users/${member.id}`}>Manage Roles</Link>
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <LockedSecurityGovernanceCard domain="rbac" />
        </div>
      ) : null}

      {/* TAB 3: AUTHORITATIVE RBAC ROLE DIRECTORY & PERMISSION MATRIX */}
      {activeTab === "ROLES_MATRIX" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-p25-neutral-200 bg-ivory-50/70 p-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                  What each role can do
                </h2>
                <GovernanceStatusBadge status="READ_ONLY" />
              </div>
              <p className="text-xs text-slate-blue-700">
                Resolved live from <code className="font-mono">src/lib/auth/rbac.ts</code>. Custom
                editable role creation remains locked until database-backed custom roles are implemented.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => toggleAllGroups(true)}
              >
                Expand All
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => toggleAllGroups(false)}
              >
                Collapse All
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Left: Role Selector */}
            <aside
              aria-label="Platform roles directory"
              className="space-y-4 rounded-2xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle xl:col-span-3"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-burgundy-700">
                  Internal Administrative Roles
                </p>
                <div className="mt-2 space-y-1">
                  {PLATFORM_ROLE_CATALOG.filter((r) => r.tier === "INTERNAL_ADMIN").map((r) => {
                    const count = getAuthoritativePermissionsForRole(r.role).size;
                    const active = selectedRole === r.role;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => setSelectedRole(r.role)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition",
                          active
                            ? "bg-burgundy-700 text-white shadow-subtle"
                            : "text-p25-neutral-900 hover:bg-ivory-100"
                        )}
                      >
                        <span>{r.label}</span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                            active ? "bg-white/20 text-white" : "bg-ivory-100 text-slate-blue-700"
                          )}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-p25-neutral-200 pt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                  Marketplace &amp; Visitor Roles
                </p>
                <div className="mt-2 space-y-1">
                  {PLATFORM_ROLE_CATALOG.filter((r) => r.tier !== "INTERNAL_ADMIN").map((r) => {
                    const count = getAuthoritativePermissionsForRole(r.role).size;
                    const active = selectedRole === r.role;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => setSelectedRole(r.role)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition",
                          active
                            ? "bg-burgundy-700 text-white shadow-subtle"
                            : "text-slate-blue-800 hover:bg-ivory-100"
                        )}
                      >
                        <span>{r.label}</span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                            active ? "bg-white/20 text-white" : "bg-ivory-100 text-slate-blue-700"
                          )}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Center: Searchable Permission Matrix */}
            <section
              aria-label="Effective permissions matrix"
              className="space-y-4 rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle xl:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-p25-neutral-200 pb-3.5">
                <div>
                  <span className="font-mono text-[11px] font-bold text-burgundy-700">
                    {roleInfo.role}
                  </span>
                  <h3 className="font-display text-base font-bold text-p25-neutral-900">
                    {roleInfo.label} Permissions ({grantedPermissions.size} /{" "}
                    {TOTAL_RBAC_PERMISSIONS_COUNT})
                  </h3>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-blue-600"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search permissions"
                    value={permissionSearch}
                    onChange={(e) => setPermissionSearch(e.target.value)}
                    placeholder="Filter permission code..."
                    className="h-8 w-full rounded-lg border border-p25-neutral-200 bg-ivory-50/40 pl-8 pr-2.5 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {RBAC_PERMISSION_GROUPS.map((group) => {
                  const q = permissionSearch.trim().toLowerCase();
                  const visiblePerms = q
                    ? group.permissions.filter(
                        (p) =>
                          p.label.toLowerCase().includes(q) ||
                          p.code.toLowerCase().includes(q)
                      )
                    : group.permissions;
                  if (visiblePerms.length === 0) return null;
                  const grantedInGroup = visiblePerms.filter((p) =>
                    grantedPermissions.has(p.code)
                  ).length;
                  const isOpen = Boolean(expandedGroups[group.id]);

                  return (
                    <div
                      key={group.id}
                      className="overflow-hidden rounded-xl border border-p25-neutral-200"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setExpandedGroups((prev) => ({
                            ...prev,
                            [group.id]: !prev[group.id],
                          }))
                        }
                        className="flex w-full items-center justify-between bg-ivory-50/70 px-3.5 py-2.5 text-left text-xs font-bold text-p25-neutral-900 hover:bg-ivory-100/70"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          )}
                          <span>{group.label}</span>
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-blue-700">
                          {grantedInGroup}/{visiblePerms.length}
                        </span>
                      </button>

                      {isOpen ? (
                        <ul className="divide-y divide-p25-neutral-200 bg-surface">
                          {visiblePerms.map((perm) => {
                            const hasIt = grantedPermissions.has(perm.code);
                            return (
                              <li
                                key={perm.code}
                                className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={cn(
                                        "font-semibold",
                                        hasIt ? "text-p25-neutral-900" : "text-slate-blue-600"
                                      )}
                                    >
                                      {perm.label}
                                    </span>
                                    {perm.sensitive ? (
                                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 border border-amber-200">
                                        Sensitive
                                      </span>
                                    ) : null}
                                  </div>
                                  <code className="font-mono text-[10px] text-slate-blue-600">
                                    {perm.code}
                                  </code>
                                </div>

                                <span
                                  className={cn(
                                    "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                                    hasIt
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                      : "border-p25-neutral-200 bg-ivory-50 text-slate-blue-600"
                                  )}
                                >
                                  {hasIt ? (
                                    <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                                  ) : (
                                    <X className="h-3 w-3 text-slate-blue-500" aria-hidden="true" />
                                  )}
                                  <span>{hasIt ? "Granted" : "Denied"}</span>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right: Effective Role Summary */}
            <aside className="space-y-4 xl:col-span-3">
              <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  Role details
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-blue-800">
                  {roleInfo.description}
                </p>

                <dl className="mt-3 space-y-2 border-t border-p25-neutral-200 pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-blue-700">Tier</dt>
                    <dd className="font-mono text-[11px] font-bold text-p25-neutral-900">
                      {formatCodeWords(roleInfo.tier)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-blue-700">Public Signup</dt>
                    <dd>
                      <GovernanceStatusBadge
                        status={roleInfo.selfRegistrable ? "ACTIVE" : "PROTECTED"}
                        className="text-[10px]"
                      />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-blue-700">Permissions</dt>
                    <dd className="font-mono font-bold text-burgundy-700">
                      {grantedPermissions.size} / {TOTAL_RBAC_PERMISSIONS_COUNT}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-p25-neutral-200 bg-ivory-50/70 p-4 shadow-subtle">
                <h3 className="text-xs font-bold uppercase tracking-wider text-p25-neutral-900">
                  Sensitive Privileges ({sensitivePrivilegesForSelectedRole.length})
                </h3>
                {sensitivePrivilegesForSelectedRole.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-blue-700">
                    This role holds zero high-privilege administrative permissions.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {sensitivePrivilegesForSelectedRole.map((sp) => (
                      <li
                        key={sp.code}
                        className="rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-amber-950"
                      >
                        <p className="font-semibold">{sp.label}</p>
                        <code className="font-mono text-[10px] text-amber-900">{sp.code}</code>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>

          <LockedSecurityGovernanceCard domain="rbac" />
        </div>
      ) : null}

      {/* TAB 4: ACTIVE ADMINISTRATIVE SESSIONS */}
      {activeTab === "SESSIONS" ? (
        <div className="space-y-5">
          <section className="overflow-hidden rounded-2xl border border-p25-neutral-200 bg-surface shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-p25-neutral-200 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-p25-neutral-900">
                  Active Administrative Sessions ({data.activeAdminSessions.length})
                </h2>
                <p className="text-xs text-slate-blue-700">
                  Devices where staff accounts are signed in. Session secrets are never shown.
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href="/dashboard/sessions">Manage My Sessions</Link>
              </Button>
            </div>

            {data.activeAdminSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-blue-700">
                No active administrative sessions returned for this environment.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table role="table" className="p25-card-table w-full min-w-[760px] border-collapse text-left text-xs">
                  <thead className="border-b border-p25-neutral-200 bg-ivory-50/70 text-[11px] uppercase tracking-wider text-slate-blue-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Administrator</th>
                      <th className="px-4 py-3 font-semibold">Active Role</th>
                      <th className="px-4 py-3 font-semibold">Browser / Platform</th>
                      <th className="px-4 py-3 font-semibold">Last Seen (IST)</th>
                      <th className="px-4 py-3 font-semibold">Expires (IST)</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                    {data.activeAdminSessions.map((sess) => (
                      <tr role="row" key={sess.id} className="hover:bg-ivory-50/40">
                        <td role="cell" className="px-4 py-3">
                          <p className="font-semibold text-p25-neutral-900">{sess.userName}</p>
                          <p className="text-[11px] text-slate-blue-700">{sess.userEmail}</p>
                        </td>
                        <td role="cell" data-label="Active Role" className="px-4 py-3">
                          <span className="rounded-md border border-burgundy-200 bg-burgundy-50 px-2 py-0.5 font-mono text-[10px] font-bold text-burgundy-800">
                            {sess.activeRole ?? "ADMIN"}
                          </span>
                        </td>
                        <td role="cell" data-label="Browser / Platform" className="px-4 py-3 text-slate-blue-800">
                          {parseUserAgentSummary(sess.userAgent)}
                        </td>
                        <td role="cell" data-label="Last Seen (IST)" className="whitespace-nowrap px-4 py-3 text-slate-blue-700">
                          {formatGovernanceIstDateTime(sess.lastSeenAt)}
                        </td>
                        <td role="cell" data-label="Expires (IST)" className="whitespace-nowrap px-4 py-3 text-slate-blue-700">
                          {formatGovernanceIstDateTime(sess.expiresAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <LockedSecurityGovernanceCard domain="security" />
        </div>
      ) : null}

      {/* TAB 5: AUTHENTICATION POSTURE */}
      {activeTab === "AUTH_POSTURE" ? (
        <div className="space-y-5">
          <section className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle">
            <h2 className="font-display text-base font-bold text-p25-neutral-900">
              Authentication &amp; Perimeter Security Configuration
            </h2>
            <p className="mt-1 text-xs text-slate-blue-700">
              Read-only inspection of live authentication safeguards configured in Property25&apos;s server runtime.
            </p>

            <div className="mt-4 divide-y divide-p25-neutral-200 rounded-xl border border-p25-neutral-200">
              {[
                {
                  label: "Session Token Architecture",
                  value: "Persistent opaque DB cookie (keyed digest in AuthenticationSession)",
                  status: "ENFORCED",
                },
                {
                  label: "Email Verification Gate",
                  value: "Verified email & ACTIVE account re-validated on every server request",
                  status: "ENFORCED",
                },
                {
                  label: "CSRF Origin Validation",
                  value: "assertSameOrigin() verified on state-changing admin API endpoints",
                  status: "ENFORCED",
                },
                {
                  label: "Protected Property Media Middleware",
                  value: "/images/properties/* rewritten to authenticated delivery; /_next/image proxy blocked",
                  status: "ENFORCED",
                },
                {
                  label: "Public Registration Privilege Isolation",
                  value: "Admin roles cannot be picked at sign-up",
                  status: "ENFORCED",
                },
                {
                  label: "Super Admin TOTP MFA Policy",
                  value: data.mfaOptInEnabled
                    ? "Opt-in TOTP flag enabled (RFC 6238, AES-256-GCM envelope); not forced"
                    : "Disabled by default (ADMIN_MFA_OPT_IN_ENABLED != true)",
                  status: data.mfaOptInEnabled ? "CONFIGURED" : "NOT_ENFORCED",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-bold text-p25-neutral-900">{row.label}</p>
                    <p className="text-slate-blue-700">{row.value}</p>
                  </div>
                  <GovernanceStatusBadge status={row.status} />
                </div>
              ))}
            </div>
          </section>

          <LockedSecurityGovernanceCard domain="security" />
        </div>
      ) : null}

      {/* Staff Effective Access Detail Drawer */}
      <AdminSlideDrawer
        open={Boolean(selectedStaff)}
        onClose={() => setSelectedStaff(null)}
        title={selectedStaff ? selectedStaff.fullName : "Staff Member"}
        subtitle={selectedStaff ? `${selectedStaff.email} · ${selectedStaff.id}` : undefined}
        testId="staff-effective-access-drawer"
      >
        {selectedStaff ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-p25-neutral-900">Account Status</span>
                <GovernanceStatusBadge status={selectedStaff.status} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedStaff.roles.map((role) => (
                  <span
                    key={role}
                    className="rounded-md border border-burgundy-200 bg-burgundy-50 px-2 py-0.5 font-mono text-[10px] font-bold text-burgundy-800"
                  >
                    {role}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 text-slate-blue-700">
                Active Sessions: <strong className="text-p25-neutral-900">{selectedStaff.activeSessionCount}</strong> · Last Login:{" "}
                <strong className="text-p25-neutral-900">
                  {formatGovernanceIstDateTime(selectedStaff.lastLoginAt)}
                </strong>
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                <Activity className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                <span>
                  Effective Server Permissions ({selectedStaffPermissions.size} /{" "}
                  {TOTAL_RBAC_PERMISSIONS_COUNT})
                </span>
              </h3>
              <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-p25-neutral-200 bg-surface p-3">
                {Array.from(selectedStaffPermissions).map((code) => (
                  <div
                    key={code}
                    className="flex items-center justify-between rounded-lg bg-ivory-50/70 px-2.5 py-1.5 text-[11px]"
                  >
                    <code className="font-mono font-semibold text-p25-neutral-900">{code}</code>
                    <span className="text-[10px] font-bold text-emerald-800">Granted</span>
                  </div>
                ))}
              </div>
            </div>

            {data.canManageRoles ? (
              <Button
                asChild
                size="sm"
                className="w-full bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
              >
                <Link href={`/admin/users/${selectedStaff.id}`}>
                  Open Account Role &amp; Status Controls
                </Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </AdminSlideDrawer>
    </div>
  );
}
