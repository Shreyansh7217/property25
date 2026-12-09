"use client";

import * as React from "react";
import { CheckCircle2, Cloud, Server } from "lucide-react";
import type { UnifiedMediaStorageStatus } from "@/modules/media/providers";
import type { MediaPlatformSettingsInput } from "@/validations/media";

export function MediaSettingsConsole({
  initialSettings,
  storageStatus,
  canEditSettings = false,
}: {
  initialSettings: MediaPlatformSettingsInput;
  storageStatus: UnifiedMediaStorageStatus;
  canEditSettings?: boolean;
}) {
  const [settings, setSettings] = React.useState<MediaPlatformSettingsInput>(initialSettings);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/media/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to update media operational settings.");
        return;
      }
      setSettings(json.data);
      setNotice("Saved media platform operational settings & quotas.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
          Media Infrastructure & Quotas
        </span>
        <h2 className="mt-1 font-heading text-2xl font-bold text-slate-900">
          Media Storage, Optimization & Retention Settings
        </h2>
        <p className="text-xs text-slate-600">
          Operational limits, allowed MIME signatures, responsive image widths, upload concurrency caps, and orphan retention policy.
        </p>
      </div>

      {/* Active Storage Provider Card (Never exposes API secrets) */}
      <div className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {storageStatus.cloudinaryConfigured ? (
              <Cloud className="mt-0.5 h-6 w-6 text-emerald-400" aria-hidden="true" />
            ) : (
              <Server className="mt-0.5 h-6 w-6 text-blue-300" aria-hidden="true" />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
                Active Storage Provider ({storageStatus.environmentLabel})
              </p>
              <h2 className="mt-1 font-heading text-lg font-bold text-white">
                {storageStatus.modeLabel}
              </h2>
              {storageStatus.reason ? (
                <p className="mt-1 max-w-2xl text-xs text-slate-300">{storageStatus.reason}</p>
              ) : null}
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
              storageStatus.available
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-rose-500/20 text-rose-300"
            }`}
          >
            {storageStatus.available ? "Uploads Operational" : "Configuration Required"}
          </span>
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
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

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="ms-max-img" className="block text-xs font-bold text-slate-700">
              Max Image Size (MB)
            </label>
            <input
              id="ms-max-img"
              type="number"
              min={1}
              max={25}
              disabled={!canEditSettings}
              value={settings.maxImageSizeMb}
              onChange={(e) =>
                setSettings((p) => ({ ...p, maxImageSizeMb: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-max-vid" className="block text-xs font-bold text-slate-700">
              Max Video Size (MB)
            </label>
            <input
              id="ms-max-vid"
              type="number"
              min={5}
              max={200}
              disabled={!canEditSettings}
              value={settings.maxVideoSizeMb}
              onChange={(e) =>
                setSettings((p) => ({ ...p, maxVideoSizeMb: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-max-doc" className="block text-xs font-bold text-slate-700">
              Max Document / PDF Size (MB)
            </label>
            <input
              id="ms-max-doc"
              type="number"
              min={1}
              max={50}
              disabled={!canEditSettings}
              value={settings.maxDocSizeMb}
              onChange={(e) =>
                setSettings((p) => ({ ...p, maxDocSizeMb: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="ms-quality" className="block text-xs font-bold text-slate-700">
              Default Image Quality (50–95)
            </label>
            <input
              id="ms-quality"
              type="number"
              min={50}
              max={95}
              disabled={!canEditSettings}
              value={settings.defaultImageQuality}
              onChange={(e) =>
                setSettings((p) => ({ ...p, defaultImageQuality: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-thumb" className="block text-xs font-bold text-slate-700">
              Thumbnail Width (px)
            </label>
            <input
              id="ms-thumb"
              type="number"
              min={150}
              max={800}
              disabled={!canEditSettings}
              value={settings.thumbnailWidthPx}
              onChange={(e) =>
                setSettings((p) => ({ ...p, thumbnailWidthPx: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-card" className="block text-xs font-bold text-slate-700">
              Listing Card Width (px)
            </label>
            <input
              id="ms-card"
              type="number"
              min={320}
              max={1200}
              disabled={!canEditSettings}
              value={settings.cardWidthPx}
              onChange={(e) =>
                setSettings((p) => ({ ...p, cardWidthPx: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-gallery" className="block text-xs font-bold text-slate-700">
              Gallery Width (px)
            </label>
            <input
              id="ms-gallery"
              type="number"
              min={800}
              max={2400}
              disabled={!canEditSettings}
              value={settings.galleryWidthPx}
              onChange={(e) =>
                setSettings((p) => ({ ...p, galleryWidthPx: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="ms-conc" className="block text-xs font-bold text-slate-700">
              Max Concurrent Uploads
            </label>
            <input
              id="ms-conc"
              type="number"
              min={1}
              max={6}
              disabled={!canEditSettings}
              value={settings.maxConcurrentUploads}
              onChange={(e) =>
                setSettings((p) => ({ ...p, maxConcurrentUploads: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-orphan" className="block text-xs font-bold text-slate-700">
              Orphan Retention (Days)
            </label>
            <input
              id="ms-orphan"
              type="number"
              min={1}
              max={365}
              disabled={!canEditSettings}
              value={settings.orphanRetentionDays}
              onChange={(e) =>
                setSettings((p) => ({ ...p, orphanRetentionDays: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-user-quota" className="block text-xs font-bold text-slate-700">
              User Upload Quota (MB)
            </label>
            <input
              id="ms-user-quota"
              type="number"
              min={10}
              max={10240}
              disabled={!canEditSettings}
              value={settings.userUploadQuotaMb}
              onChange={(e) =>
                setSettings((p) => ({ ...p, userUploadQuotaMb: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="ms-agency-quota" className="block text-xs font-bold text-slate-700">
              Agency Upload Quota (MB)
            </label>
            <input
              id="ms-agency-quota"
              type="number"
              min={50}
              max={51200}
              disabled={!canEditSettings}
              value={settings.agencyUploadQuotaMb}
              onChange={(e) =>
                setSettings((p) => ({ ...p, agencyUploadQuotaMb: Number(e.target.value) }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ms-guidance" className="block text-xs font-bold text-slate-700">
            Upload Guidance Copy (Displayed in Uploader Widgets)
          </label>
          <textarea
            id="ms-guidance"
            rows={2}
            disabled={!canEditSettings}
            value={settings.uploadGuidanceText ?? ""}
            onChange={(e) =>
              setSettings((p) => ({ ...p, uploadGuidanceText: e.target.value }))
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
        </div>

        {canEditSettings ? (
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-brand-primary px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-primary-hover disabled:opacity-60"
          >
            {busy ? "Saving Settings..." : "Save Media Settings"}
          </button>
        ) : (
          <p className="text-xs font-semibold text-amber-800">
            Super Admin privileges are required to modify operational storage quotas.
          </p>
        )}
      </form>
    </div>
  );
}
