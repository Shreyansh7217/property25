"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  Clock,
  Copy,
  History,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  AdminConfirmDialog,
  AdminEmptyPanel,
  AdminErrorPanel,
  AdminFamilyStatusBadge,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminAuditTimeline,
  formatIstDateTime,
  formatIstShortDate,
  getPersonInitials,
  maskPhoneSummary,
  RoleBadgeList,
  VerificationDetailsViewer,
  type AdminAuditTimelineItem,
} from "@/components/admin/people-management-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";

export interface AdminUserDetailPayload {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: Date | string | null;
  phoneVerifiedAt: Date | string | null;
  createdAt: Date | string;
  lastLoginAt: Date | string | null;
  profile: { accountType: string; preferredCity: string | null } | null;
  ownerProfile: unknown;
  brokerProfile: Record<string, unknown> | null;
  builderProfile: Record<string, unknown> | null;
  roleAssignments: Array<{
    id: string;
    role: string;
    status: string;
    assignedAt: Date | string;
    revokedAt: Date | string | null;
  }>;
  businessVerification: Array<{
    id: string;
    type: string;
    status: string;
    details: unknown;
    submittedAt: Date | string | null;
    reviewedAt: Date | string | null;
    decisionReason: string | null;
    reviewedBy: { id: string; fullName: string; email: string } | null;
  }>;
  authSessions: Array<{
    id: string;
    activeRole: string;
    createdAt: Date | string;
    lastSeenAt: Date | string;
    expiresAt: Date | string;
    userAgent: string | null;
  }>;
  activitySummary?: {
    propertyTotal: number;
    activeListings: number;
    pendingListings: number;
    enquiryCount: number;
    savedPropertyCount: number;
  };
  recentProperties?: Array<{
    id: string;
    title: string;
    referenceCode: string;
    status: string;
    category: string;
    price: number;
    city: string;
    locality: string;
    updatedAt: Date | string;
  }>;
  auditLogs?: AdminAuditTimelineItem[];
}

