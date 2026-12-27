"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  Clock3,
  Globe2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import {
  AccountSettingsLayout,
  SettingsSaveBar,
  SettingsSection,
  type AccountSettingsSectionKey,
} from "@/components/account/account-settings-primitives";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import type {
  NotificationPreferenceUpdateInput,
  NotificationsCmsConfigInput,
} from "@/validations/notifications";

interface Props {
  initialPreferences: NotificationPreferenceUpdateInput & {
    securityAlerts: boolean;
  };
  cmsConfig: NotificationsCmsConfigInput;
  onSelectSection?: (section: AccountSettingsSectionKey) => void;
  /** Shows only what applies to this account type. Settings that are left out keep their stored value. */
  workspace?: "BUYER" | "OWNER";
  /** Phone channels that this installation can really send on. */
  phoneChannels?: { sms: boolean; whatsapp: boolean };
}

type BoolPrefKey = keyof {
  [K in keyof NotificationPreferenceUpdateInput as NonNullable<
    NotificationPreferenceUpdateInput[K]
  > extends boolean
    ? K
    : never]: true;
};

interface MatrixRow {
  title: string;
  description: string;
  inAppKey?: BoolPrefKey;
  emailKey?: BoolPrefKey;
  smsKey?: BoolPrefKey;
  whatsappKey?: BoolPrefKey;
}

const MATRIX_ROWS: MatrixRow[] = [
  {
    title: "Property Listing Activity",
    description:
      "Submission receipts, approvals, rejections, publication & expiry alerts.",
    inAppKey: "inAppProperties",
    emailKey: "emailProperties",
    smsKey: "smsProperties",
    whatsappKey: "whatsappProperties",
  },
  {
    title: "Enquiries & Leads",
    description:
      "New property enquiries, buyer callbacks, and broker lead assignments.",
    inAppKey: "inAppEnquiriesLeads",
    emailKey: "emailEnquiries",
    smsKey: "smsEnquiriesLeads",
    whatsappKey: "whatsappEnquiriesLeads",
  },
  {
    title: "Site Visits & Appointments",
    description:
      "Visit scheduling, owner/broker confirmations, reschedules, and cancellations.",
    inAppKey: "inAppSiteVisits",
    emailKey: "emailSiteVisits",
    smsKey: "smsSiteVisits",
    whatsappKey: "whatsappSiteVisits",
  },
  {
    title: "Follow-Ups & Reminders",
    description: "Scheduled broker/owner follow-up tasks and CRM reminders.",
    inAppKey: "inAppFollowUps",
    emailKey: "emailFollowUps",
    smsKey: "smsFollowUps",
    whatsappKey: "whatsappFollowUps",
  },
  {
    title: "Saved Searches & Property Alerts",
    description: "New listings and price drops matching your saved searches.",
    inAppKey: "inAppSavedSearches",
    emailKey: "emailSavedSearches",
    smsKey: "smsSavedSearches",
    whatsappKey: "whatsappSavedSearches",
  },
  {
    title: "Support & Dispute Tickets",
    description:
      "Replies and resolution status updates on your support tickets.",
    inAppKey: "inAppSupport",
    emailKey: "emailSupport",
  },
  {
    title: "Agency & Team Operations",
    description: "Broker agency invites, role changes, and team assignments.",
    inAppKey: "inAppAgency",
    emailKey: "emailAgency",
  },
];

const ENQUIRY_ROW = {
  inAppKey: "inAppEnquiriesLeads",
  emailKey: "emailEnquiries",
  smsKey: "smsEnquiriesLeads",
  whatsappKey: "whatsappEnquiriesLeads",
} as const;
const VISIT_ROW = {
  inAppKey: "inAppSiteVisits",
  emailKey: "emailSiteVisits",
  smsKey: "smsSiteVisits",
  whatsappKey: "whatsappSiteVisits",
} as const;
const SUPPORT_ROW = {
  title: "Support tickets",
  description: "Replies and status changes on tickets you opened.",
  inAppKey: "inAppSupport",
  emailKey: "emailSupport",
} as const;

