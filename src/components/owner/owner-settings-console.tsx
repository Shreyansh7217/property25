"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Laptop, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export interface OwnerSettingsConsoleProps {
  initialSettings: {
    emailEnquiries: boolean;
    emailSavedSearches: boolean;
    productUpdates: boolean;
    securityAlerts: boolean;
    publicContactPreference: PublicContactPreferenceValue;
    showPublicProfile: boolean;
  };
}

export function OwnerSettingsConsole({ initialSettings }: OwnerSettingsConsoleProps) {
  const router = useRouter();
  const [settings, setSettings] = React.useState(initialSettings);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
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
          text: body.message ?? "Could not save owner settings.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Owner alert and privacy settings updated.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Owner Preferences &amp; Security
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
          Owner Dashboard Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure enquiry alerts, moderation email notices, and listing privacy defaults.
        </p>
      </div>

      <form onSubmit={(e) => void save(e)} className="space-y-5">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">
              Notification &amp; Alert Channels
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {(
              [
                [
                  "emailEnquiries",
                  "Buyer & Tenant Enquiries",
                  "Notify me when someone submits an enquiry on my active properties.",
                ],
                [
                  "securityAlerts",
                  "Moderation & Security Alerts",
                  "Receive instant alerts when a listing needs changes, goes live, or account security events occur.",
                ],
                [
                  "emailSavedSearches",
                  "Market & Search Digests",
                  "Receive updates on saved property searches across your cities.",
                ],
                [
                  "productUpdates",
                  "property25 Feature Releases",
                  "Occasional notices about new Owner Dashboard capabilities.",
                ],
              ] as const
            ).map(([key, title, description]) => (
              <label
                key={key}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/50 p-4 text-sm"
              >
                <Checkbox
                  checked={settings[key]}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({ ...prev, [key]: Boolean(v) }))
                  }
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-semibold text-foreground">{title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {description}
                  </span>
                </span>
              </label>
            ))}

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Default Listing Contact Mode
                </label>
                <select
                  value={settings.publicContactPreference}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      publicContactPreference: e.target.value as PublicContactPreferenceValue,
                    }))
                  }
                  className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"
                >
                  <option value="ENQUIRY_AND_PHONE">Platform Enquiry &amp; Callback Request</option>
                  <option value="ENQUIRY_ONLY">Enquiry Form Only</option>
                  <option value="PHONE_ONLY">Verified Callback Preference</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-border bg-background/50 px-4 py-2.5 text-xs">
                <Checkbox
                  checked={settings.showPublicProfile}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({ ...prev, showPublicProfile: Boolean(v) }))
                  }
                />
                <span className="font-medium text-foreground">
                  Show public owner advertiser profile page
                </span>
              </label>
            </div>

            {feedback ? (
              <div
                role="status"
                className={
                  feedback.type === "success"
                    ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
                    : "flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
                }
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="accent" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Save Owner Settings</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="font-display text-lg">
            Password, Email &amp; Active Sessions
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 p-5">
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard/settings">
              <KeyRound className="h-4 w-4 text-accent" />
              <span>Change Email or Password</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard/sessions">
              <Laptop className="h-4 w-4 text-accent" />
              <span>Inspect Active Sessions</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
