"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Check,
  Clock,
  Copy,
  FileText,
  HardHat,
  History,
  Home,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  AdminEmptyPanel,
  AdminErrorPanel,
  AdminFamilyStatusBadge,
  AdminLoadingPanel,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminSlideDrawer } from "@/components/admin/admin-primitives";
import { Button } from "@/components/ui/button";
import { showActiveTab } from "@/components/admin/show-active-tab";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import { formatCodeWords } from "@/lib/property/listing-words";

/**
 * Property25 — Reusable People Management & Verification Primitives (Prompt 42)
 * Consumes canonical Property25 tokens:
 * Burgundy Prime (#6B0F29), Slate Blue (#2F4A64 / slate-blue-700),
 * Soft Gray (#D5D9DD), Ivory Creme (#F8F4EA), Deep Slate (#1E2936).
 */

export function getPersonInitials(name?: string | null): string {
  const clean = (name ?? "").trim();
  if (!clean) return "U";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

export function formatIstDateTime(value?: Date | string | null): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value));
  } catch {
    return "—";
  }
}

export function formatIstShortDate(value?: Date | string | null): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date(value));
  } catch {
    return "—";
  }
}

export function maskPhoneSummary(phone?: string | null): string {
  if (!phone) return "No mobile on file";
  const clean = phone.trim();
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 3)} •••••${clean.slice(-4)}`;
}

export function UserIdentityCell({
  fullName,
  secondaryText,
  idText,
  emailVerified,
  tone = "burgundy",
}: {
  fullName: string;
  secondaryText?: string | null;
  idText?: string | null;
  emailVerified?: boolean;
  tone?: "burgundy" | "slate";
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
          tone === "burgundy"
            ? "border-burgundy-200 bg-ivory-100 text-burgundy-700"
            : "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
        )}
      >
        {getPersonInitials(fullName)}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[13px] font-semibold text-p25-neutral-900">
            {fullName}
          </p>
          {emailVerified ? (
            <span
              title="Email address verified"
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"
            >
              <Check className="h-2.5 w-2.5" aria-hidden="true" />
              <span className="sr-only">Email verified</span>
            </span>
          ) : null}
        </div>
        {secondaryText ? (
          <p className="mt-0.5 truncate text-xs text-slate-blue-700">{secondaryText}</p>
        ) : null}
        {idText ? (
          <p className="mt-0.5 truncate font-mono text-[10.5px] text-slate-blue-600">
            {idText}
          </p>
        ) : null}
      </div>
    </div>
  );
}

const ROLE_CHIP_STYLES: Record<string, string> = {
  SUPER_ADMIN: "border-burgundy-300 bg-burgundy-50 text-burgundy-800",
  ADMIN: "border-burgundy-200 bg-ivory-100 text-burgundy-700",
  MODERATOR: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-800",
  SUPPORT_STAFF: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-800",
  BROKER: "border-amber-200 bg-amber-50 text-amber-900",
  AGENCY_ADMIN: "border-amber-200 bg-amber-50 text-amber-900",
  BUILDER: "border-burgundy-200 bg-ivory-100 text-burgundy-700",
  BUILDER_STAFF: "border-burgundy-200 bg-ivory-50 text-burgundy-700",
  OWNER: "border-emerald-200 bg-emerald-50 text-emerald-800",
  BUYER: "border-p25-neutral-200 bg-p25-neutral-100 text-p25-neutral-800",
  TENANT: "border-p25-neutral-200 bg-p25-neutral-100 text-p25-neutral-800",
};

export function formatRoleLabel(role: string): string {
  return role
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function RoleBadgeList({
  roles,
  maxVisible = 3,
}: {
  roles: readonly string[];
  maxVisible?: number;
}) {
  if (roles.length === 0) {
    return <span className="text-xs text-slate-blue-600">No active role</span>;
  }
  const visible = roles.slice(0, maxVisible);
  const overflow = roles.length - visible.length;
  return (
    <div className="flex items-center gap-1 sm:flex-wrap">
      {visible.map((role) => (
        <span
          key={role}
          className={cn(
            "inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold",
            ROLE_CHIP_STYLES[role] ?? "border-p25-neutral-200 bg-ivory-50 text-p25-neutral-800"
          )}
        >
          {formatRoleLabel(role)}
        </span>
      ))}
      {overflow > 0 ? (
        <span className="inline-flex items-center rounded-md border border-p25-neutral-200 bg-surface px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-blue-700">
          +{overflow}
        </span>
      ) : null}
    </div>
  );
}

const SENSITIVE_KEY_PATTERN = /aadhaar|aadhar|pan|password|secret|token|hash|otp|cvv|card|bank_account/i;

function humanizeDetailKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Structured Verification Details Renderer
 * - Replaces raw JSON <pre> dumps with a clean labeled 2-column business details grid.
 * - Defensively masks any key matching sensitive identity/credential patterns.
 * - Clearly discloses missing details or absence of uploaded files.
 */
export function VerificationDetailsViewer({
  details,
  compact = false,
}: {
  details: unknown;
  compact?: boolean;
}) {
  const entries = React.useMemo(() => {
    if (!details || typeof details !== "object" || Array.isArray(details)) return [];
    return Object.entries(details as Record<string, unknown>).filter(
      ([, value]) => value !== undefined && value !== null && String(value).trim() !== ""
    );
  }, [details]);

  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-4 text-xs text-slate-blue-700">
        No structured business submission fields were recorded on this application. Missing information must be verified before approval.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <dl
        className={cn(
          "grid gap-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-4",
          compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2"
        )}
      >
        {entries.map(([key, rawValue]) => {
          const isSensitive = SENSITIVE_KEY_PATTERN.test(key);
          const displayValue = isSensitive
            ? "Protected — restricted from inline display"
            : Array.isArray(rawValue)
              ? rawValue.map((v) => String(v)).join(", ")
              : typeof rawValue === "boolean"
                ? rawValue
                  ? "Yes"
                  : "No"
                : typeof rawValue === "object"
                  ? "Structured record"
                  : String(rawValue);

          const isIdentifierField = /rera|registration|license|gst|cin|id$/i.test(key);
          return (
            <div key={key} className="min-w-0 rounded-lg border border-p25-neutral-200/70 bg-surface p-3">
              <dt className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                {humanizeDetailKey(key)}
              </dt>
              <dd
                className={cn(
                  "mt-1 text-xs font-medium",
                  isSensitive
                    ? "italic text-slate-blue-600"
                    : isIdentifierField
                      ? "break-all font-mono text-[11.5px] text-p25-neutral-900"
                      : "break-words text-p25-neutral-900"
                )}
              >
                {displayValue}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="flex items-start gap-2.5 rounded-xl border border-p25-neutral-200 bg-surface p-3 text-xs text-slate-blue-700">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-p25-neutral-900">Document attachments:</strong>{" "}
          No uploaded identity documents are attached to this record. Property25 currently verifies submitted business registration fields; automated document OCR and encrypted vault review remain planned (Coming Soon).
        </p>
      </div>
    </div>
  );
}

export interface AdminAuditTimelineItem {
  id: string;
  action: string;
  entityType: string;
  actorName: string;
  previousState?: unknown;
  nextState?: unknown;
  createdAt: Date | string;
}

function summarizeStateDiff(state: unknown): string | null {
  if (!state || typeof state !== "object" || Array.isArray(state)) return null;
  const obj = state as Record<string, unknown>;
  if (typeof obj.status === "string") return obj.status.replaceAll("_", " ");
  return null;
}

export function AdminAuditTimeline({
  items,
  emptyDescription = "No administrative audit records have been recorded for this account yet.",
}: {
  items: readonly AdminAuditTimelineItem[];
  emptyDescription?: string;
}) {
  if (items.length === 0) {
    return (
      <AdminEmptyPanel
        icon={<History className="h-5 w-5" aria-hidden="true" />}
        title="No recorded administrative history"
        description={emptyDescription}
      />
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-p25-neutral-200 pl-5">
      {items.map((item) => {
        const prev = summarizeStateDiff(item.previousState);
        const next = summarizeStateDiff(item.nextState);
        const actionLabel = item.action
          .replaceAll(".", " · ")
          .replaceAll("_", " ")
          .replace(/\b\w/g, (ch) => ch.toUpperCase());

        return (
          <li key={item.id} className="relative">
            <span
              aria-hidden="true"
              className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-burgundy-700"
            />
            <div className="rounded-xl border border-p25-neutral-200 bg-surface p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-p25-neutral-900">{actionLabel}</p>
                <span className="font-mono text-[11px] text-slate-blue-700">
                  {formatIstDateTime(item.createdAt)} IST
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-blue-700">
                Actor: <strong className="text-p25-neutral-900">{item.actorName}</strong> ·{" "}
                {item.entityType}
              </p>
              {prev || next ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {prev ? (
                    <span className="rounded border border-p25-neutral-200 bg-ivory-50 px-2 py-0.5 font-medium text-slate-blue-700">
                      {prev}
                    </span>
                  ) : null}
                  {prev && next ? <span className="text-slate-blue-600">→</span> : null}
                  {next ? (
                    <span className="rounded border border-burgundy-200 bg-burgundy-50 px-2 py-0.5 font-semibold text-burgundy-700">
                      {next}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export type PeopleSubnavKey =
  | "all-users"
  | "buyers"
  | "brokers"
  | "owners"
  | "builders"
  | "verifications";

const PEOPLE_SUBNAV_ITEMS: readonly {
  key: PeopleSubnavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "all-users", label: "All Users", href: "/admin/users", icon: Users },
  { key: "buyers", label: "Buyers & Tenants", href: "/admin/users?role=BUYER", icon: UserCheck },
  { key: "brokers", label: "Brokers & Agents", href: "/admin/users/brokers", icon: Building2 },
  { key: "owners", label: "Property Owners", href: "/admin/users/owners", icon: Home },
  { key: "builders", label: "Builders & Developers", href: "/admin/developers", icon: HardHat },
  { key: "verifications", label: "Verification Center", href: "/admin/verifications", icon: ShieldCheck },
];

export function AdminPeopleSubnav({ active }: { active: PeopleSubnavKey }) {
  return (
    <nav
      ref={showActiveTab}
      aria-label="People Management sections"
      data-testid="admin-people-subnav"
      className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible rounded-xl border border-p25-neutral-200 bg-surface p-1.5 shadow-subtle"
    >
      {PEOPLE_SUBNAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-burgundy-700 text-white shadow-subtle"
                : "text-slate-blue-700 hover:bg-ivory-50 hover:text-p25-neutral-900"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export interface QuickDrawerUserPayload {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | Date | null;
  phoneVerifiedAt: string | Date | null;
  createdAt: string | Date;
  lastLoginAt: string | Date | null;
  profile?: { accountType?: string | null; preferredCity?: string | null } | null;
  roleAssignments: Array<{ id?: string; role: string; status: string }>;
  businessVerification: Array<{
    id?: string;
    type: string;
    status: string;
    details?: unknown;
    submittedAt: string | Date | null;
    reviewedAt: string | Date | null;
    decisionReason?: string | null;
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
    updatedAt: string | Date;
  }>;
  auditLogs?: AdminAuditTimelineItem[];
}

export function AdminUserQuickDrawer({
  userId,
  open,
  onClose,
  preloadedUser,
}: {
  userId: string | null;
  open: boolean;
  onClose: () => void;
  /** Optional synthetic/preloaded record used by preview environments or tests. */
  preloadedUser?: QuickDrawerUserPayload | null;
}) {
  const [user, setUser] = React.useState<QuickDrawerUserPayload | null>(preloadedUser ?? null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [tab, setTab] = React.useState<"overview" | "verification" | "properties" | "activity">("overview");
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!open || !userId) return;
    setTab("overview");
    if (preloadedUser && preloadedUser.id === userId) {
      setUser(preloadedUser);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setUser(null);

    fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as {
          user?: QuickDrawerUserPayload;
          message?: string;
        };
        if (!res.ok || !body.user) {
          throw new Error(body.message ?? "Could not load account details.");
        }
        setUser(body.user);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load account details.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [open, preloadedUser, userId]);

  const handleCopyId = async () => {
    if (!user?.id || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission denials
    }
  };

  const activeRoles = (user?.roleAssignments ?? [])
    .filter((r) => r.status === "ACTIVE")
    .map((r) => r.role);

  const primaryVerification = user?.businessVerification?.[0] ?? null;

  return (
    <AdminSlideDrawer
      open={open}
      onClose={onClose}
      title={user?.fullName ?? "Account Quick Inspector"}
      subtitle={user ? `${user.email} · ID: ${user.id}` : "Fetching account snapshot..."}
      widthClassName="max-w-2xl"
      testId="admin-user-quick-drawer"
      badge={
        user ? (
          <>
            <AdminFamilyStatusBadge status={user.status} family="user" />
            {primaryVerification ? (
              <AdminFamilyStatusBadge
                status={primaryVerification.status}
                family="verification"
                label={`${primaryVerification.type}: ${formatCodeWords(primaryVerification.status)}`}
              />
            ) : null}
          </>
        ) : undefined
      }
      footer={
        user ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyId()}
              className="h-9 gap-1.5 text-xs"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              )}
              <span>{copied ? "Account ID Copied" : "Copy Account ID"}</span>
            </Button>
            <Button
              asChild
              size="sm"
              className="h-9 gap-1.5 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
            >
              <Link href={`/admin/users/${encodeURIComponent(user.id)}`} onClick={onClose}>
                <span>Open Full Profile</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <AdminLoadingPanel rows={5} />
      ) : error ? (
        <AdminErrorPanel title="Unable to load user account" message={error} />
      ) : user ? (
        <div className="space-y-5">
          {/* Drawer Section Tabs */}
          <div
            role="tablist"
            aria-label="User inspector sections"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-p25-neutral-200 bg-ivory-50 p-1 sm:grid-cols-4"
          >
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "verification", label: "Verification" },
                { id: "properties", label: "Properties" },
                { id: "activity", label: "Activity" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "h-8 rounded-lg px-2 text-xs font-semibold transition-colors",
                  tab === t.id
                    ? "bg-surface text-burgundy-700 shadow-subtle"
                    : "text-slate-blue-700 hover:text-p25-neutral-900"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "overview" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Properties
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-p25-neutral-900 tabular-nums">
                    {user.activitySummary?.propertyTotal ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Live Listings
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-700 tabular-nums">
                    {user.activitySummary?.activeListings ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Enquiries
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-p25-neutral-900 tabular-nums">
                    {user.activitySummary?.enquiryCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Shortlisted
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-p25-neutral-900 tabular-nums">
                    {user.activitySummary?.savedPropertyCount ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-burgundy-700">
                  Identity &amp; Contact Verification
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="flex items-start gap-2">
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <div className="min-w-0">
                      <dt className="text-slate-blue-700">Email</dt>
                      <dd className="mt-0.5 break-all font-semibold text-p25-neutral-900">
                        {user.email}
                      </dd>
                      <span className="text-[11px] text-slate-blue-700">
                        {user.emailVerifiedAt ? "Verified" : "Pending verification"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <div>
                      <dt className="text-slate-blue-700">Mobile Number</dt>
                      <dd className="mt-0.5 font-semibold text-p25-neutral-900">
                        {maskPhoneSummary(user.phone)}
                      </dd>
                      <span className="text-[11px] text-slate-blue-700">
                        {user.phoneVerifiedAt ? "Verified" : "Unverified"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <div>
                      <dt className="text-slate-blue-700">Preferred City</dt>
                      <dd className="mt-0.5 font-semibold text-p25-neutral-900">
                        {user.profile?.preferredCity ?? "Not specified"}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <div>
                      <dt className="text-slate-blue-700">Registered / Last Login</dt>
                      <dd className="mt-0.5 font-semibold text-p25-neutral-900">
                        {formatIstShortDate(user.createdAt)} ·{" "}
                        {user.lastLoginAt ? formatIstShortDate(user.lastLoginAt) : "No login yet"}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-burgundy-700">
                  Active Platform Roles
                </h3>
                <div className="mt-2.5">
                  <RoleBadgeList roles={activeRoles} maxVisible={8} />
                </div>
              </div>
            </div>
          ) : tab === "verification" ? (
            user.businessVerification.length === 0 ? (
              <AdminEmptyPanel
                icon={<FileText className="h-5 w-5" aria-hidden="true" />}
                title="No business verification submitted"
                description="This account has not submitted a broker or builder verification application."
              />
            ) : (
              <div className="space-y-4">
                {user.businessVerification.map((rec, idx) => (
                  <div
                    key={rec.id ?? `${rec.type}-${idx}`}
                    className="space-y-3 rounded-xl border border-p25-neutral-200 bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-burgundy-700">
                          {rec.type} Verification
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-blue-700">
                          Submitted: {formatIstDateTime(rec.submittedAt)}
                        </p>
                      </div>
                      <AdminFamilyStatusBadge status={rec.status} family="verification" />
                    </div>
                    <VerificationDetailsViewer details={rec.details} compact />
                    {rec.decisionReason ? (
                      <p className="rounded-lg border border-p25-neutral-200 bg-ivory-50 p-2.5 text-xs text-p25-neutral-900">
                        <strong>Decision note:</strong> {rec.decisionReason}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )
          ) : tab === "properties" ? (
            !user.recentProperties || user.recentProperties.length === 0 ? (
              <AdminEmptyPanel
                icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                title="No associated property listings"
                description="Properties submitted or managed by this account will appear here."
              />
            ) : (
              <div className="divide-y divide-p25-neutral-200 rounded-xl border border-p25-neutral-200 bg-surface">
                {user.recentProperties.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-p25-neutral-900">
                        {prop.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-blue-700">
                        {prop.locality}, {prop.city} ·{" "}
                        <span className="font-mono">{prop.referenceCode}</span> ·{" "}
                        {prop.price > 0 ? formatIndianPrice(prop.price).compactFormatted : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <AdminFamilyStatusBadge status={prop.status} family="publication" />
                      <Button asChild variant="outline" size="sm" className="h-7 px-2 text-[11px]">
                        <Link href={`/admin/properties/${prop.id}`} onClick={onClose}>
                          Inspect
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <AdminAuditTimeline items={user.auditLogs ?? []} />
          )}
        </div>
      ) : null}
    </AdminSlideDrawer>
  );
}
