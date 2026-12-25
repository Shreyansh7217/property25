"use client";

import * as React from "react";
import { CheckCircle2, Save, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import { AdminPanel } from "@/components/admin/admin-enterprise-primitives";
import { PaymentStatusBadge } from "@/components/admin/monetization-management-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { EARLY_ACCESS_POPUP_INTERVAL_MS } from "@/lib/constants/launch-waitlist";

function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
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
      const result = (await response.json().catch(() => ({}))) as EarlyAccessCampaignConfig & {
        message?: string;
      };
      if (!response.ok)
        throw new Error(result.message ?? "Campaign settings could not be saved.");
      setSettings(result);
      setStartsAt(toLocalDateTime(result.startsAt));
      setEndsAt(toLocalDateTime(result.endsAt));
      setMessage(
        "Campaign settings saved. New site visitors will receive the updated offer without a frontend rebuild."
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Campaign settings could not be saved."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPanel
      title="₹25 Registration Campaign Configuration"
      description="Runtime offer configuration shown once per visitor. Registrations capture explicit consent — form submission is not payment confirmation and introduces zero recurring charges."
      icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
      badge={
        <PaymentStatusBadge
          status={
            settings.enabled
              ? "ACTIVE"
              : settings.campaignEnabled
                ? "PENDING"
                : "DRAFT"
          }
        />
      }
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <form onSubmit={save} className="space-y-4 xl:col-span-2">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex items-center gap-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 px-3.5 py-2.5 text-xs font-semibold text-p25-neutral-900">
              <input
                type="checkbox"
                checked={settings.campaignEnabled}
                disabled={!canManage}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    campaignEnabled: event.target.checked,
                  }))
                }
                className="size-4 accent-burgundy-700"
              />
              <span>Enable public campaign popup (shown once per visitor)</span>
            </label>
            <div className="space-y-1.5">
              <label htmlFor="early-access-price" className="text-xs font-semibold text-p25-neutral-900">
                Offer price (₹ · Standard ₹25)
              </label>
              <Input
                id="early-access-price"
                type="number"
                min={1}
                max={100000}
                step={1}
                value={settings.offerPrice}
                disabled={!canManage}
                onChange={(event) =>
                  setSettings((current) => {
                    const offerPrice = Number(event.target.value);
                    const isDefaultCta = current.ctaText === `Unlock ₹${current.offerPrice} Offer`;
                    return {
                      ...current,
                      offerPrice,
                      ...(isDefaultCta ? { ctaText: `Unlock ₹${offerPrice} Offer` } : {}),
                    };
                  })
                }
                className="h-9 border-p25-neutral-200 bg-surface text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="early-access-campaign-id" className="text-xs font-semibold text-p25-neutral-900">
                Campaign ID
              </label>
              <Input
                id="early-access-campaign-id"
                maxLength={80}
                value={settings.campaignId}
                disabled={!canManage}
                onChange={(event) =>
                  setSettings((current) => ({ ...current, campaignId: event.target.value }))
                }
                className="h-9 border-p25-neutral-200 bg-surface font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="early-access-cta" className="text-xs font-semibold text-p25-neutral-900">
                Offer CTA text
              </label>
              <Input
                id="early-access-cta"
                maxLength={48}
                value={settings.ctaText}
                disabled={!canManage}
                onChange={(event) =>
                  setSettings((current) => ({ ...current, ctaText: event.target.value }))
                }
                className="h-9 border-p25-neutral-200 bg-surface text-xs"
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="early-access-headline" className="text-xs font-semibold text-p25-neutral-900">
                Campaign headline
              </label>
              <textarea
                id="early-access-headline"
                rows={2}
                maxLength={180}
                value={settings.headline}
                disabled={!canManage}
                onChange={(event) =>
                  setSettings((current) => ({ ...current, headline: event.target.value }))
                }
                className="w-full resize-y rounded-lg border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="early-access-start" className="text-xs font-semibold text-p25-neutral-900">
                Campaign start (optional)
              </label>
              <Input
                id="early-access-start"
                type="datetime-local"
                value={startsAt}
                disabled={!canManage}
                onChange={(event) => setStartsAt(event.target.value)}
                className="h-9 border-p25-neutral-200 bg-surface text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="early-access-end" className="text-xs font-semibold text-p25-neutral-900">
                Campaign end (optional)
              </label>
              <Input
                id="early-access-end"
                type="datetime-local"
                value={endsAt}
                disabled={!canManage}
                onChange={(event) => setEndsAt(event.target.value)}
                className="h-9 border-p25-neutral-200 bg-surface text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-p25-neutral-200 pt-3">
            <p className="inline-flex max-w-xl items-center gap-1.5 text-[11px] text-slate-blue-700">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-burgundy-700" aria-hidden="true" />
              <span>
                Shown once per visitor without false urgency timers. Stored in MongoDB and applied at runtime.
              </span>
            </p>
            {canManage ? (
              <Button
                type="submit"
                size="sm"
                disabled={busy}
                className="bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
              >
                <Save className="mr-1.5 size-3.5" aria-hidden="true" />
                {busy ? "Saving…" : "Save campaign settings"}
              </Button>
            ) : (
              <p className="text-xs text-slate-blue-700">
                You have view-only access to campaign settings.
              </p>
            )}
          </div>
          {message ? (
            <p
              role="status"
              className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{message}</span>
            </p>
          ) : null}
        </form>

        {/* Honest Offer Preview Card */}
        <aside className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-burgundy-700">
            Live Visitor Offer Preview
          </p>
          <div className="mt-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle space-y-3">
            <span className="inline-flex items-center gap-1 rounded-full border border-burgundy-200 bg-ivory-100 px-2.5 py-0.5 text-[10.5px] font-bold text-burgundy-700">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>₹{settings.offerPrice} Early Access Offer</span>
            </span>
            <p className="font-display text-sm font-bold leading-snug text-p25-neutral-900">
              {settings.headline || "List properties on Property25 at our launch offer."}
            </p>
            <div className="rounded-lg bg-burgundy-700 px-3 py-2 text-center text-xs font-semibold text-white">
              {settings.ctaText || `Unlock ₹${settings.offerPrice} Offer`}
            </div>
            <p className="text-[10.5px] leading-relaxed text-slate-blue-700">
              One-time registration lead capture with explicit consent checkbox. No automatic recurring charges.
            </p>
          </div>
        </aside>
      </div>
    </AdminPanel>
  );
}
