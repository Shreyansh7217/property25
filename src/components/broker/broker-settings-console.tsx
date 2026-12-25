"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Eye,
  KeyRound,
  Laptop,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/broker/broker-dashboard-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils/cn";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

type SettingsSectionId = "notifications" | "privacy" | "security";

export interface BrokerSettingsValues {
  emailEnquiries: boolean;
  emailSavedSearches: boolean;
  productUpdates: boolean;
  securityAlerts: boolean;
  publicContactPreference: PublicContactPreferenceValue;
  showPublicProfile: boolean;
}

export function BrokerSettingsConsole({
  initialSettings,
  settingsGuidance,
}: {
  initialSettings: BrokerSettingsValues;
  settingsGuidance: string;
}) {
  const router = useRouter();
  const [savedSnapshot, setSavedSnapshot] =
    React.useState<BrokerSettingsValues>(initialSettings);
  const [settings, setSettings] =
    React.useState<BrokerSettingsValues>(initialSettings);
  const [activeSection, setActiveSection] =
    React.useState<SettingsSectionId>("notifications");
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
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
    [settings, savedSnapshot]
  );

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not save broker settings. Please try again.",
        });
        return;
      }
      setSavedSnapshot(settings);
      setFeedback({
        type: "success",
        text: "Broker alert and privacy settings saved.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving settings. Your changes remain intact.",
      });
    } finally {
      setSaving(false);
    }
  }

  function discardChanges() {
    setSettings(savedSnapshot);
    setFeedback(null);
  }

  const navItems: ReadonlyArray<{
    id: SettingsSectionId;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "notifications",
      label: "Alert Preferences",
      description: "Email alerts & digests",
      icon: Bell,
    },
    {
      id: "privacy",
      label: "Privacy & Contact",
      description: "Public visibility & enquiries",
      icon: Eye,
    },
    {
      id: "security",
      label: "Security & Access",
      description: "Password, sessions & KYC",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6" data-testid="broker-settings-console">
      <DashboardPageHeader
        eyebrow="Brokerage Preferences & Security"
        title="Broker Account Settings"
        description={settingsGuidance}
        badges={
          isDirty ? (
            <Badge
              variant="outline"
              className="border-warning/40 bg-warning/10 text-[11px] font-semibold text-warning"
            >
              Unsaved changes
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border-border bg-warm/70 text-[11px] font-semibold text-foreground"
            >
              Synced
            </Badge>
          )
        }
        actions={
          <Button asChild size="compact" variant="outline" className="h-10 gap-1.5 text-xs">
            <Link href="/dashboard/broker/profile">
              <span>Broker Profile</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {/* Two-Column Linear/Stripe Settings Architecture */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Settings Section Navigation */}
        <nav
          aria-label="Broker settings sections"
          className="overflow-x-auto lg:overflow-visible"
        >
          <ul className="flex min-w-max gap-1.5 lg:min-w-0 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setActiveSection(item.id)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "border-primary/25 bg-primary-subtle text-primary shadow-subtle"
                        : "border-transparent bg-surface/70 text-foreground/80 hover:border-border hover:bg-surface hover:text-foreground"
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-primary" : "text-slate-blue-700"
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block whitespace-nowrap text-xs font-semibold">
                        {item.label}
                      </span>
                      <span className="hidden text-[11px] text-muted-foreground lg:block">
                        {item.description}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Main Settings Content Column */}
        <div className="min-w-0 max-w-[820px] space-y-5">
          {activeSection === "security" ? (
            <section
              aria-labelledby="broker-security-heading"
              className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
            >
              <div className="border-b border-border pb-4">
                <h2
                  id="broker-security-heading"
                  className="font-display text-lg font-bold text-foreground"
                >
                  Account Security &amp; Access
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Manage your Property25 login credentials, review active sign-in
                  sessions, and verify your channel partner status.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-warm/40 p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Email &amp; Password</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Update your account password or verify your primary login
                      email through Property25 account security.
                    </p>
                  </div>
                  <Button asChild variant="outline" size="compact" className="h-10 w-fit gap-1.5 text-xs">
                    <Link href="/dashboard/settings">
                      <span>Manage Credentials</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-warm/40 p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Laptop className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Active Sessions</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Inspect devices currently signed in to your broker account
                      and revoke sessions you no longer recognize.
                    </p>
                  </div>
                  <Button asChild variant="outline" size="compact" className="h-10 w-fit gap-1.5 text-xs">
                    <Link href="/dashboard/sessions">
                      <span>Review Sessions</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-warm/40 p-4 sm:col-span-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Broker Verification &amp; RERA Credentials</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Review your brokerage approval status or update your business
                      phone and RERA registration details.
                    </p>
                  </div>
                  <Button asChild variant="outline" size="compact" className="h-10 w-fit gap-1.5 text-xs">
                    <Link href="/dashboard/broker/verification">
                      <span>Open Verification Status</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </section>
          ) : (
            <form
              onSubmit={(e) => void save(e)}
              className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
            >
              {activeSection === "notifications" ? (
                <div className="space-y-5">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Email Alert Preferences
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Control which persisted email notifications Property25 sends
                      for your brokerage enquiries, moderation updates, and digests.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {(
                      [
                        [
                          "emailEnquiries",
                          "Buyer & Client Enquiries",
                          "Receive email alerts when verified prospects enquire on your brokerage listings.",
                        ],
                        [
                          "securityAlerts",
                          "Moderation, Assignment & Security Alerts",
                          "Important alerts covering listing moderation decisions, agency invites, property assignments, and account security.",
                        ],
                        [
                          "emailSavedSearches",
                          "Market Digests",
                          "Periodic summaries covering your saved marketplace searches and activity.",
                        ],
                        [
                          "productUpdates",
                          "Property25 Product Announcements",
                          "Occasional updates regarding new Property25 Broker & CRM enhancements.",
                        ],
                      ] as const
                    ).map(([key, title, desc]) => (
                      <label
                        key={key}
                        className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-border bg-warm/35 p-4 text-sm transition-colors hover:border-primary/25 hover:bg-warm/60"
                      >
                        <Checkbox
                          checked={settings[key]}
                          onCheckedChange={(v) =>
                            setSettings((prev) => ({ ...prev, [key]: Boolean(v) }))
                          }
                          className="mt-0.5"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-foreground">
                            {title}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                            {desc}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Privacy &amp; Public Contact Preferences
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Choose how buyers interact with your published listings and
                      whether your public broker profile page is discoverable.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="broker-contact-preference"
                        className="mb-1.5 block text-xs font-semibold text-foreground"
                      >
                        Default Listing Contact Preference
                      </label>
                      <select
                        id="broker-contact-preference"
                        value={settings.publicContactPreference}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            publicContactPreference: e.target
                              .value as PublicContactPreferenceValue,
                          }))
                        }
                        className="h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="ENQUIRY_AND_PHONE">
                          Enquiry &amp; Callback Request
                        </option>
                        <option value="ENQUIRY_ONLY">Enquiry Form Only</option>
                        <option value="PHONE_ONLY">
                          Verified Callback Preference
                        </option>
                      </select>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Protected buyer contact privacy rules remain enforced
                        across all contact modes.
                      </p>
                    </div>

                    <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-border bg-warm/35 p-4 text-sm transition-colors hover:border-primary/25 hover:bg-warm/60">
                      <Checkbox
                        checked={settings.showPublicProfile}
                        onCheckedChange={(v) =>
                          setSettings((prev) => ({
                            ...prev,
                            showPublicProfile: Boolean(v),
                          }))
                        }
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-foreground">
                          Show Public Broker Profile Page
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          Allow buyers and owners to view your approved public
                          brokerage handle and published listings.
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {feedback ? (
                <div
                  role={feedback.type === "error" ? "alert" : "status"}
                  className={cn(
                    "mt-5 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-medium",
                    feedback.type === "success"
                      ? "border-success/35 bg-success/10 text-success"
                      : "border-destructive/35 bg-destructive/10 text-destructive"
                  )}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
                {isDirty ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={discardChanges}
                    className="h-10 gap-1.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Discard</span>
                  </Button>
                ) : null}
                <Button
                  type="submit"
                  disabled={saving}
                  className="h-11 w-full min-w-[164px] gap-1.5 px-5 text-xs sm:h-10 sm:w-auto"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>Save Broker Settings</span>
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
