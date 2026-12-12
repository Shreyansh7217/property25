"use client";

import * as React from "react";
import { Save, Settings2 } from "lucide-react";
import type { EarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { EARLY_ACCESS_POPUP_INTERVAL_MS } from "@/lib/constants/launch-waitlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function EarlyAccessCampaignSettings({
  initial,
  canManage,
}: {
  initial: EarlyAccessCampaignConfig;
  canManage: boolean;
}) {
  const [settings, setSettings] = React.useState(initial);
  const [startsAt, setStartsAt] = React.useState(toLocalDateTime(initial.startsAt));
  const [endsAt, setEndsAt] = React.useState(toLocalDateTime(initial.endsAt));
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || busy) return;
    setBusy(true);
    setMessage("");
    const payload = {
      enabled: settings.campaignEnabled,
      displayDelayMs: EARLY_ACCESS_POPUP_INTERVAL_MS,
      repeatFrequencyDays: 0,
      headline: settings.headline,
      offerPrice: Number(settings.offerPrice),
      ctaText: settings.ctaText,
      campaignId: settings.campaignId,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    };
    try {
      const response = await fetch("/api/admin/early-access-campaign", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => ({}))) as EarlyAccessCampaignConfig & { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Campaign settings could not be saved.");
      setSettings(result);
      setStartsAt(toLocalDateTime(result.startsAt));
      setEndsAt(toLocalDateTime(result.endsAt));
      setMessage("Campaign settings saved. New site visitors will receive the updated offer without a frontend rebuild.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Campaign settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-foreground"><Settings2 className="size-4 text-primary" aria-hidden="true" /> Campaign settings</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Stored in the campaign settings collection and applied at runtime.</p>
        </div>
        <span className={settings.enabled ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800" : "rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"}>
          {settings.enabled ? "Live on public site" : settings.campaignEnabled ? "Waiting for campaign dates / launch mode" : "Popup disabled"}
        </span>
      </div>

      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-2">
          <label className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm font-medium">
            <input type="checkbox" checked={settings.campaignEnabled} disabled={!canManage} onChange={(event) => setSettings((current) => ({ ...current, campaignEnabled: event.target.checked }))} className="size-4 accent-primary" />
            Enable popup campaign
          </label>
          <div className="space-y-1.5">
            <label htmlFor="early-access-price" className="text-xs font-medium">Offer price (₹)</label>
            <Input id="early-access-price" type="number" min={1} max={100000} step={1} value={settings.offerPrice} disabled={!canManage} onChange={(event) => setSettings((current) => {
              const offerPrice = Number(event.target.value);
              const isDefaultCta = current.ctaText === `Unlock ₹${current.offerPrice} Offer`;
              return { ...current, offerPrice, ...(isDefaultCta ? { ctaText: `Unlock ₹${offerPrice} Offer` } : {}) };
            })} />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="early-access-campaign-id" className="text-xs font-medium">Campaign ID</label>
            <Input id="early-access-campaign-id" maxLength={80} value={settings.campaignId} disabled={!canManage} onChange={(event) => setSettings((current) => ({ ...current, campaignId: event.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="early-access-cta" className="text-xs font-medium">Offer CTA text</label>
            <Input id="early-access-cta" maxLength={48} value={settings.ctaText} disabled={!canManage} onChange={(event) => setSettings((current) => ({ ...current, ctaText: event.target.value }))} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="early-access-headline" className="text-xs font-medium">Campaign headline</label>
            <textarea id="early-access-headline" rows={2} maxLength={180} value={settings.headline} disabled={!canManage} onChange={(event) => setSettings((current) => ({ ...current, headline: event.target.value }))} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="early-access-start" className="text-xs font-medium">Campaign start (optional)</label>
            <Input id="early-access-start" type="datetime-local" value={startsAt} disabled={!canManage} onChange={(event) => setStartsAt(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="early-access-end" className="text-xs font-medium">Campaign end (optional)</label>
            <Input id="early-access-end" type="datetime-local" value={endsAt} disabled={!canManage} onChange={(event) => setEndsAt(event.target.value)} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p className="max-w-2xl text-xs leading-5 text-muted-foreground">The registration form appears five seconds after a public page loads and repeats five seconds after dismissal. Campaign content and dates are stored in MongoDB and applied at runtime.</p>
          {canManage ? <Button type="submit" disabled={busy}><Save className="mr-2 size-4" aria-hidden="true" />{busy ? "Saving…" : "Save campaign settings"}</Button> : <p className="text-xs text-muted-foreground">You have view-only access to campaign settings.</p>}
        </div>
        {message ? <p role="status" className="text-sm text-muted-foreground">{message}</p> : null}
      </form>
    </section>
  );
}
