"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Database,
  ExternalLink,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  AccountSettingsLayout,
  DestructiveConfirmDialog,
  PasswordRequirementsChecklist,
  SettingsListSkeleton,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
  VerificationStatusBadge,
  type AccountSettingsSectionKey,
} from "@/components/account/account-settings-primitives";
import {
  formatAccountDate,
  formatAccountDateTime,
} from "@/components/account/account-settings-utils";
import { maskPhoneNumber, PasswordInputField } from "@/components/auth/auth-inputs";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field as FieldGroup, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { AccountPrivacySummaryDto } from "@/modules/auth/account-service";

type Preferences = {
  emailEnquiries: boolean;
  emailSavedSearches: boolean;
  productUpdates: boolean;
  securityAlerts: boolean;
};

export interface AccountSettingsMeta {
  accountType?: string | null;
  emailVerified?: boolean;
  phone?: string | null;
  phoneVerified?: boolean;
  isAdmin?: boolean;
  createdAt?: string | Date | null;
  lastLoginAt?: string | Date | null;
}

const notificationOptions: Array<
  ["emailEnquiries" | "emailSavedSearches" | "productUpdates", string, string]
> = [
  [
    "emailEnquiries",
    "Enquiries & replies",
    "Receive emails when buyers, owners, or brokers reply to your enquiries.",
  ],
  [
    "emailSavedSearches",
    "Saved searches",
    "Receive email alerts for matching listings in your saved searches.",
  ],
  [
    "productUpdates",
    "Product updates",
    "Occasional property25 announcements and feature releases (separate optional consent).",
  ],
];

