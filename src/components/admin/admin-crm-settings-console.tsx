"use client";

import * as React from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminCrmSubnav } from "@/components/admin/crm-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ENQUIRY_INTENTS,
  type CrmPlatformSettingsInput,
  type EnquiryIntentValue,
} from "@/validations/crm";
import type { WhatsappConfigStatus } from "@/modules/crm/whatsapp";

export function AdminCrmSettingsConsole({
  initialSettings,
  whatsappStatus,
}: {
  initialSettings: CrmPlatformSettingsInput;
  whatsappStatus: WhatsappConfigStatus;
}) {
  const [settings, setSettings] = React.useState<CrmPlatformSettingsInput>(initialSettings);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  function toggleIntent(intent: EnquiryIntentValue) {
    setSettings((prev) => {
      const exists = prev.supportedEnquiryTypes.includes(intent);
      const next = exists
        ? prev.supportedEnquiryTypes.filter((x) => x !== intent)
        : [...prev.supportedEnquiryTypes, intent];
      if (next.length === 0) return prev;
      return { ...prev, supportedEnquiryTypes: next };
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/crm/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: json?.message ?? json?.error ?? "Failed to update CRM platform settings.",
        });
        return;
      }
      setSettings(json);
      setMessage({ type: "success", text: "CRM rules and messaging policies saved to the database." });
    } catch {
      setMessage({ type: "error", text: "Network error while saving settings." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="CRM Policy, WhatsApp & Enquiry Settings"
      eyebrow="Central CRM · Platform Rules"
      description="Control guest enquiry eligibility, duplicate suppression cooldown, site visit lead hours, contact reveal policies, and notification channels."
    >
      <div className="mb-5">
        <AdminCrmSubnav active="settings" />
      </div>
      <form onSubmit={save} className="space-y-6">
        {message ? (
          <div
            className={
              message.type === "error"
                ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
                : "flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200"
            }
          >
            {message.type === "success" ? <CheckCircle2 className="h-4 w-4" /> : null}
            <span>{message.text}</span>
          </div>
        ) : null}

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">
              WhatsApp Cloud API Configuration Status
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2 pt-4 text-xs">
            <Badge variant={whatsappStatus.configured ? "default" : "outline"}>
              Cloud API: {whatsappStatus.configured ? "Configured" : "Not Configured (Safe Mock-Free Fallback)"}
            </Badge>
            <Badge variant="outline">
              Access Token: {whatsappStatus.hasAccessToken ? "Present" : "Missing"}
            </Badge>
            <Badge variant="outline">
              Phone ID: {whatsappStatus.hasPhoneNumberId ? "Present" : "Missing"}
            </Badge>
            <Badge variant="outline">
              Webhook Verify Token: {whatsappStatus.hasVerifyToken ? "Present" : "Missing"}
            </Badge>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">Supported Enquiry Intents</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 pt-4 text-xs">
            {ENQUIRY_INTENTS.map((intent) => {
              const checked = settings.supportedEnquiryTypes.includes(intent);
              return (
                <button
                  key={intent}
                  type="button"
                  onClick={() => toggleIntent(intent)}
                  className={`rounded-lg border px-3 py-1.5 font-semibold transition ${
                    checked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  {intent.replaceAll("_", " ")}
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">Throttling, Windows &amp; Policies</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1">
              <span className="font-semibold text-foreground">Default Follow-Up Hours</span>
              <input
                type="number"
                min={1}
                max={168}
                value={settings.defaultFollowUpHours}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, defaultFollowUpHours: Number(e.target.value) || 24 }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-foreground">Duplicate Suppression Window (mins)</span>
              <input
                type="number"
                min={1}
                max={1440}
                value={settings.duplicateWindowMinutes}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    duplicateWindowMinutes: Number(e.target.value) || 30,
                  }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-foreground">Max Enquiries / Hour / IP</span>
              <input
                type="number"
                min={1}
                max={120}
                value={settings.maxEnquiriesPerHourPerIp}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    maxEnquiriesPerHourPerIp: Number(e.target.value) || 12,
                  }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-foreground">Site Visit Min Lead Notice (hrs)</span>
              <input
                type="number"
                min={0}
                max={72}
                value={settings.siteVisitMinLeadHours}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, siteVisitMinLeadHours: Number(e.target.value) || 0 }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-foreground">Data Retention (Days)</span>
              <input
                type="number"
                min={30}
                max={3650}
                value={settings.retentionDays}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, retentionDays: Number(e.target.value) || 730 }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-foreground">Consent Version Tag</span>
              <input
                type="text"
                value={settings.consentTextVersion}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, consentTextVersion: e.target.value }))
                }
                className="w-full rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
          </CardContent>

          <CardContent className="space-y-3 border-t border-border pt-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: "allowGuestEnquiries", label: "Allow Unauthenticated Guest Enquiries" },
                { key: "allowGuestSiteVisits", label: "Allow Guest Site Visit Requests" },
                { key: "allowOwnerFollowUps", label: "Enable Owner Portal Follow-Ups" },
                { key: "allowContactReveal", label: "Allow Authorized Phone Desk Reveal" },
                { key: "enableEmailNotifications", label: "Enable Transactional Email Outbox" },
                { key: "enableWhatsappNotifications", label: "Enable WhatsApp Cloud API Outbox" },
              ].map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background p-3"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(settings[toggle.key as keyof CrmPlatformSettingsInput])}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, [toggle.key]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-primary"
                  />
                  <span className="font-medium text-foreground">{toggle.label}</span>
                </label>
              ))}
            </div>

            <label className="block space-y-1 pt-2">
              <span className="font-semibold text-foreground">Consent Copy</span>
              <textarea
                rows={2}
                value={settings.consentTextBody}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, consentTextBody: e.target.value }))
                }
                className="w-full rounded-xl border border-border bg-background p-3 text-xs"
              />
            </label>

            <div className="flex items-center justify-between pt-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-accent" />
                Enforced server-side across public forms and outbox workers.
              </span>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                Save CRM Platform Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </AdminShell>
  );
}
