"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Building2,
  CheckCircle2,
  Circle,
  Clock3,
  Laptop,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { maskPhoneNumber } from "@/components/auth/auth-inputs";
import { cn } from "@/lib/utils/cn";
import {
  evaluatePasswordPolicy,
  formatAccountDate,
  formatAccountDateTime,
  formatRoleLabel,
  getInitials,
  getVerificationStatusMeta,
} from "./account-settings-utils";

export type AccountSettingsSectionKey =
  | "profile"
  | "security"
  | "sessions"
  | "notifications";

interface SettingsNavItem {
  key: AccountSettingsSectionKey;
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ACCOUNT_SETTINGS_NAV: SettingsNavItem[] = [
  {
    key: "profile",
    href: "/dashboard/profile",
    label: "Personal Profile",
    shortLabel: "Profile",
    description: "Identity, city & verification",
    icon: UserRound,
  },
  {
    key: "security",
    href: "/dashboard/settings",
    label: "Security & Privacy",
    shortLabel: "Security",
    description: "Email, password & data",
    icon: Lock,
  },
  {
    key: "sessions",
    href: "/dashboard/sessions",
    label: "Active Sessions",
    shortLabel: "Sessions",
    description: "Signed-in devices",
    icon: Laptop,
  },
  {
    key: "notifications",
    href: "/dashboard/settings/notifications",
    label: "Notifications",
    shortLabel: "Notifications",
    description: "Channels & quiet hours",
    icon: Bell,
  },
];

export interface AccountSettingsLayoutProps {
  activeSection: AccountSettingsSectionKey;
  title: string;
  description: string;
  accountType?: string | null;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
  /** Optional override for dev showroom preview so clicking tabs can switch locally instead of navigating. */
  onSelectSection?: (section: AccountSettingsSectionKey) => void;
}

export function AccountSettingsLayout({
  activeSection,
  title,
  description,
  accountType,
  children,
  headerAction,
  onSelectSection,
}: AccountSettingsLayoutProps) {
  const pathname = usePathname();

  const roleWorkspaceShortcut = React.useMemo(() => {
    if (accountType === "OWNER") {
      return {
        label: "Owner profile & listing settings",
        href: "/dashboard/owner/profile",
      };
    }
    if (accountType === "BROKER") {
      return {
        label: "Broker profile & verification",
        href: "/dashboard/broker/profile",
      };
    }
    if (accountType === "BUILDER") {
      return {
        label: "Developer organization profile",
        href: "/dashboard/builder/profile",
      };
    }
    return null;
  }, [accountType]);

  return (
    <div className="property25-theme w-full max-w-[960px] space-y-6 text-foreground">
      {/* Page Header */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Account Settings</span>
              </span>
              {accountType ? (
                <Badge variant="secondary" className="text-[11px]">
                  {formatRoleLabel(accountType)}
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
          {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
        </div>

        {/* Unified Settings Sub-Navigation (2x2 clean grid on narrow mobile so all 4 sections stay visible; horizontal bar on sm+) */}
        <nav
          aria-label="Account settings sections"
          className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-4 sm:flex sm:flex-wrap sm:gap-2"
        >
          {ACCOUNT_SETTINGS_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeSection === item.key || pathname === item.href;

            const classes = cn(
              "group inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:justify-start sm:px-3.5 sm:text-sm",
              isActive
                ? "border-primary/30 bg-primary text-primary-foreground shadow-subtle"
                : "border-border/60 bg-warm/60 text-foreground hover:border-border hover:bg-warm"
            );

            if (onSelectSection) {
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelectSection(item.key)}
                  className={classes}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-primary-foreground" : "text-primary"
                    )}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.shortLabel}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.key}
                href={item.href}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={classes}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-primary-foreground" : "text-primary"
                  )}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        {roleWorkspaceShortcut ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-warm/50 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span>
                Manage your public listing profile and role-specific preferences in your role workspace.
              </span>
            </span>
            <Link
              href={roleWorkspaceShortcut.href}
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
            >
              <span>{roleWorkspaceShortcut.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </div>

      {/* Main Content Stack */}
      <div className="space-y-6">{children}</div>
    </div>
  );
}

export interface AccountProfileSummaryProps {
  fullName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  accountType: string;
  accountStatus?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt?: string | Date | null;
  lastLoginAt?: string | Date | null;
}

export function AccountProfileSummary({
  fullName,
  email,
  phone,
  avatarUrl,
  accountType,
  accountStatus,
  emailVerified,
  phoneVerified,
  createdAt,
  lastLoginAt,
}: AccountProfileSummaryProps) {
  const initials = getInitials(fullName);
  const maskedPhone = phone ? maskPhoneNumber(phone) : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar className="h-14 w-14 border-2 border-primary/20 bg-primary-subtle sm:h-[72px] sm:w-[72px]">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={`${fullName} profile avatar`} />
            ) : null}
            <AvatarFallback className="bg-primary-subtle font-display text-lg font-bold text-primary sm:text-xl">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-xl font-bold text-foreground sm:text-[22px]">
                {fullName || "Property25 Member"}
              </h2>
              <Badge variant="warm">{formatRoleLabel(accountType)}</Badge>
              {accountStatus === "ACTIVE" ? (
                <Badge variant="success">Active</Badge>
              ) : accountStatus ? (
                <VerificationStatusBadge status={accountStatus} />
              ) : null}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                <span className="truncate font-medium text-foreground">{email}</span>
                {typeof emailVerified === "boolean" ? (
                  <VerificationStatusBadge
                    status={emailVerified ? "VERIFIED" : "UNVERIFIED"}
                    compact
                  />
                ) : null}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                <span>{maskedPhone ?? "Mobile not added"}</span>
                {phone ? (
                  <VerificationStatusBadge
                    status={phoneVerified ? "VERIFIED" : "UNVERIFIED"}
                    compact
                  />
                ) : null}
              </span>
            </div>
          </div>
        </div>