const ALL_PLATFORM_ROLES = [
  "BUYER",
  "TENANT",
  "OWNER",
  "BROKER",
  "AGENCY_ADMIN",
  "BUILDER",
  "BUILDER_STAFF",
  "SUPPORT_STAFF",
  "MODERATOR",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export function AdminUserDetail({
  user,
  canManageRoles,
  canManageStatus,
  isSelf,
}: {
  user: AdminUserDetailPayload;
  canManageRoles: boolean;
  canManageStatus: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState("");
  const [copiedId, setCopiedId] = React.useState(false);

  const [confirmStatusOpen, setConfirmStatusOpen] = React.useState(false);
  const [pendingRoleChange, setPendingRoleChange] = React.useState<{
    role: string;
    assigned: boolean;
  } | null>(null);

  const verifiedTypes = new Set(
    user.businessVerification
      .filter((item) => item.status === "VERIFIED")
      .map((item) => item.type)
  );
  const activeRoles = user.roleAssignments
    .filter((item) => item.status === "ACTIVE")
    .map((item) => item.role);

  async function sendMutation(
    url: string,
    method: string,
    body: unknown,
    successLabel: string
  ) {
    setBusy(successLabel);
    setError("");
    setStatusMessage("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message ?? "The account update could not be saved.");
      }
      setStatusMessage(successLabel);
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The account update could not be saved."
      );
    } finally {
      setBusy("");
    }
  }

  const handleCopyId = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(user.id);
        setCopiedId(true);
        window.setTimeout(() => setCopiedId(false), 1800);
      }
    } catch {
      // Ignore clipboard denials
    }
  };

  const nextAccountStatus = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

  return (
    <div data-testid="admin-user-detail" className="space-y-6">
      {/* Feedback Banners */}
      {error ? <AdminErrorPanel title="Account update failed" message={error} /> : null}
      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          {statusMessage}
        </div>
      ) : null}

      {/* Account Identity Header Card */}
      <section className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-burgundy-200 bg-ivory-100 font-display text-lg font-bold text-burgundy-700"
            >
              {getPersonInitials(user.fullName)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-p25-neutral-900 sm:text-2xl">
                  {user.fullName}
                </h2>
                <AdminFamilyStatusBadge status={user.status} family="user" />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-blue-700">
                <span className="inline-flex min-w-0 items-center gap-1.5 break-all">
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{user.email}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{maskPhoneSummary(user.phone)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{user.profile?.preferredCity ?? "City not specified"}</span>
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    user.emailVerifiedAt
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                  )}
                >
                  {user.emailVerifiedAt ? "Email Verified" : "Email Pending"}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    user.phoneVerifiedAt
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-p25-neutral-200 bg-ivory-50 text-slate-blue-700"
                  )}
                >
                  {user.phoneVerifiedAt ? "Mobile Verified" : "Mobile Unverified"}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyId()}
                  className="inline-flex items-center gap-1 rounded-full border border-p25-neutral-200 bg-ivory-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-blue-700 transition-colors hover:border-burgundy-300 hover:text-burgundy-700"
                >
                  {copiedId ? (
                    <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{copiedId ? "Copied ID" : user.id}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageStatus &&
            !isSelf &&
            (user.status === "ACTIVE" || user.status === "SUSPENDED") ? (
              <Button
                type="button"
                variant={user.status === "ACTIVE" ? "destructive" : "default"}
                size="sm"
                disabled={busy !== ""}
                onClick={() => setConfirmStatusOpen(true)}
                className={cn(
                  "h-9 gap-1.5 text-xs font-semibold",
                  user.status !== "ACTIVE" && "bg-burgundy-700 text-white hover:bg-burgundy-800"
                )}
              >
                {user.status === "ACTIVE" ? (
                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {user.status === "ACTIVE" ? "Suspend Account" : "Reactivate Account"}
                </span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Account Summary Strip */}
        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-p25-neutral-200 pt-5 sm:grid-cols-5">
          <div>
            <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
              Registered
            </dt>
            <dd className="mt-1 text-xs font-semibold text-p25-neutral-900">
              {formatIstShortDate(user.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
              Last Sign-In
            </dt>
            <dd className="mt-1 text-xs font-semibold text-p25-neutral-900">
              {user.lastLoginAt ? formatIstDateTime(user.lastLoginAt) : "Not recorded"}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
              Properties
            </dt>
            <dd className="mt-1 text-xs font-bold text-p25-neutral-900 tabular-nums">
              {user.activitySummary?.propertyTotal ?? 0}{" "}
              <span className="font-normal text-slate-blue-700">
                ({user.activitySummary?.activeListings ?? 0} live)
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
              Enquiries Sent
            </dt>
            <dd className="mt-1 text-xs font-bold text-p25-neutral-900 tabular-nums">
              {user.activitySummary?.enquiryCount ?? 0}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
              Active Roles
            </dt>
            <dd className="mt-1">
              <RoleBadgeList roles={activeRoles} maxVisible={2} />
            </dd>
          </div>
        </dl>
      </section>

      {/* Main 12-Column Responsive Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left 8 Columns: Roles, Business Verification, Properties */}
        <div className="min-w-0 space-y-6 xl:col-span-8">
          {/* Platform Roles & RBAC Matrix */}
          <AdminPanel
            title="Platform Roles & Access Control"
            description="Broker and Builder roles require an approved business verification before assignment."
            icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
          >
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_PLATFORM_ROLES.map((roleName) => {
                const assignment = user.roleAssignments.find((item) => item.role === roleName);
                const enabled = assignment?.status === "ACTIVE";
                const businessUnapproved =
                  (roleName === "BROKER" || roleName === "BUILDER") &&
                  !verifiedTypes.has(roleName);
                const disabled = !canManageRoles || isSelf || busy !== "" || businessUnapproved;

                return (
                  <label
                    key={roleName}
                    className={cn(
                      "flex items-center justify-between gap-2.5 rounded-xl border p-3 text-xs transition-colors",
                      enabled
                        ? "border-burgundy-200 bg-ivory-50/80"
                        : "border-p25-neutral-200 bg-surface",
                      disabled ? "opacity-70" : "cursor-pointer hover:border-burgundy-300"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={enabled}
                        disabled={disabled}
                        onChange={(event) =>
                          setPendingRoleChange({
                            role: roleName,
                            assigned: event.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded accent-burgundy-700"
                      />
                      <span className="truncate font-semibold text-p25-neutral-900">
                        {roleName.replaceAll("_", " ")}
                      </span>
                    </span>
                    {businessUnapproved ? (
                      <span
                        title="Requires approved business verification"
                        className="inline-flex shrink-0 items-center gap-1 rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700"
                      >
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Verify</span>
                      </span>
                    ) : assignment?.status === "PENDING_REVIEW" ? (
                      <AdminFamilyStatusBadge status="PENDING_REVIEW" family="verification" />
                    ) : null}
                  </label>
                );
              })}
            </div>

            {!canManageRoles ? (
              <p className="mt-3 text-xs text-slate-blue-700">
                Only administrators with <code>admin:manage_roles</code> permission can modify platform roles.
              </p>
            ) : null}
            {isSelf ? (
              <p className="mt-3 text-xs text-slate-blue-700">
                Self-role and self-status modifications are disabled for security governance.
              </p>
            ) : null}
          </AdminPanel>

          {/* Structured Business Verification Records */}
          <AdminPanel
            title="Business Verification Records"
            description="Structured business registration review history (sensitive identity fields are never exposed raw)."
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            action={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href="/admin/verifications">Verification Center</Link>
              </Button>
            }
          >
            {user.businessVerification.length === 0 ? (
              <AdminEmptyPanel
                icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                title="No business verification submitted"
                description="This account operates without a broker or builder verification record."
              />
            ) : (
              <div className="space-y-4">
                {user.businessVerification.map((rec) => (
                  <article
                    key={rec.id}
                    className="space-y-3 rounded-xl border border-p25-neutral-200 bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-burgundy-700">
                          {rec.type} Application
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-blue-700">
                          Submitted {formatIstDateTime(rec.submittedAt)}
                          {rec.reviewedAt
                            ? ` · Reviewed ${formatIstDateTime(rec.reviewedAt)}${
                                rec.reviewedBy?.fullName ? ` by ${rec.reviewedBy.fullName}` : ""
                              }`
                            : ""}
                        </p>
                      </div>
                      <AdminFamilyStatusBadge status={rec.status} family="verification" />
                    </div>

                    <VerificationDetailsViewer details={rec.details} />

                    {rec.decisionReason ? (
                      <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50 p-3 text-xs text-p25-neutral-900">
                        <strong className="text-burgundy-700">Reviewer Decision Note:</strong>{" "}
                        {rec.decisionReason}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </AdminPanel>

          {/* Associated Property Listings */}
          <AdminPanel
            title="Associated Property Listings"
            description="Recent marketplace listings owned or managed by this account."
            icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
            action={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href="/admin/properties">All Properties</Link>
              </Button>
            }
          >
            {!user.recentProperties || user.recentProperties.length === 0 ? (
              <AdminEmptyPanel
                icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                title="No associated properties"
                description="No property listings are currently linked to this account."
              />
            ) : (
              <div className="divide-y divide-p25-neutral-200 rounded-xl border border-p25-neutral-200">
                {user.recentProperties.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs"
                  >
                    <div className="min-w-0 max-w-full flex-1">
                      <p className="truncate font-semibold text-p25-neutral-900">{prop.title}</p>
                      <p className="mt-0.5 break-words text-[11px] text-slate-blue-700">
                        {prop.locality}, {prop.city} ·{" "}
                        <span className="font-mono">{prop.referenceCode}</span> ·{" "}
                        {prop.price > 0 ? formatIndianPrice(prop.price).compactFormatted : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <AdminFamilyStatusBadge status={prop.status} family="publication" />
                      <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-[11px]">
                        <Link href={`/admin/properties/${prop.id}`}>Inspect</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>

        {/* Right 4 Columns: Active Sessions + Audit Timeline */}
        <div className="min-w-0 space-y-6 xl:col-span-4">
          <AdminPanel
            title="Active Sessions"
            description="Current unrevoked sign-in sessions (token values are never exposed)."
            icon={<Laptop className="h-4 w-4" aria-hidden="true" />}
          >
            {user.authSessions.length === 0 ? (
              <AdminEmptyPanel
                icon={<Clock className="h-5 w-5" aria-hidden="true" />}
                title="No active sessions"
                description="This account has no currently active browser sessions."
              />
            ) : (
              <ul className="divide-y divide-p25-neutral-100">
                {user.authSessions.map((session) => (
                  <li key={session.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-ivory-100 px-2 py-0.5 text-[10.5px] font-bold text-burgundy-700">
                        {session.activeRole.replaceAll("_", " ")}
                      </span>
                      <span className="font-mono text-[11px] text-slate-blue-700">
                        {formatIstDateTime(session.lastSeenAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 break-words text-[11px] text-slate-blue-700">
                      {session.userAgent ?? "Unknown browser agent"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>

          <AdminPanel
            title="Administrative Activity Timeline"
            description="Recorded status, role, and compliance audit entries for this user."
            icon={<History className="h-4 w-4" aria-hidden="true" />}
          >
            <AdminAuditTimeline items={user.auditLogs ?? []} />
          </AdminPanel>
        </div>
      </div>

      {/* Confirmation Dialog for Account Status Toggle */}
      <AdminConfirmDialog
        open={confirmStatusOpen}
        onOpenChange={setConfirmStatusOpen}
        title={
          nextAccountStatus === "SUSPENDED"
            ? `Suspend ${user.fullName}?`
            : `Reactivate ${user.fullName}?`
        }
        description={
          nextAccountStatus === "SUSPENDED"
            ? "Suspending revokes all active browser sessions and unconsumed tokens immediately and records an entry in the security audit log."
            : "Reactivating restores platform access for this email-verified user and records an entry in the audit log."
        }
        confirmLabel={busy ? "Saving..." : nextAccountStatus === "SUSPENDED" ? "Confirm Suspension" : "Confirm Reactivation"}
        destructive={nextAccountStatus === "SUSPENDED"}
        busy={busy !== ""}
        onConfirm={() => {
          setConfirmStatusOpen(false);
          void sendMutation(
            `/api/admin/users/${encodeURIComponent(user.id)}/status`,
            "PUT",
            { status: nextAccountStatus },
            nextAccountStatus === "SUSPENDED"
              ? "Account suspended and active sessions revoked."
              : "Account reactivated."
          );
        }}
      />

      {/* Confirmation Dialog for Role Assignment / Revocation */}
      <AdminConfirmDialog
        open={Boolean(pendingRoleChange)}
        onOpenChange={(open) => {
          if (!open) setPendingRoleChange(null);
        }}
        title={
          pendingRoleChange?.assigned
            ? `Grant ${pendingRoleChange.role.replaceAll("_", " ")} role?`
            : `Revoke ${pendingRoleChange?.role.replaceAll("_", " ")} role?`
        }
        description={
          pendingRoleChange?.assigned
            ? `Assigning ${pendingRoleChange.role.replaceAll("_", " ")} updates this account's server-enforced RBAC permissions and logs an audit event.`
            : `Revoking ${pendingRoleChange?.role.replaceAll("_", " ")} removes those permissions immediately and terminates sessions scoped to that role.`
        }
        confirmLabel={busy ? "Saving..." : pendingRoleChange?.assigned ? "Grant Role" : "Revoke Role"}
        destructive={!pendingRoleChange?.assigned}
        busy={busy !== ""}
        onConfirm={() => {
          if (!pendingRoleChange) return;
          const payload = pendingRoleChange;
          setPendingRoleChange(null);
          void sendMutation(
            `/api/admin/users/${encodeURIComponent(user.id)}/roles`,
            "PUT",
            payload,
            `Role ${payload.role.replaceAll("_", " ")} ${payload.assigned ? "granted" : "revoked"}.`
          );
        }}
      />
    </div>
  );
}
