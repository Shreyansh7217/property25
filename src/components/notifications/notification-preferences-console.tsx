"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import type {
  NotificationPreferenceUpdateInput,
  NotificationsCmsConfigInput,
} from "@/validations/notifications";

export function NotificationPreferencesConsole({
  initialPreferences,
  cmsConfig,
}: {
  initialPreferences: NotificationPreferenceUpdateInput;
  cmsConfig: NotificationsCmsConfigInput;
}) {
  const [prefs, setPrefs] = React.useState<NotificationPreferenceUpdateInput>(initialPreferences);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function toggleBool(key: keyof NotificationPreferenceUpdateInput) {
    setPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Could not save notification preferences.");
        return;
      }
      setPrefs(json.data);
      setNotice("Your notification & communication preferences have been saved.");
    } catch {
      setError("Network error while saving preferences.");
    } finally {
      setBusy(false);
    }
  }

  const rows: Array<{
    title: string;
    description: string;
    inAppKey?: keyof NotificationPreferenceUpdateInput;
    emailKey?: keyof NotificationPreferenceUpdateInput;
    smsKey?: keyof NotificationPreferenceUpdateInput;
    whatsappKey?: keyof NotificationPreferenceUpdateInput;
  }> = [
    {
      title: "Property Listing Activity",
      description:
        "Submission confirmations, moderation approvals, requested changes, and listing status updates.",
      inAppKey: "inAppProperties",
      emailKey: "emailProperties",
      smsKey: "smsProperties",
      whatsappKey: "whatsappProperties",
    },
    {
      title: "Enquiries & Lead Assignments",
      description:
        "Buyer enquiries, callback requests, lead assignments, and advertiser responses.",
      inAppKey: "inAppEnquiriesLeads",
      emailKey: "emailEnquiries",
      smsKey: "smsEnquiriesLeads",
      whatsappKey: "whatsappEnquiriesLeads",
    },
    {
      title: "Site Visits & Appointments",
      description:
        "Visit requests, confirmations, rescheduling alerts, and 24-hour / day-of visit reminders.",
      inAppKey: "inAppSiteVisits",
      emailKey: "emailSiteVisits",
      smsKey: "smsSiteVisits",
      whatsappKey: "whatsappSiteVisits",
    },
    {
      title: "CRM Follow-Up Reminders",
      description:
        "Scheduled lead follow-up reminders and overdue task escalations.",
      inAppKey: "inAppFollowUps",
      emailKey: "emailFollowUps",
      smsKey: "smsFollowUps",
      whatsappKey: "whatsappFollowUps",
    },
    {
      title: "Saved-Search Alerts",
      description:
        "Newly published verified properties matching your saved search criteria.",
      inAppKey: "inAppSavedSearches",
      emailKey: "emailSavedSearches",
      smsKey: "smsSavedSearches",
      whatsappKey: "whatsappSavedSearches",
    },
    {
      title: "Agency & Team Membership",
      description:
        "Agency invitations, team membership acceptances, and role updates.",
      inAppKey: "inAppAgency",
      emailKey: "emailAgency",
    },
    {
      title: "Support Ticket Updates",
      description:
        "Ticket acknowledgements, support desk replies, and resolution notices.",
      inAppKey: "inAppSupport",
      emailKey: "emailSupport",
    },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Multi-Channel Communication Controls
          </span>
          <h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">
            Notification Preferences
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-600">
            {cmsConfig.preferencesIntro}
          </p>
        </div>
        <Link
          href="/dashboard/notifications"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          ← Back to Notification Center
        </Link>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      ) : null}

      {/* Essential Account Security Banner (Always Active) */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-800">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" aria-hidden="true" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900">
              Account Security, Verification &amp; Critical Alerts (Mandatory)
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-brand-primary">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Always Active</span>
            </span>
          </div>
          <p className="mt-1 text-slate-600">{cmsConfig.essentialNoticeText}</p>
        </div>
      </div>

      {/* Category x Channel Matrix */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-5 py-3.5">Activity Category</th>
              <th className="px-4 py-3.5 text-center">In-App</th>
              <th className="px-4 py-3.5 text-center">Email</th>
              <th className="px-4 py-3.5 text-center">SMS</th>
              <th className="px-4 py-3.5 text-center">WhatsApp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => (
              <tr key={row.title} className="hover:bg-slate-50/60">
                <td className="px-5 py-4">
                  <p className="font-bold text-slate-900">{row.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{row.description}</p>
                </td>
                <td className="px-4 py-4 text-center">
                  {row.inAppKey ? (
                    <input
                      type="checkbox"
                      aria-label={`${row.title} In-App`}
                      checked={Boolean(prefs[row.inAppKey])}
                      onChange={() => toggleBool(row.inAppKey!)}
                      className="h-4 w-4 accent-brand-primary"
                    />
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="px-4 py-4 text-center">
                  {row.emailKey ? (
                    <input
                      type="checkbox"
                      aria-label={`${row.title} Email`}
                      checked={Boolean(prefs[row.emailKey])}
                      onChange={() => toggleBool(row.emailKey!)}
                      className="h-4 w-4 accent-brand-primary"
                    />
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="px-4 py-4 text-center">
                  {row.smsKey ? (
                    <input
                      type="checkbox"
                      aria-label={`${row.title} SMS`}
                      checked={Boolean(prefs[row.smsKey])}
                      onChange={() => toggleBool(row.smsKey!)}
                      className="h-4 w-4 accent-brand-primary"
                    />
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="px-4 py-4 text-center">
                  {row.whatsappKey ? (
                    <input
                      type="checkbox"
                      aria-label={`${row.title} WhatsApp`}
                      checked={Boolean(prefs[row.whatsappKey])}
                      onChange={() => toggleBool(row.whatsappKey!)}
                      className="h-4 w-4 accent-brand-primary"
                    />
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Digest Frequency, Quiet Hours & Marketing Consent */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-heading text-base font-bold text-slate-900">
            Digest Frequency &amp; Language
          </h2>
          <div>
            <label
              htmlFor="pref-digest"
              className="block text-xs font-bold text-slate-700"
            >
              Saved-Search Alert Digest Frequency
            </label>
            <select
              id="pref-digest"
              value={prefs.digestFrequency ?? "DAILY"}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  digestFrequency: e.target.value as NotificationPreferenceUpdateInput["digestFrequency"],
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="INSTANT">Immediate Alerts</option>
              <option value="DAILY">Daily Summary Digest</option>
              <option value="WEEKLY">Weekly Summary Digest</option>
              <option value="OFF">Paused (Off)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-locale"
              className="block text-xs font-bold text-slate-700"
            >
              Preferred Communication Language
            </label>
            <select
              id="pref-locale"
              value={prefs.preferredLocale ?? "en-IN"}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  preferredLocale: e.target.value as "en-IN" | "hi-IN",
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="en-IN">English (India — en-IN)</option>
              <option value="hi-IN">Hindi (hi-IN)</option>
            </select>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-heading text-base font-bold text-slate-900">
            Quiet Hours &amp; Promotional Consent
          </h2>

          <label className="flex items-start gap-2.5 text-xs">
            <input
              type="checkbox"
              checked={Boolean(prefs.quietHoursEnabled)}
              onChange={() => toggleBool("quietHoursEnabled")}
              className="mt-0.5 h-4 w-4 accent-brand-primary"
            />
            <span>
              <strong className="text-slate-900">Enable Quiet Hours (IST)</strong>
              <span className="mt-0.5 block text-slate-500">
                Hold non-urgent SMS/WhatsApp reminders between{" "}
                {prefs.quietHoursStart ?? "22:00"} and {prefs.quietHoursEnd ?? "08:00"} (Asia/Kolkata).
              </span>
            </span>
          </label>

          <div className="border-t border-slate-100 pt-3">
            <label className="flex items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={Boolean(prefs.marketingOptIn)}
                onChange={() => toggleBool("marketingOptIn")}
                className="mt-0.5 h-4 w-4 accent-brand-primary"
              />
              <span>
                <strong className="text-slate-900">
                  Optional Product Updates &amp; Market Insights (Separate Consent)
                </strong>
                <span className="mt-0.5 block text-slate-500">
                  Receive occasional property25 product news and city market reports. Unsubscribing never affects your transactional property or enquiry alerts.
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-brand-primary px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-primary-hover disabled:opacity-50"
        >
          {busy ? "Saving Preferences..." : "Save Notification Preferences"}
        </button>
      </div>
    </form>
  );
}
