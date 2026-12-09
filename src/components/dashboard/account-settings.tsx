"use client";

import * as React from "react";
import Link from "next/link";
import type { AccountPrivacySummaryDto } from "@/modules/auth/account-service";

type Preferences = { emailEnquiries: boolean; emailSavedSearches: boolean; productUpdates: boolean; securityAlerts: boolean };
const notificationOptions: Array<["emailEnquiries" | "emailSavedSearches" | "productUpdates", string, string]> = [
  ["emailEnquiries", "Enquiries", "Updates about enquiries and replies"],
  ["emailSavedSearches", "Saved searches", "Updates for searches you have saved"],
  ["productUpdates", "Product updates", "Occasional property25 product news"],
];

export function AccountSettings({ email, preferences }: { email: string; preferences: Preferences | null }) {
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [emailValue, setEmailValue] = React.useState("");
  const [passwordDone, setPasswordDone] = React.useState(false);
  const [deactivatedDone, setDeactivatedDone] = React.useState(false);
  const [deactivatePassword, setDeactivatePassword] = React.useState("");
  const [deactivateReason, setDeactivateReason] = React.useState("");
  const [confirmDeactivate, setConfirmDeactivate] = React.useState(false);
  const [privacySummary, setPrivacySummary] = React.useState<AccountPrivacySummaryDto | null>(null);
  const [privacyLoading, setPrivacyLoading] = React.useState(false);
  const [prefs, setPrefs] = React.useState<Preferences>(
    preferences ?? { emailEnquiries: true, emailSavedSearches: true, productUpdates: false, securityAlerts: true }
  );

  async function submit(event: React.FormEvent<HTMLFormElement>, endpoint: string, body: unknown, success: string) {
    event.preventDefault();
    setError("");
    setStatus("");
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: endpoint.includes("/email") ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as {
        message?: string;
        deliveryStatus?: string;
        signInRequired?: boolean;
      };
      if (!response.ok) throw new Error(result.message ?? "The change could not be saved.");
      setStatus(
        result.deliveryStatus === "dev_capture"
          ? `${success} A confirmation message was captured in the local mail inbox.`
          : result.deliveryStatus === "sent"
            ? `${success} Check your inbox to confirm.`
            : success
      );
      if (result.signInRequired) setPasswordDone(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The change could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function loadPrivacySummary() {
    setPrivacyLoading(true);
    setError("");
    try {
      const res = await fetch("/api/account/privacy", { cache: "no-store" });
      const data = (await res.json()) as { privacy?: AccountPrivacySummaryDto; message?: string };
      if (!res.ok || !data.privacy) {
        throw new Error(data.message ?? "Could not load account privacy summary.");
      }
      setPrivacySummary(data.privacy);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load privacy summary.");
    } finally {
      setPrivacyLoading(false);
    }
  }

  async function handleDeactivate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");
    setBusy(true);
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
      if (!res.ok) throw new Error(data.message ?? "Could not deactivate account.");
      setDeactivatedDone(true);
      setStatus(data.message ?? "Your account has been deactivated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not deactivate account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Preferences</p>
        <h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">Email notifications</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">Choose which marketplace updates reach your inbox.</p>
        <form
          onSubmit={(event) => submit(event, "/api/account/preferences", prefs, "Notification preferences saved.")}
          className="mt-6 space-y-3"
        >
          {notificationOptions.map(([key, label, description]) => (
            <label
              key={key}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/40 p-4 transition-colors hover:bg-surface-muted/40"
            >
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(event) => setPrefs((current) => ({ ...current, [key]: event.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-accent"
              />
              <span>
                <span className="block text-sm font-semibold text-foreground">{label}</span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground sm:text-sm">{description}</span>
              </span>
            </label>
          ))}
          <button
            disabled={busy}
            className="inline-flex h-10 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            Save preferences
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Sign-in details</p>
        <h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">Change email address</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Current verified email: <span className="font-semibold text-foreground">{email}</span>. You’ll need to confirm
          the new address. Existing sessions will end after confirmation.
        </p>
        <form
          onSubmit={(event) => submit(event, "/api/account/email", { email: emailValue }, "Confirmation requested.")}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="email"
            required
            value={emailValue}
            onChange={(event) => setEmailValue(event.target.value)}
            placeholder="New email address"
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-surface px-3.5 text-sm outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
          />
          <button
            disabled={busy || !emailValue}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-50"
          >
            Send confirmation
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Password</p>
        <h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">Change password</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Changing your password ends all current sessions. Sign in again with the new password.
        </p>
        {passwordDone ? (
          <Link
            href="/login"
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground"
          >
            Sign in again
          </Link>
        ) : (
          <form
            onSubmit={(event) => {
              const data = new FormData(event.currentTarget);
              void submit(
                event,
                "/api/account/password",
                {
                  currentPassword: data.get("currentPassword"),
                  newPassword: data.get("newPassword"),
                  confirmPassword: data.get("confirmPassword"),
                },
                "Password changed."
              );
            }}
            className="mt-5 grid gap-4 sm:grid-cols-2"
          >
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span>Current password</span>
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
            </label>
            <div className="hidden sm:block" />
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span>New password</span>
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-foreground">
              <span>Confirm new password</span>
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
            </label>
            <button
              disabled={busy}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-[#1D4ED8] disabled:opacity-50 sm:col-span-2"
            >
              Update password
            </button>
          </form>
        )}
      </section>

      {/* Account Privacy & Data Transparency */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Privacy &amp; Data</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">
              Account data &amp; consent summary
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Inspect verified contact statuses, active sessions, saved records, and consent counts stored for your account.
            </p>
          </div>
          <button
            type="button"
            disabled={privacyLoading}
            onClick={() => void loadPrivacySummary()}
            className="inline-flex h-10 items-center rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-50"
          >
            {privacyLoading ? "Loading summary…" : privacySummary ? "Refresh summary" : "Inspect my data summary"}
          </button>
        </div>

        {privacySummary ? (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Email Verification</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {privacySummary.emailVerified ? "Verified" : "Pending"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Phone Verification</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {privacySummary.phoneVerified
                    ? `Verified (${privacySummary.phoneMasked})`
                    : privacySummary.phoneMasked
                      ? `Unverified (${privacySummary.phoneMasked})`
                      : "Not provided"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Active Sessions</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {privacySummary.dataFootprint.activeSessions}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Saved Shortlist / Searches</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {privacySummary.dataFootprint.savedProperties} / {privacySummary.dataFootprint.savedSearches}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Enquiries / Consents</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {privacySummary.dataFootprint.submittedEnquiries} / {privacySummary.dataFootprint.consentRecords}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Owned Properties</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {privacySummary.dataFootprint.ownedProperties}
                </p>
              </div>
            </div>
            <p className="rounded-xl border border-border bg-surface-muted/40 p-3.5 text-xs leading-5 text-muted-foreground">
              {privacySummary.privacyPolicyNote}
            </p>
          </div>
        ) : null}
      </section>

      {/* Account Deactivation Lifecycle */}
      <section className="rounded-2xl border border-destructive/25 bg-surface p-6 shadow-subtle sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-destructive">Account Lifecycle</p>
        <h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">Deactivate account</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Deactivating your account revokes all active sessions immediately and prevents future sign-in until restored
          by authorized support. Existing property listing records and legally required audit logs are preserved without
          hard deletion.
        </p>

        {deactivatedDone ? (
          <div className="mt-4">
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-white"
            >
              Return to property25
            </Link>
          </div>
        ) : (
          <form onSubmit={handleDeactivate} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm font-medium text-foreground">
                <span>Confirm current password</span>
                <input
                  type="password"
                  required
                  value={deactivatePassword}
                  onChange={(e) => setDeactivatePassword(e.target.value)}
                  autoComplete="current-password"
                  className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 outline-none focus:border-destructive focus:ring-4 focus:ring-destructive/15"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium text-foreground">
                <span>Reason (optional)</span>
                <input
                  type="text"
                  maxLength={240}
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  placeholder="Optional feedback"
                  className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
                />
              </label>
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={confirmDeactivate}
                onChange={(e) => setConfirmDeactivate(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-destructive"
              />
              <span>
                I understand that all active sessions will end immediately and new sign-ins will be blocked until account
                recovery.
              </span>
            </label>
            <button
              type="submit"
              disabled={busy || !deactivatePassword || !confirmDeactivate}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-destructive/40 bg-destructive/10 px-5 text-sm font-semibold text-destructive transition hover:bg-destructive hover:text-white disabled:opacity-50"
            >
              Deactivate my account
            </button>
          </form>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">
          {status}
        </p>
      )}
    </div>
  );
}