        {(createdAt || lastLoginAt) && (
          <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted-foreground sm:flex-col sm:items-end sm:gap-1 sm:border-t-0 sm:pt-0 sm:text-right">
            {createdAt ? (
              <span className="tabular-nums">
                Member since{" "}
                <strong className="font-semibold text-foreground">
                  {formatAccountDate(createdAt)}
                </strong>
              </span>
            ) : null}
            {lastLoginAt ? (
              <span className="tabular-nums">
                Last sign-in{" "}
                <strong className="font-semibold text-foreground">
                  {formatAccountDateTime(lastLoginAt)}
                </strong>
              </span>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

export interface SettingsSectionProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  tone?: "default" | "danger";
  children: React.ReactNode;
  className?: string;
}

export function SettingsSection({
  id,
  eyebrow,
  title,
  description,
  action,
  tone = "default",
  children,
  className,
}: SettingsSectionProps) {
  return (
    <section
      id={id}
      className={cn(
        "rounded-2xl border bg-surface p-5 shadow-subtle sm:p-7",
        tone === "danger" ? "border-destructive/30" : "border-border",
        className
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? (
            <p
              className={cn(
                "text-[11px] font-bold uppercase tracking-[0.16em]",
                tone === "danger" ? "text-destructive" : "text-primary"
              )}
            >
              {eyebrow}
            </p>
          ) : null}
          <h2 className="mt-1 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  );
}

export interface SettingsRowProps {
  label: string;
  description?: string;
  badge?: React.ReactNode;
  value?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function SettingsRow({
  label,
  description,
  badge,
  value,
  action,
  className,
}: SettingsRowProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          {badge}
        </div>
        {description ? (
          <p className="text-xs leading-5 text-muted-foreground sm:text-sm">
            {description}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        {value ? (
          <div className="text-sm font-medium text-foreground">{value}</div>
        ) : null}
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}

export function VerificationStatusBadge({
  status,
  compact = false,
}: {
  status: string | null | undefined;
  compact?: boolean;
}) {
  const meta = getVerificationStatusMeta(status);
  const Icon =
    meta.tone === "success"
      ? CheckCircle2
      : meta.tone === "warning"
        ? Clock3
        : meta.tone === "destructive"
          ? XCircle
          : Circle;

  return (
    <Badge
      variant={meta.tone}
      className={cn(compact && "px-2 py-0 text-[11px]")}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}

export interface SettingsSaveBarProps {
  isDirty: boolean;
  busy: boolean;
  onDiscard?: () => void;
  submitLabel?: string;
  loadingLabel?: string;
  alwaysEnabled?: boolean;
  borderless?: boolean;
  secondaryAction?: React.ReactNode;
}

export function SettingsSaveBar({
  isDirty,
  busy,
  onDiscard,
  submitLabel = "Save changes",
  loadingLabel = "Saving…",
  alwaysEnabled = false,
  borderless = false,
  secondaryAction,
}: SettingsSaveBarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        !borderless && "border-t border-border pt-5"
      )}
    >
      <div className="flex items-center gap-2 text-xs">
        {isDirty ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1 font-semibold text-warning"
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-warning"
              aria-hidden="true"
            />
            <span>Unsaved changes</span>
          </span>
        ) : (
          <span className="text-muted-foreground">
            All changes are up to date.
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {secondaryAction}
        {onDiscard && isDirty ? (
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={busy}
            onClick={onDiscard}
          >
            Discard
          </Button>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          size="default"
          isLoading={busy}
          loadingText={loadingLabel}
          disabled={busy || (!alwaysEnabled && !isDirty)}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

export function PasswordRequirementsChecklist({
  password,
  confirmPassword,
  className,
}: {
  password: string;
  confirmPassword?: string;
  className?: string;
}) {
  const { items } = evaluatePasswordPolicy(password, confirmPassword);
  const started = password.length > 0 || (confirmPassword?.length ?? 0) > 0;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-warm/50 p-3.5",
        className
      )}
    >
      <p className="text-xs font-semibold text-foreground">
        Password requirements
      </p>
      <ul
        aria-label="Password requirements"
        className="mt-2 grid gap-1.5 sm:grid-cols-2"
      >
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex items-center gap-2 text-xs transition-colors",
              item.met
                ? "font-medium text-success"
                : started
                  ? "text-foreground"
                  : "text-muted-foreground"
            )}
          >
            {item.met ? (
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-success"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="h-3.5 w-3.5 shrink-0 text-border-strong"
                aria-hidden="true"
              />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface DestructiveConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  consequences?: string[];
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function DestructiveConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  consequences,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
}: DestructiveConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="property25-theme z-[55] max-w-md rounded-2xl border border-border bg-surface p-6 shadow-modal">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-destructive/25 bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <AlertDialogTitle className="font-display text-lg font-bold text-foreground">
              {title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-6 text-muted-foreground">
              {description}
            </AlertDialogDescription>
          </div>
        </div>

        {consequences && consequences.length > 0 ? (
          <ul className="space-y-1.5 rounded-xl border border-border bg-warm/60 p-3.5 text-xs leading-5 text-foreground">
            {consequences.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-destructive"
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-2 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild>
            <Button type="button" variant="outline" size="default" disabled={busy}>
              {cancelLabel}
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              type="button"
              variant="destructive"
              size="default"
              isLoading={busy}
              loadingText="Working…"
              onClick={(event) => {
                event.preventDefault();
                void onConfirm();
              }}
            >
              {confirmLabel}
            </Button>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function SettingsListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      aria-label="Loading account settings"
      aria-busy="true"
      className="divide-y divide-border"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
        >
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
