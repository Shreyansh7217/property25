"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { evaluatePasswordPolicy } from "@/components/account/account-settings-utils";
import { maskPhoneNumber } from "@/components/auth/auth-inputs";
import {
  OwnerPageHeader,
  OwnerPrivacyAssuranceBanner,
  OwnerSectionCard,
  OwnerStatusBadge,
  resolveOwnerVerificationBadge,
} from "@/components/owner/owner-workspace-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export type OwnerSettingsTabId =
  | "notifications"
  | "privacy"
  | "verification"
  | "security";

export interface OwnerSettingsAccountContext {
  fullName: string;
  email: string;
  emailVerifiedAt: string | null;
  phone: string | null;
  phoneVerifiedAt: string | null;
  status?: string | null;
  publicIdentifier?: string | null;
  verification?: {
    type?: string | null;
    status?: string | null;
    submittedAt?: string | null;
    reviewedAt?: string | null;
    decisionReason?: string | null;
  } | null;
}

export interface OwnerSettingsConsoleProps {
  initialSettings: {
    emailEnquiries: boolean;
    emailSavedSearches: boolean;
    productUpdates: boolean;
    securityAlerts: boolean;
    publicContactPreference: PublicContactPreferenceValue;
    showPublicProfile: boolean;
  };
  accountContext?: OwnerSettingsAccountContext;
  initialTab?: OwnerSettingsTabId;
}

const SETTINGS_NAV: ReadonlyArray<{
  id: OwnerSettingsTabId;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "notifications",
    label: "Notification Preferences",
    shortLabel: "Notifications",
    description: "Email & in-app alerts",
    icon: Bell,
  },
  {
    id: "privacy",
    label: "Privacy & Contact",
    shortLabel: "Privacy",
    description: "Public page & contact",
    icon: Eye,
  },
  {
    id: "verification",
    label: "Verification Status",
    shortLabel: "Verification",
    description: "Email, mobile & review",
    icon: UserCheck,
  },
  {
    id: "security",
    label: "Security & Sessions",
    shortLabel: "Security",
    description: "Password & sessions",
    icon: ShieldCheck,
  },
];