export function AccountSettings({
  email,
  preferences,
  accountMeta,
  onSelectSection,
}: {
  email: string;
  preferences: Preferences | null;
  accountMeta?: AccountSettingsMeta;
  onSelectSection?: (section: AccountSettingsSectionKey) => void;
}) {
  const defaultPrefs: Preferences = React.useMemo(
    () =>
      preferences ?? {
        emailEnquiries: true,
        emailSavedSearches: true,
        productUpdates: false,
        securityAlerts: true,
      },
    [preferences]
  );

  // Notification summary state
  const [savedPrefs, setSavedPrefs] = React.useState<Preferences>(defaultPrefs);
  const [prefs, setPrefs] = React.useState<Preferences>(defaultPrefs);
  const [prefsBusy, setPrefsBusy] = React.useState(false);
  const [prefsStatus, setPrefsStatus] = React.useState("");
  const [prefsError, setPrefsError] = React.useState("");

  // Email change state
  const [emailValue, setEmailValue] = React.useState("");
  const [emailBusy, setEmailBusy] = React.useState(false);
  const [emailStatus, setEmailStatus] = React.useState("");
  const [emailError, setEmailError] = React.useState("");

  // Password change state
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const [passwordBusy, setPasswordBusy] = React.useState(false);
  const [passwordStatus, setPasswordStatus] = React.useState("");
  const [passwordError, setPasswordError] = React.useState("");
  const [passwordDone, setPasswordDone] = React.useState(false);

  // Privacy summary state
  const [privacySummary, setPrivacySummary] =
    React.useState<AccountPrivacySummaryDto | null>(null);
  const [privacyLoading, setPrivacyLoading] = React.useState(false);
  const [privacyError, setPrivacyError] = React.useState("");

  // Account deactivation state
  const [deactivatedDone, setDeactivatedDone] = React.useState(false);
  const [deactivatePassword, setDeactivatePassword] = React.useState("");
  const [deactivatePasswordVisible, setDeactivatePasswordVisible] =
    React.useState(false);
  const [deactivateReason, setDeactivateReason] = React.useState("");
  const [confirmDeactivate, setConfirmDeactivate] = React.useState(false);
  const [deactivateDialogOpen, setDeactivateDialogOpen] = React.useState(false);
  const [deactivateBusy, setDeactivateBusy] = React.useState(false);
  const [deactivateStatus, setDeactivateStatus] = React.useState("");
  const [deactivateError, setDeactivateError] = React.useState("");

  const prefsDirty = React.useMemo(
    () =>
      prefs.emailEnquiries !== savedPrefs.emailEnquiries ||
      prefs.emailSavedSearches !== savedPrefs.emailSavedSearches ||
      prefs.productUpdates !== savedPrefs.productUpdates,
    [prefs, savedPrefs]
  );

  async function saveEmailPreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prefsBusy) return;
    setPrefsBusy(true);
    setPrefsError("");
    setPrefsStatus("");
    try {
      const response = await fetch("/api/account/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(
          result.message ?? "Notification preferences could not be saved."
        );
      }
      setSavedPrefs(prefs);
      setPrefsStatus("Email notification preferences saved.");
    } catch (reason) {
      setPrefsError(
        reason instanceof Error
          ? reason.message
          : "Notification preferences could not be saved."
      );
    } finally {
      setPrefsBusy(false);
    }
  }

  async function submitEmailChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emailBusy) return;
    setEmailBusy(true);
    setEmailError("");
    setEmailStatus("");
    try {
      const response = await fetch("/api/account/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailValue.trim() }),
      });
      const result = (await response.json()) as {
        message?: string;
        deliveryStatus?: string;
      };
      if (!response.ok) {
        throw new Error(
          result.message ?? "Email confirmation could not be requested."
        );
      }
      setEmailStatus(
        result.deliveryStatus === "dev_capture"
          ? "Confirmation requested. A confirmation message was captured in the local mail inbox."
          : result.deliveryStatus === "sent"
            ? "Confirmation requested. Check your new inbox to verify the address."
            : "Confirmation requested. Verify the new address once email delivery is available."
      );
      setEmailValue("");
    } catch (reason) {
      setEmailError(
        reason instanceof Error
          ? reason.message
          : "Email confirmation could not be requested."
      );
    } finally {
      setEmailBusy(false);
    }
  }

  async function submitPasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordBusy) return;
    setPasswordError("");
    setPasswordStatus("");

    if (newPassword.trim().length < 12) {
      setPasswordError("Use at least 12 non-space characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setPasswordBusy(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const result = (await response.json()) as {
        message?: string;
        signInRequired?: boolean;
      };
      if (!response.ok) {
        throw new Error(result.message ?? "Password could not be updated.");
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus(
        "Your password has been updated and all active sessions have been signed out."
      );
      if (result.signInRequired !== false) {
        setPasswordDone(true);
      }
    } catch (reason) {
      setPasswordError(
        reason instanceof Error
          ? reason.message
          : "Password could not be updated."
      );
    } finally {
      setPasswordBusy(false);
    }
  }

  async function loadPrivacySummary() {
    if (privacyLoading) return;
    setPrivacyLoading(true);
    setPrivacyError("");
    try {
      const res = await fetch("/api/account/privacy", { cache: "no-store" });
      const data = (await res.json()) as {
        privacy?: AccountPrivacySummaryDto;
        message?: string;
      };
      if (!res.ok || !data.privacy) {
        throw new Error(
          data.message ?? "Could not load account privacy summary."
        );
      }
      setPrivacySummary(data.privacy);
    } catch (reason) {
      setPrivacyError(
        reason instanceof Error
          ? reason.message
          : "Could not load account privacy summary."
      );
    } finally {
      setPrivacyLoading(false);
    }
  }

  function requestDeactivateConfirmation(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setDeactivateError("");
    if (!deactivatePassword || !confirmDeactivate) {
      setDeactivateError(
        "Enter your current password and check the confirmation box first."
      );
      return;
    }
    setDeactivateDialogOpen(true);
  }

  async function confirmDeactivateAccount() {
    if (deactivateBusy) return;
    setDeactivateBusy(true);
    setDeactivateError("");
    setDeactivateStatus("");
    try {
      const res = await fetch("/api/account/deactivate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: deactivatePassword,
          reason: deactivateReason.trim() || null,
          confirmDeactivation: confirmDeactivate,
        }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        throw new Error(data.message ?? "Could not deactivate account.");
      }
      setDeactivateDialogOpen(false);
      setDeactivatedDone(true);
      setDeactivatePassword("");
      setDeactivateStatus(
        data.message ??
          "Your account has been deactivated and all active sessions have been revoked."
      );
    } catch (reason) {
      setDeactivateDialogOpen(false);
      setDeactivateError(
        reason instanceof Error
          ? reason.message
          : "Could not deactivate account."
      );
    } finally {
      setDeactivateBusy(false);
    }
  }

  return (
    <AccountSettingsLayout
      activeSection="security"
      title="Security & Privacy"
      description="Control your sign-in email, password, core email alerts, account data transparency, and account lifecycle."
      accountType={accountMeta?.accountType}
      onSelectSection={onSelectSection}
      headerAction={
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/sessions">
            <Laptop className="h-4 w-4" aria-hidden="true" />
            <span>Active sessions</span>
          </Link>
        </Button>
      }
    >
      {/* 1. Sign-in Email & Contact Verification */}
      <SettingsSection
        id="change-email"
        eyebrow="Sign-In Details"
        title="Email address & mobile verification"
        description="Updating your primary email requires confirmation on the new inbox and signs out existing sessions once verified."
      >
        <div className="divide-y divide-border">
          <SettingsRow
            label="Current sign-in email"
            description="Used for account sign-in, password reset links, and mandatory security notifications."
            badge={
              typeof accountMeta?.emailVerified === "boolean" ? (
                <VerificationStatusBadge
                  status={
                    accountMeta.emailVerified ? "VERIFIED" : "UNVERIFIED"
                  }
                  compact
                />
              ) : null
            }
            value={
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Mail
                  className="h-4 w-4 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>{email}</span>
              </span>
            }
            action={
              accountMeta?.emailVerified === false ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/verify-email">Verify email</Link>
                </Button>
              ) : null
            }
          />

          <div className="py-4">
            <form
              onSubmit={submitEmailChange}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <FieldGroup className="min-w-0 flex-1">
                <Label htmlFor="settings-new-email" className="text-foreground">
                  New email address
                </Label>
                <Input
                  id="settings-new-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={emailValue}
                  onChange={(event) => {
                    setEmailValue(event.target.value);
                    if (emailError) setEmailError("");
                    if (emailStatus) setEmailStatus("");
                  }}
                  placeholder="Enter a new email address"
                  className="h-11 text-sm text-foreground"
                />
              </FieldGroup>
              <Button
                type="submit"
                variant="outline"
                size="default"
                isLoading={emailBusy}
                loadingText="Requesting…"
                disabled={emailBusy || !emailValue.trim()}
                className="h-11 shrink-0"
              >
                Send confirmation
              </Button>
            </form>
            {emailError ? (
              <Alert tone="error" className="mt-3">
                {emailError}
              </Alert>
            ) : null}
            {emailStatus ? (
              <Alert tone="success" className="mt-3">
                {emailStatus}
              </Alert>
            ) : null}
          </div>

          <SettingsRow
            label="Mobile number verification"
            description="Add or update your mobile number through the dedicated Property25 verification flow."
            badge={
              accountMeta?.phone ? (
                <VerificationStatusBadge
                  status={
                    accountMeta.phoneVerified ? "VERIFIED" : "UNVERIFIED"
                  }
                  compact
                />
              ) : null
            }
            value={
              <span className="inline-flex items-center gap-1.5 text-sm font-medium tabular-nums text-foreground">
                <Phone
                  className="h-4 w-4 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>
                  {accountMeta?.phone
                    ? maskPhoneNumber(accountMeta.phone)
                    : "Manage mobile"}
                </span>
              </span>
            }
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/complete-profile">Manage mobile</Link>
              </Button>
            }
          />
        </div>
      </SettingsSection>

      {/* 2. Password Management */}
      <SettingsSection
        id="password"
        eyebrow="Account Security"
        title="Change password"
        description="Changing your password immediately signs out all active sessions across devices so you can sign in cleanly."
        action={
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
          >
            <span>Forgot password?</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      >
        {passwordDone ? (
          <div
            role="status"
            className="space-y-4 rounded-xl border border-success/30 bg-success/10 p-5"
          >
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">
                  Password updated successfully
                </p>
                <p className="text-xs leading-5 text-foreground sm:text-sm">
                  {passwordStatus ||
                    "Your password has been changed and all sessions were revoked. Sign in again to continue."}
                </p>
              </div>
            </div>
            <Button asChild variant="primary" size="default">
              <Link href="/login">Sign in again</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submitPasswordChange} className="space-y-4">
            <div className="max-w-md">
              <PasswordInputField
                label="Current password"
                name="currentPassword"
                required
                autoComplete="current-password"
                visible={passwordVisible}
                onToggleVisible={() => setPasswordVisible((prev) => !prev)}
                value={currentPassword}
                onChange={(val) => {
                  setCurrentPassword(val);
                  if (passwordError) setPasswordError("");
                }}
                placeholder="Enter your current password"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordInputField
                label="New password"
                name="newPassword"
                required
                autoComplete="new-password"
                visible={passwordVisible}
                onToggleVisible={() => setPasswordVisible((prev) => !prev)}
                showMinLengthCue
                value={newPassword}
                onChange={(val) => {
                  setNewPassword(val);
                  if (passwordError) setPasswordError("");
                }}
                placeholder="At least 12 characters"
              />
              <PasswordInputField
                label="Confirm new password"
                name="confirmPassword"
                required
                autoComplete="new-password"
                visible={passwordVisible}
                onToggleVisible={() => setPasswordVisible((prev) => !prev)}
                value={confirmPassword}
                onChange={(val) => {
                  setConfirmPassword(val);
                  if (passwordError) setPasswordError("");
                }}
                placeholder="Re-enter your new password"
              />
            </div>

            <PasswordRequirementsChecklist
              password={newPassword}
              confirmPassword={confirmPassword}
            />

            {passwordError ? (
              <Alert tone="error">{passwordError}</Alert>
            ) : null}
            {passwordStatus ? (
              <Alert tone="success">{passwordStatus}</Alert>
            ) : null}

            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <KeyRound
                  className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>
                  All active sessions end immediately after password update.
                </span>
              </p>
              <Button
                type="submit"
                variant="primary"
                size="default"
                isLoading={passwordBusy}
                loadingText="Updating…"
                disabled={
                  passwordBusy ||
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword
                }
              >
                Update password
              </Button>
            </div>
          </form>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-warm/50 px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <Laptop
              className="h-4 w-4 shrink-0 text-slate-blue-700"
              aria-hidden="true"
            />
            <span>
              Want to review signed-in devices or sign out an unused browser?
            </span>
          </span>
          <Link
            href="/dashboard/sessions"
            className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            <span>Manage active sessions</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </SettingsSection>

      {/* 3. Quick Email Notification Preferences */}
      <SettingsSection
        id="notifications-summary"
        eyebrow="Communication Summary"
        title="Core email notifications"
        description="Manage primary inbox alerts here, or configure In-App, SMS, WhatsApp, and Quiet Hours in the full notification console."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/settings/notifications">
              <span>All channels &amp; quiet hours</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <form onSubmit={saveEmailPreferences} className="space-y-4">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface px-4">
            {/* Mandatory security alerts row */}
            <div className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    Account security alerts
                  </p>
                  <Badge variant="warm" className="text-[11px]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>Always Active</span>
                  </Badge>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Password changes, email verification, and critical account notices cannot be disabled.
                </p>
              </div>
              <Switch
                checked={true}
                disabled
                aria-label="Account security alerts (always active)"
              />
            </div>

            {notificationOptions.map(([key, label, description]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-4 py-4"
              >
                <div className="min-w-0 space-y-0.5">
                  <label
                    htmlFor={`account-pref-${key}`}
                    className="block cursor-pointer text-sm font-semibold text-foreground"
                  >
                    {label}
                  </label>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {description}
                  </p>
                </div>
                <Switch
                  id={`account-pref-${key}`}
                  checked={prefs[key]}
                  aria-label={label}
                  onCheckedChange={(checked) => {
                    setPrefs((current) => ({ ...current, [key]: checked }));
                    if (prefsStatus) setPrefsStatus("");
                    if (prefsError) setPrefsError("");
                  }}
                />
              </div>
            ))}
          </div>

          {prefsError ? <Alert tone="error">{prefsError}</Alert> : null}
          {prefsStatus ? <Alert tone="success">{prefsStatus}</Alert> : null}

          <SettingsSaveBar
            isDirty={prefsDirty}
            busy={prefsBusy}
            alwaysEnabled
            onDiscard={() => {
              setPrefs(savedPrefs);
              setPrefsError("");
              setPrefsStatus("");
            }}
            submitLabel="Save preferences"
            loadingLabel="Saving…"
          />
        </form>
      </SettingsSection>

      {/* 4. Privacy & Data Transparency */}
      <SettingsSection
        id="privacy"
        eyebrow="Privacy & Data Transparency"
        title="Account data & consent summary"
        description="Inspect live verification records, active sessions, saved shortlist items, enquiry records, and consent counts stored for your account."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={privacyLoading}
            loadingText="Loading…"
            onClick={() => void loadPrivacySummary()}
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {privacySummary ? "Refresh summary" : "Inspect my data summary"}
            </span>
          </Button>
        }
      >
        {privacyError ? (
          <Alert tone="error" className="mb-4">
            {privacyError}
          </Alert>
        ) : null}

        {privacyLoading && !privacySummary ? (
          <SettingsListSkeleton rows={3} />
        ) : privacySummary ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Email Verification
                </p>
                <div className="mt-1.5">
                  <VerificationStatusBadge
                    status={
                      privacySummary.emailVerified ? "VERIFIED" : "UNVERIFIED"
                    }
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Phone Verification
                </p>
                <p className="mt-1.5 text-sm font-semibold tabular-nums text-foreground">
                  {privacySummary.phoneVerified
                    ? `Verified (${privacySummary.phoneMasked})`
                    : privacySummary.phoneMasked
                      ? `Unverified (${privacySummary.phoneMasked})`
                      : "Not provided"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Active Sessions
                </p>
                <p className="mt-1.5 font-display text-lg font-bold tabular-nums text-foreground">
                  {privacySummary.dataFootprint.activeSessions}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Saved Shortlist / Searches
                </p>
                <p className="mt-1.5 font-display text-lg font-bold tabular-nums text-foreground">
                  {privacySummary.dataFootprint.savedProperties} /{" "}
                  {privacySummary.dataFootprint.savedSearches}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Enquiries / Consents
                </p>
                <p className="mt-1.5 font-display text-lg font-bold tabular-nums text-foreground">
                  {privacySummary.dataFootprint.submittedEnquiries} /{" "}
                  {privacySummary.dataFootprint.consentRecords}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Owned Properties
                </p>
                <p className="mt-1.5 font-display text-lg font-bold tabular-nums text-foreground">
                  {privacySummary.dataFootprint.ownedProperties}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span>
                Account created:{" "}
                <strong className="font-semibold text-foreground">
                  {formatAccountDate(privacySummary.createdAt)}
                </strong>
              </span>
              {privacySummary.termsAcceptedAt ? (
                <span>
                  Terms accepted:{" "}
                  <strong className="font-semibold text-foreground">
                    {formatAccountDate(privacySummary.termsAcceptedAt)}
                  </strong>
                </span>
              ) : null}
              {privacySummary.lastLoginAt ? (
                <span>
                  Last sign-in:{" "}
                  <strong className="font-semibold text-foreground">
                    {formatAccountDateTime(privacySummary.lastLoginAt)}
                  </strong>
                </span>
              ) : null}
            </div>

            <p className="rounded-xl border border-border bg-surface-muted/60 p-4 text-xs leading-5 text-muted-foreground">
              {privacySummary.privacyPolicyNote}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-warm/40 p-4 text-xs leading-5 text-muted-foreground">
            Click{" "}
            <strong className="font-semibold text-foreground">
              Inspect my data summary
            </strong>{" "}
            to load a live read-only summary of your verified contacts, active
            sessions, saved properties, enquiries, and consent records directly
            from your account.
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/privacy-policy"
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
            >
              <span>Privacy Policy</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
            <Link
              href="/terms-and-conditions"
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
            >
              <span>Terms of Use</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1 font-medium text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline"
            >
              <span>Privacy support request</span>
            </Link>
          </div>
          <span className="text-muted-foreground">
            Self-service archive downloads are not enabled; contact support for
            formal data requests.
          </span>
        </div>
      </SettingsSection>

      {/* 5. Account Deactivation Lifecycle */}
      <SettingsSection
        id="deactivate"
        tone="danger"
        eyebrow="Account Lifecycle"
        title="Deactivate account"
        description="Deactivating your account revokes all active sessions immediately and blocks future sign-ins until restored by authorized support. Permanent self-service deletion is not supported; owned property records and legally required audit logs are preserved per policy."
      >
        {accountMeta?.isAdmin ? (
          <Alert tone="info" title="Administrator protection">
            Admin and Super Admin accounts cannot self-deactivate to prevent
            unintended administrative lockout. Coordinate role changes through
            authorized platform governance.
          </Alert>
        ) : deactivatedDone ? (
          <div
            role="status"
            className="space-y-4 rounded-xl border border-border bg-warm/60 p-5"
          >
            <p className="text-sm font-semibold text-foreground">
              {deactivateStatus || "Your account has been deactivated."}
            </p>
            <Button asChild variant="primary" size="default">
              <Link href="/">Return to property25</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={requestDeactivateConfirmation} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordInputField
                label="Confirm current password"
                name="deactivateCurrentPassword"
                required
                autoComplete="current-password"
                visible={deactivatePasswordVisible}
                onToggleVisible={() =>
                  setDeactivatePasswordVisible((prev) => !prev)
                }
                value={deactivatePassword}
                onChange={(val) => {
                  setDeactivatePassword(val);
                  if (deactivateError) setDeactivateError("");
                }}
                placeholder="Enter your current password"
              />
              <FieldGroup>
                <Label
                  htmlFor="settings-deactivate-reason"
                  className="text-foreground"
                >
                  Reason (optional)
                </Label>
                <Input
                  id="settings-deactivate-reason"
                  type="text"
                  maxLength={240}
                  value={deactivateReason}
                  onChange={(event) => setDeactivateReason(event.target.value)}
                  placeholder="Optional feedback"
                  className="h-12 text-[15px] text-foreground"
                />
              </FieldGroup>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-xs leading-5 text-foreground">
              <input
                type="checkbox"
                checked={confirmDeactivate}
                onChange={(event) => setConfirmDeactivate(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-input accent-destructive"
              />
              <span>
                I understand that all active sessions will end immediately and
                new sign-ins will be blocked until authorized support restores
                the account.
              </span>
            </label>

            {deactivateError ? (
              <Alert tone="error">{deactivateError}</Alert>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldAlert
                  className="h-4 w-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <span>Requires final confirmation before taking effect.</span>
              </span>
              <Button
                type="submit"
                variant="destructive"
                size="default"
                disabled={
                  deactivateBusy || !deactivatePassword || !confirmDeactivate
                }
              >
                Deactivate my account
              </Button>
            </div>
          </form>
        )}

        <DestructiveConfirmDialog
          open={deactivateDialogOpen}
          onOpenChange={setDeactivateDialogOpen}
          title="Deactivate your Property25 account?"
          description="This immediately signs you out everywhere and prevents future sign-ins until authorized support restores your account."
          consequences={[
            "All active browser and mobile sessions are revoked right away.",
            "Owned property listing history and required audit logs remain preserved without hard deletion.",
            "You will not be able to sign in again until restored by support.",
          ]}
          confirmLabel="Yes, deactivate account"
          busy={deactivateBusy}
          onConfirm={confirmDeactivateAccount}
        />
      </SettingsSection>
    </AccountSettingsLayout>
  );
}