/** Rows per account type, limited to events the platform sends to that account type. */
const WORKSPACE_ROWS: Record<"BUYER" | "OWNER", MatrixRow[]> = {
  BUYER: [
    { title: "Enquiries", description: "Updates on enquiries you sent.", ...ENQUIRY_ROW, smsKey: undefined },
    { title: "Site visits", description: "Visits confirmed, moved or cancelled.", ...VISIT_ROW },
    {
      title: "Saved-search alerts",
      description: "New listings that match a saved search. How often is set on each search.",
      inAppKey: "inAppSavedSearches",
      emailKey: "emailSavedSearches",
    },
    SUPPORT_ROW,
  ],
  OWNER: [
    {
      title: "Your listings",
      description: "Review results, publishing, expiry and renewal.",
      inAppKey: "inAppProperties",
      emailKey: "emailProperties",
      smsKey: "smsProperties",
      whatsappKey: "whatsappProperties",
    },
    { title: "Buyer enquiries", description: "New enquiries and callback requests on your listings.", ...ENQUIRY_ROW },
    { title: "Site visits", description: "Visits requested, confirmed, moved or cancelled.", ...VISIT_ROW },
    {
      title: "Follow-ups",
      description: "Reminders for follow-ups you scheduled.",
      inAppKey: "inAppFollowUps",
      emailKey: "emailFollowUps",
      smsKey: "smsFollowUps",
      whatsappKey: "whatsappFollowUps",
    },
    SUPPORT_ROW,
  ],
};