export function OwnerSettingsConsole({
  initialSettings,
  accountContext,
  initialTab = "notifications",
}: OwnerSettingsConsoleProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<OwnerSettingsTabId>(initialTab);
  const [savedSnapshot, setSavedSnapshot] = React.useState(initialSettings);
  const [settings, setSettings] = React.useState(initialSettings);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Real Change Password state backed by PUT /api/account/password
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showCurrentPassword, setShowCurrentPassword] = React.useState(false);
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [passwordSaving, setPasswordSaving] = React.useState(false);
  const [passwordFeedback, setPasswordFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isDirty = React.useMemo(
    () =>
      settings.emailEnquiries !== savedSnapshot.emailEnquiries ||
      settings.emailSavedSearches !== savedSnapshot.emailSavedSearches ||
      settings.productUpdates !== savedSnapshot.productUpdates ||
      settings.securityAlerts !== savedSnapshot.securityAlerts ||
      settings.publicContactPreference !== savedSnapshot.publicContactPreference ||
      settings.showPublicProfile !== savedSnapshot.showPublicProfile,
    [savedSnapshot, settings]
  );

  const passwordChecks = React.useMemo(
    () => evaluatePasswordPolicy(newPassword, confirmPassword),
    [confirmPassword, newPassword]
  );

  async function savePreferences(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/owner/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not save owner settings. Your selections remain intact.",
        });
        return;
      }
      setSavedSnapshot(settings);
      setFeedback({
        type: "success",
        text: "Owner alert and privacy settings updated.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving settings. Your selections remain intact.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent) {
    event.preventDefault();
    if (passwordSaving) return;
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }
    setPasswordSaving(true);
    setPasswordFeedback(null);
    try {
      const res = await fetch("/api/account/password", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordFeedback({
          type: "error",
          text: body.message ?? "Password could not be updated. Check your current password and try again.",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: "Password updated successfully. Redirecting you to sign in again...",
      });
      router.replace("/login?passwordUpdated=1");
    } catch {
      setPasswordFeedback({
        type: "error",
        text: "Network error while updating password. Please try again.",
      });
    } finally {
      setPasswordSaving(false);
    }
  }

  const verificationMeta = resolveOwnerVerificationBadge(
    accountContext?.verification?.status
  );

  return (
    <div className="mx-auto max-w-[1040px] space-y-6" data-testid="owner-settings-console">
      <OwnerPageHeader
        eyebrow="Owner Preferences & Security"
        title="Account settings"
        description="Manage notification channels, public listing privacy, verification visibility, and account security from one structured workspace."
        badges={
          isDirty ? (
            <OwnerStatusBadge label="Unsaved changes" tone="warning" icon="pending" />
          ) : (
            <OwnerStatusBadge label="Synced" tone="success" icon="verified" />
          )
        }
        actions={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
          >
            <Link href="/dashboard/owner/profile">
              <span>Edit Owner Profile</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {/* 2-Column Structured Settings Workspace (Prompt 40 — Section 24) */}
      <div className="grid gap-6 lg:grid-cols-[236px_minmax(0,1fr)] lg:items-start">
        {/* Settings Section Navigation */}
        <nav
          aria-label="Owner settings sections"
          className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:sticky lg:top-24 lg:flex-col lg:gap-1 lg:rounded-2xl lg:border lg:border-border lg:bg-surface lg:p-2.5 lg:shadow-subtle"
        >
          {SETTINGS_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`owner-settings-tab-${item.id}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3.5 lg:w-full lg:border-transparent",
                  active
                    ? "border-primary/25 bg-primary text-primary-foreground shadow-subtle lg:border-primary/25"
                    : "border-border bg-surface text-foreground hover:bg-background lg:bg-transparent"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-primary-foreground" : "text-slate-blue-700"
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold lg:text-[13px]">
                    <span className="hidden lg:inline">{item.label}</span>
                    <span className="lg:hidden">{item.shortLabel}</span>
                  </span>
                  <span
                    className={cn(
                      "hidden truncate text-[11px] lg:block",
                      active ? "text-primary-foreground/80" : "text-muted-foreground"
                    )}
                  >
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active Settings Content Panel */}
        <div className="min-w-0 max-w-[800px] space-y-6">
          {/* TAB 1 — NOTIFICATION PREFERENCES */}
          {activeTab === "notifications" ? (
            <form onSubmit={(e) => void savePreferences(e)} className="space-y-6">
              <OwnerSectionCard
                title="Essential Property & Account Alerts"
                description="Recommended alerts covering inbound buyer enquiries, moderation outcomes, and account security notices."
                icon={<Bell className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="space-y-3">
                  {(
                    [
                      {
                        key: "emailEnquiries" as const,
                        title: "Buyer & Tenant Enquiries",
                        description:
                          "Notify me by email and in-app when a prospective buyer or tenant submits an enquiry on my properties.",
                      },
                      {
                        key: "securityAlerts" as const,
                        title: "Moderation & Account Security Alerts",
                        description:
                          "Receive notices when a listing is approved, needs changes, expires, or when password/security changes occur.",
                      },
                    ] as const
                  ).map((row) => (
                    <div
                      key={row.key}
                      className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-4"
                    >
                      <div className="space-y-0.5">
                        <label
                          htmlFor={`setting-${row.key}`}
                          className="block cursor-pointer text-sm font-semibold text-foreground"
                        >
                          {row.title}
                        </label>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {row.description}
                        </p>
                      </div>
                      <Switch
                        id={`setting-${row.key}`}
                        checked={settings[row.key]}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({ ...prev, [row.key]: checked }))
                        }
                        aria-label={row.title}
                      />
                    </div>
                  ))}
                </div>
              </OwnerSectionCard>

              <OwnerSectionCard
                title="Optional Digests & Product Updates"
                description="Optional communications remain strictly opt-in and can be turned off anytime."
                icon={<Mail className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="space-y-3">
                  {(
                    [
                      {
                        key: "emailSavedSearches" as const,
                        title: "Saved Search & Market Digests",
                        description:
                          "Receive periodic updates on your saved property searches across your selected cities.",
                      },
                      {
                        key: "productUpdates" as const,
                        title: "Property25 Feature Updates",
                        description:
                          "Occasional announcements when new verified Owner Dashboard tools launch.",
                      },
                    ] as const
                  ).map((row) => (
                    <div
                      key={row.key}
                      className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-4"
                    >
                      <div className="space-y-0.5">
                        <label
                          htmlFor={`setting-${row.key}`}
                          className="block cursor-pointer text-sm font-semibold text-foreground"
                        >
                          {row.title}
                        </label>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {row.description}
                        </p>
                      </div>
                      <Switch
                        id={`setting-${row.key}`}
                        checked={settings[row.key]}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({ ...prev, [row.key]: checked }))
                        }
                        aria-label={row.title}
                      />
                    </div>
                  ))}

                  <div className="rounded-xl border border-border/80 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">Supported channels:</span>{" "}
                    In-app notifications and email alerts are operational today. Automated SMS
                    and WhatsApp notification channels are not active yet and remain locked.
                  </div>
                </div>
              </OwnerSectionCard>

              {feedback ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={cn(
                    "flex items-start gap-2.5 rounded-xl border p-3.5 text-sm",
                    feedback.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-destructive/30 bg-destructive/10 text-destructive"
                  )}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              ) : null}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                {isDirty ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => {
                      setSettings(savedSnapshot);
                      setFeedback(null);
                    }}
                    className="h-11 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Discard</span>
                  </Button>
                ) : null}
                <Button
                  type="submit"
                  disabled={saving}
                  className="h-11 gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>Save Owner Settings</span>
                </Button>
              </div>
            </form>
          ) : null}

          {/* TAB 2 — PRIVACY & CONTACT */}
          {activeTab === "privacy" ? (
            <form onSubmit={(e) => void savePreferences(e)} className="space-y-6">
              <OwnerSectionCard
                title="Listing Contact & Public Visibility"
                description="Choose how prospective buyers reach you and whether your public owner listing page is active."
                icon={<Eye className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-contact-mode"
                      className="block text-[13px] font-semibold text-foreground"
                    >
                      Default Listing Contact Mode
                    </label>
                    <select
                      id="settings-contact-mode"
                      value={settings.publicContactPreference}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          publicContactPreference: e.target
                            .value as PublicContactPreferenceValue,
                        }))
                      }
                      className="h-11 w-full rounded-xl border border-input bg-surface px-3.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                    >
                      <option value="ENQUIRY_AND_PHONE">
                        Platform Enquiry &amp; Callback Request
                      </option>
                      <option value="ENQUIRY_ONLY">
                        Platform Enquiry Form Only (Most Private)
                      </option>
                      <option value="PHONE_ONLY">Verified Callback Preference</option>
                    </select>
                  </div>

                  <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-4">
                    <div className="space-y-0.5">
                      <label
                        htmlFor="settings-show-public-profile"
                        className="block cursor-pointer text-sm font-semibold text-foreground"
                      >
                        Show Public Owner Advertiser Profile Page
                      </label>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Lets buyers browse all your active Property25 listings from your public owner profile link.
                      </p>
                    </div>
                    <Switch
                      id="settings-show-public-profile"
                      checked={settings.showPublicProfile}
                      onCheckedChange={(checked) =>
                        setSettings((prev) => ({ ...prev, showPublicProfile: checked }))
                      }
                      aria-label="Show Public Owner Advertiser Profile Page"
                    />
                  </div>

                  <OwnerPrivacyAssuranceBanner />

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <Link
                      href="/privacy"
                      className="inline-flex items-center gap-1 font-semibold text-slate-blue-700 hover:text-primary hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Privacy Policy</span>
                    </Link>
                    <Link
                      href="/terms"
                      className="inline-flex items-center gap-1 font-semibold text-slate-blue-700 hover:text-primary hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Terms &amp; Conditions</span>
                    </Link>
                  </div>

                  {feedback ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border p-3.5 text-sm",
                        feedback.type === "success"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-destructive/30 bg-destructive/10 text-destructive"
                      )}
                    >
                      {feedback.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                  ) : null}

                  <div className="flex flex-col-reverse gap-2 border-t border-border/80 pt-4 sm:flex-row sm:justify-end">
                    {isDirty ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={saving}
                        onClick={() => {
                          setSettings(savedSnapshot);
                          setFeedback(null);
                        }}
                        className="h-11 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Discard</span>
                      </Button>
                    ) : null}
                    <Button
                      type="submit"
                      disabled={saving}
                      className="h-11 gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : null}
                      <span>Save Privacy Settings</span>
                    </Button>
                  </div>
                </div>
              </OwnerSectionCard>
            </form>
          ) : null}

          {/* TAB 3 — VERIFICATION & TRUST */}
          {activeTab === "verification" ? (
            <div className="space-y-6">
              <OwnerSectionCard
                title="Contact & Account Verification Status"
                description="Displays only verified records stored on your account. Email verification is kept strictly separate from property ownership verification."
                icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="divide-y divide-border/80">
                  {/* Email Verification Row */}
                  <div className="flex flex-col justify-between gap-3 py-4 first:pt-0 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-slate-blue-700">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Email Address Verification
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {accountContext?.email || "Managed through your signed-in account"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <OwnerStatusBadge
                        label={
                          accountContext?.emailVerifiedAt ? "Verified" : "Unverified"
                        }
                        tone={accountContext?.emailVerifiedAt ? "success" : "warning"}
                        icon={accountContext?.emailVerifiedAt ? "verified" : "pending"}
                      />
                      {!accountContext?.emailVerifiedAt ? (
                        <Button asChild size="sm" variant="outline" className="h-9 text-xs">
                          <Link href="/dashboard/settings">Verify Email</Link>
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {/* Mobile Verification Row */}
                  <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-slate-blue-700">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Mobile Number Verification
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {accountContext?.phone
                            ? maskPhoneNumber(accountContext.phone)
                            : "No mobile number saved on your owner profile yet."}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <OwnerStatusBadge
                        label={
                          accountContext?.phoneVerifiedAt
                            ? "Verified"
                            : accountContext?.phone
                              ? "Unverified"
                              : "Not Added"
                        }
                        tone={
                          accountContext?.phoneVerifiedAt
                            ? "success"
                            : accountContext?.phone
                              ? "warning"
                              : "neutral"
                        }
                        icon={
                          accountContext?.phoneVerifiedAt
                            ? "verified"
                            : accountContext?.phone
                              ? "pending"
                              : "info"
                        }
                      />
                      <Button asChild size="sm" variant="outline" className="h-9 text-xs">
                        <Link href="/dashboard/profile">
                          {accountContext?.phoneVerifiedAt ? "Manage" : "Verify Mobile"}
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {/* Owner Verification Record Row */}
                  <div className="flex flex-col justify-between gap-3 py-4 last:pb-0 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-slate-blue-700">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                          Self-Owner Identity &amp; Ownership Review
                        </p>
                        <p className="max-w-lg text-xs leading-relaxed text-muted-foreground">
                          Self-Owners can post and manage properties directly without uploading
                          government IDs (Aadhaar/PAN). Every submitted property undergoes
                          standard moderation review before appearing on Property25.
                        </p>
                        {accountContext?.verification?.decisionReason ? (
                          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                            Reviewer note: {accountContext.verification.decisionReason}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <OwnerStatusBadge
                      label={verificationMeta.label}
                      tone={verificationMeta.tone}
                      icon={verificationMeta.icon}
                    />
                  </div>
                </div>
              </OwnerSectionCard>
            </div>
          ) : null}

          {/* TAB 4 — SECURITY & SESSIONS */}
          {activeTab === "security" ? (
            <div className="space-y-6">
              <OwnerSectionCard
                title="Change Account Password"
                description="Updating your password invalidates active sessions so you sign back in cleanly."
                icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
              >
                <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="owner-current-password"
                      className="block text-[13px] font-semibold text-foreground"
                    >
                      Current Password
                    </label>
                    <div className="relative">
                      <Input
                        id="owner-current-password"
                        type={showCurrentPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="h-11 rounded-xl bg-surface pr-10 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword((v) => !v)}
                        aria-label={
                          showCurrentPassword ? "Hide current password" : "Show current password"
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="owner-new-password"
                        className="block text-[13px] font-semibold text-foreground"
                      >
                        New Password
                      </label>
                      <div className="relative">
                        <Input
                          id="owner-new-password"
                          type={showNewPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="h-11 rounded-xl bg-surface pr-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((v) => !v)}
                          aria-label={
                            showNewPassword ? "Hide new password" : "Show new password"
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="owner-confirm-password"
                        className="block text-[13px] font-semibold text-foreground"
                      >
                        Confirm New Password
                      </label>
                      <Input
                        id="owner-confirm-password"
                        type={showNewPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="h-11 rounded-xl bg-surface text-sm"
                      />
                    </div>
                  </div>

                  {newPassword.length > 0 ? (
                    <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-border/80 bg-background/60 p-3 text-xs sm:grid-cols-2">
                      {passwordChecks.items.map((rule) => (
                        <div key={rule.id} className="flex items-center gap-2">
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full",
                              rule.met
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-border text-muted-foreground"
                            )}
                          >
                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                          <span
                            className={
                              rule.met ? "text-foreground" : "text-muted-foreground"
                            }
                          >
                            {rule.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {passwordFeedback ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border p-3.5 text-sm",
                        passwordFeedback.type === "success"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-destructive/30 bg-destructive/10 text-destructive"
                      )}
                    >
                      {passwordFeedback.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{passwordFeedback.text}</span>
                    </div>
                  ) : null}

                  <div className="flex justify-end pt-1">
                    <Button
                      type="submit"
                      disabled={passwordSaving}
                      className="h-11 gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      {passwordSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Lock className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Update Password</span>
                    </Button>
                  </div>
                </form>
              </OwnerSectionCard>

              <OwnerSectionCard
                title="Sessions, Email Changes & Account Management"
                description="Use Property25's verified account controls to inspect active devices, change your login email, or request account deactivation."
                icon={<Laptop className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/dashboard/sessions"
                    className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/35 hover:bg-background"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground group-hover:text-primary">
                          <Laptop className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                          <span>Active Sessions</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Inspect signed-in browser sessions and sign out unrecognized devices.
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/dashboard/settings"
                    className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/35 hover:bg-background"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground group-hover:text-primary">
                          <ShieldCheck className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                          <span>Email &amp; Account Deactivation</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Update your primary email with verification or manage account deactivation.
                      </p>
                    </div>
                  </Link>
                </div>
              </OwnerSectionCard>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
