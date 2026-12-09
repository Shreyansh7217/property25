"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Laptop, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export function BrokerSettingsConsole({
  initialSettings,
  settingsGuidance,
}: {
  initialSettings: {
    emailEnquiries: boolean;
    emailSavedSearches: boolean;
    productUpdates: boolean;
    securityAlerts: boolean;
    publicContactPreference: PublicContactPreferenceValue;
    showPublicProfile: boolean;
  };
  settingsGuidance: string;
}) {
  const router = useRouter();
  const [settings, setSettings] = React.useState(initialSettings);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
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
        setFeedback({ type: "error", text: body.message ?? "Could not save settings." });
        return;
      }
      setFeedback({ type: "success", text: "Broker alert and privacy settings updated." });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Brokerage Preferences &amp; Security
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
          Broker Account Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{settingsGuidance}</p>
      </div>

      <form onSubmit={(e) => void save(e)}>
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Notifications &amp; Privacy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {(
              [
                ["emailEnquiries", "Buyer & Client Enquiries", "Email alerts when prospects enquire on brokerage listings."],
                ["securityAlerts", "Moderation, Assignment & Security Alerts", "Receive alerts on moderation outcomes, agency invites, and assignments."],
                ["emailSavedSearches", "Market Digests", "Weekly updates on saved property market alerts."],
                ["productUpdates", "property25 Product Announcements", "Updates regarding Broker & CRM enhancements."],
              ] as const
            ).map(([key, title, desc]) => (
              <label key={key} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/50 p-4 text-sm">
                <Checkbox
                  checked={settings[key]}
                  onCheckedChange={(v) => setSettings((prev) => ({ ...prev, [key]: Boolean(v) }))}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-semibold text-foreground">{title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{desc}</span>
                </span>
              </label>
            ))}

            {feedback ? (
              <div
                role="status"
                className={
                  feedback.type === "success"
                    ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
                    : "flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
                }
              >
                {feedback.type === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <ShieldAlert className="h-4 w-4 shrink-0" />}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Broker Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="font-display text-lg">Security Controls</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 p-5">
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard/settings">
              <KeyRound className="h-4 w-4 text-accent" />
              <span>Email &amp; Password</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard/sessions">
              <Laptop className="h-4 w-4 text-accent" />
              <span>Active Sessions</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