export function NotificationPreferencesConsole({
  initialPreferences,
  cmsConfig,
  onSelectSection,
  workspace,
  phoneChannels = { sms: false, whatsapp: false },
}: Props) {
  const showSms = !workspace || phoneChannels.sms;
  const showWhatsapp = !workspace || phoneChannels.whatsapp;
  const columns = 2 + Number(showSms) + Number(showWhatsapp);
  const gridColumns = { 2: "md:grid-cols-[minmax(0,1fr)_repeat(2,84px)]", 3: "md:grid-cols-[minmax(0,1fr)_repeat(3,84px)]", 4: "md:grid-cols-[minmax(0,1fr)_repeat(4,84px)]" }[columns];
  const [savedPrefs, setSavedPrefs] = React.useState(initialPreferences);
  const [prefs, setPrefs] = React.useState(initialPreferences);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isDirty = React.useMemo(
    () => JSON.stringify(prefs) !== JSON.stringify(savedPrefs),
    [prefs, savedPrefs]
  );

  function setBool(key: BoolPrefKey, checked: boolean) {
    setPrefs((prev) => ({ ...prev, [key]: checked }));
    if (feedback) setFeedback(null);
  }

  function handleDiscard() {
    setPrefs(savedPrefs);
    setFeedback(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailEnquiries: prefs.emailEnquiries,
          emailSavedSearches: prefs.emailSavedSearches,
          productUpdates: prefs.productUpdates,
          inAppProperties: prefs.inAppProperties,
          emailProperties: prefs.emailProperties,
          smsProperties: prefs.smsProperties,
          whatsappProperties: prefs.whatsappProperties,
          inAppEnquiriesLeads: prefs.inAppEnquiriesLeads,
          smsEnquiriesLeads: prefs.smsEnquiriesLeads,
          whatsappEnquiriesLeads: prefs.whatsappEnquiriesLeads,
          inAppSiteVisits: prefs.inAppSiteVisits,
          emailSiteVisits: prefs.emailSiteVisits,
          smsSiteVisits: prefs.smsSiteVisits,
          whatsappSiteVisits: prefs.whatsappSiteVisits,
          inAppFollowUps: prefs.inAppFollowUps,
          emailFollowUps: prefs.emailFollowUps,
          smsFollowUps: prefs.smsFollowUps,
          whatsappFollowUps: prefs.whatsappFollowUps,
          inAppSavedSearches: prefs.inAppSavedSearches,
          smsSavedSearches: prefs.smsSavedSearches,
          whatsappSavedSearches: prefs.whatsappSavedSearches,
          inAppSupport: prefs.inAppSupport,
          emailSupport: prefs.emailSupport,
          inAppAgency: prefs.inAppAgency,
          emailAgency: prefs.emailAgency,
          digestFrequency: prefs.digestFrequency,
          quietHoursEnabled: prefs.quietHoursEnabled,
          quietHoursStart: prefs.quietHoursStart,
          quietHoursEnd: prefs.quietHoursEnd,
          timezone: prefs.timezone,
          preferredLocale: prefs.preferredLocale,
          marketingOptIn: prefs.marketingOptIn,
        }),
      });
      const json = (await res.json()) as {
        data?: NotificationPreferenceUpdateInput & { securityAlerts: boolean };
        message?: string;
      };
      if (!res.ok) {
        throw new Error(json.message ?? "Could not save preferences.");
      }
      const next = json.data ?? prefs;
      setPrefs(next);
      setSavedPrefs(next);
      setFeedback({
        type: "success",
        text: "Your notification & communication preferences have been saved.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to save notification preferences.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountSettingsLayout
      activeSection="notifications"
      title="Notification & Communication Preferences"
      description={workspace ? "Choose which updates you get and where. Security messages always reach you." : cmsConfig.preferencesIntro}
      onSelectSection={onSelectSection}
      headerAction={
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/notifications">
            <span>Notification inbox</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <form onSubmit={handleSave} className="space-y-6">
        {feedback ? (
          <Alert tone={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </Alert>
        ) : null}

        {/* Mandatory Security Notice */}
        <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-warm/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle text-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-foreground">
                  Account Security, Verification &amp; Legal Alerts
                </p>
                <Badge variant="warm" className="text-[11px]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Always Active</span>
                </Badge>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                {cmsConfig.essentialNoticeText}
              </p>
            </div>
          </div>
        </div>

        {/* Responsive Category x Channel Matrix (Single accessible switch per channel — stacks cleanly on mobile, aligns into columns on desktop) */}
        <SettingsSection
          eyebrow={workspace ? undefined : "Channel Controls"}
          title={workspace ? "Account activity" : "Activity notifications by channel"}
          description={
            workspace
              ? showSms || showWhatsapp
                ? "Choose where each update reaches you."
                : "Choose where each update reaches you. SMS and WhatsApp messages are not available at the moment."
              : "Choose how Property25 notifies you for each marketplace workflow across In-App, Email, SMS, and WhatsApp."
          }
        >
          <div className="overflow-hidden rounded-xl border border-border">
            {/* Desktop Column Header */}
            <div className={cn("hidden items-center border-b border-border bg-warm/65 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:grid", gridColumns)}>
              <span>Activity Category</span>
              <span className="text-center">In-App</span>
              <span className="text-center">Email</span>
              {showSms ? <span className="text-center">SMS</span> : null}
              {showWhatsapp ? <span className="text-center">WhatsApp</span> : null}
            </div>

            <div className="divide-y divide-border bg-surface">
              {(workspace ? WORKSPACE_ROWS[workspace] : MATRIX_ROWS).map((row) => {
                const channels: Array<{
                  label: string;
                  prefKey?: BoolPrefKey;
                }> = [
                  { label: "In-App", prefKey: row.inAppKey },
                  { label: "Email", prefKey: row.emailKey },
                  ...(showSms ? [{ label: "SMS", prefKey: row.smsKey }] : []),
                  ...(showWhatsapp ? [{ label: "WhatsApp", prefKey: row.whatsappKey }] : []),
                ];

                return (
                  <div
                    key={row.title}
                    className={cn("grid grid-cols-1 gap-3 px-4 py-4 transition-colors hover:bg-warm/25 md:items-center md:gap-0 md:px-5", gridColumns)}
                  >
                    <div className="min-w-0 md:pr-4">
                      <p className="text-sm font-semibold text-foreground">
                        {row.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                        {row.description}
                      </p>
                    </div>

                    {/* Channels — horizontal pill grid on mobile, exact centered columns on desktop */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:contents">
                      {channels.map((channel) => (
                        <div
                          key={channel.label}
                          className="flex items-center justify-between rounded-lg border border-border/70 bg-warm/30 px-2.5 py-1 md:justify-center md:rounded-none md:border-0 md:bg-transparent md:p-0"
                        >
                          <span className="text-xs font-medium text-muted-foreground md:sr-only">
                            {channel.label}
                          </span>
                          {channel.prefKey ? (
                            <Switch
                              aria-label={`${row.title} ${channel.label}`}
                              checked={Boolean(prefs[channel.prefKey])}
                              onCheckedChange={(checked) =>
                                setBool(channel.prefKey!, checked)
                              }
                            />
                          ) : (
                            <span
                              aria-label={`${row.title} ${channel.label} unavailable`}
                              className="inline-flex h-11 items-center text-xs text-muted-foreground/60"
                            >
                              —
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SettingsSection>

        {/* Digest Frequency, Quiet Hours & Marketing Consent */}
        {workspace ? (
          <SettingsSection
            title="Optional messages"
            description="These never affect the account updates above."
          >
            <div className="divide-y divide-border">
              {workspace === "BUYER" ? (
                <div className="flex items-start justify-between gap-4 pb-4">
                  <div className="space-y-0.5">
                    <label htmlFor="pref-search-alerts" className="block cursor-pointer text-sm font-semibold text-foreground">
                      Send saved-search alerts
                    </label>
                    <p className="text-xs leading-5 text-muted-foreground">
                      Turn this off to pause every alert. Each search keeps its own setting.
                    </p>
                  </div>
                  <Switch
                    id="pref-search-alerts"
                    aria-label="Send saved-search alerts"
                    checked={prefs.digestFrequency !== "OFF"}
                    onCheckedChange={(checked) => {
                      setPrefs((current) => ({ ...current, digestFrequency: checked ? "DAILY" : "OFF" }));
                      if (feedback) setFeedback(null);
                    }}
                  />
                </div>
              ) : null}
              <div className={cn("flex items-start justify-between gap-4", workspace === "BUYER" && "pt-4")}>
                <div className="space-y-0.5">
                  <label htmlFor="pref-marketing-optin" className="block cursor-pointer text-sm font-semibold text-foreground">
                    Product news and offers
                  </label>
                  <p className="text-xs leading-5 text-muted-foreground">Off unless you turn it on.</p>
                </div>
                <Switch
                  id="pref-marketing-optin"
                  aria-label="Product news and offers"
                  checked={Boolean(prefs.marketingOptIn)}
                  onCheckedChange={(checked) => setBool("marketingOptIn", checked)}
                />
              </div>
            </div>
          </SettingsSection>
        ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <SettingsSection
            eyebrow="Cadence & Locale"
            title="Digest frequency & language"
            description="Control how often saved-search digests arrive and your preferred communication language."
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="pref-digest"
                  className="flex items-center gap-1.5 text-foreground"
                >
                  <Clock3
                    className="h-3.5 w-3.5 text-slate-blue-700"
                    aria-hidden="true"
                  />
                  <span>Saved-Search Alert Digest Frequency</span>
                </Label>
                <div className="relative">
                  <select
                    id="pref-digest"
                    value={prefs.digestFrequency ?? "DAILY"}
                    onChange={(e) => {
                      setPrefs((p) => ({
                        ...p,
                        digestFrequency: e.target
                          .value as NotificationPreferenceUpdateInput["digestFrequency"],
                      }));
                      if (feedback) setFeedback(null);
                    }}
                    className="h-11 w-full appearance-none rounded-lg border border-input bg-surface pl-3.5 pr-10 text-sm font-medium text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                  >
                    <option value="INSTANT">Immediate Alerts</option>
                    <option value="DAILY">Daily Summary Digest</option>
                    <option value="WEEKLY">Weekly Summary Digest</option>
                    <option value="OFF">Paused (Off)</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="pref-locale"
                  className="flex items-center gap-1.5 text-foreground"
                >
                  <Globe2
                    className="h-3.5 w-3.5 text-slate-blue-700"
                    aria-hidden="true"
                  />
                  <span>Preferred Communication Language</span>
                </Label>
                <div className="relative">
                  <select
                    id="pref-locale"
                    value={prefs.preferredLocale ?? "en-IN"}
                    onChange={(e) => {
                      setPrefs((p) => ({
                        ...p,
                        preferredLocale: e.target.value as "en-IN" | "hi-IN",
                      }));
                      if (feedback) setFeedback(null);
                    }}
                    className="h-11 w-full appearance-none rounded-lg border border-input bg-surface pl-3.5 pr-10 text-sm font-medium text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                  >
                    <option value="en-IN">English (India — en-IN)</option>
                    <option value="hi-IN">Hindi (hi-IN)</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection
            eyebrow="Timing & Consent"
            title="Quiet hours & promotional consent"
            description="Pause non-urgent reminders overnight and manage optional marketing consent independently."
          >
            <div className="divide-y divide-border">
              <div className="flex items-start justify-between gap-4 pb-4">
                <div className="space-y-0.5">
                  <label
                    htmlFor="pref-quiet-hours"
                    className="block cursor-pointer text-sm font-semibold text-foreground"
                  >
                    Enable Quiet Hours (IST)
                  </label>
                  <p className="text-xs leading-5 text-muted-foreground">
                    Hold non-urgent SMS/WhatsApp reminders between{" "}
                    <span className="font-medium tabular-nums text-foreground">
                      {prefs.quietHoursStart ?? "22:00"}
                    </span>{" "}
                    and{" "}
                    <span className="font-medium tabular-nums text-foreground">
                      {prefs.quietHoursEnd ?? "08:00"}
                    </span>{" "}
                    (Asia/Kolkata).
                  </p>
                </div>
                <Switch
                  id="pref-quiet-hours"
                  aria-label="Enable Quiet Hours (IST)"
                  checked={Boolean(prefs.quietHoursEnabled)}
                  onCheckedChange={(checked) =>
                    setBool("quietHoursEnabled", checked)
                  }
                />
              </div>

              <div className="flex items-start justify-between gap-4 pt-4">
                <div className="space-y-0.5">
                  <label
                    htmlFor="pref-marketing-optin"
                    className="block cursor-pointer text-sm font-semibold text-foreground"
                  >
                    Optional Product Updates &amp; Market Insights
                  </label>
                  <p className="text-xs leading-5 text-muted-foreground">
                    Separate promotional consent. Unsubscribing never affects
                    your transactional property, visit, or enquiry alerts.
                  </p>
                </div>
                <Switch
                  id="pref-marketing-optin"
                  aria-label="Optional Product Updates & Market Insights"
                  checked={Boolean(prefs.marketingOptIn)}
                  onCheckedChange={(checked) =>
                    setBool("marketingOptIn", checked)
                  }
                />
              </div>
            </div>
          </SettingsSection>
        </div>
        )}

        {/* Save Bar */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <SettingsSaveBar
            isDirty={isDirty}
            busy={busy}
            alwaysEnabled
            borderless
            onDiscard={handleDiscard}
            submitLabel="Save Notification Preferences"
            loadingLabel="Saving Preferences…"
          />
        </div>
      </form>
    </AccountSettingsLayout>
  );
}
