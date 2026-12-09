"use client";

import * as React from "react";
import { CheckCircle2, Eye, Menu, Palette, RefreshCw, ShieldCheck } from "lucide-react";
import {
  CmsEditorialActionBar,
  type CmsSaveStatus,
} from "@/components/admin/cms-save-bar";
import { BrandLogo } from "@/components/brand/brand-logo";
import { MediaPickerTriggerButton } from "@/components/media/global-media-picker";
import { OptimizedMediaImage } from "@/components/media/optimized-media";
import { Button } from "@/components/ui/button";
import {
  BRAND_ASSETS,
  BRAND_COLORS,
  BRAND_MONOGRAM,
  BRAND_NAME,
  BRAND_TAGLINE,
} from "@/lib/constants/brand";
import type { CmsSettingsInput } from "@/validations/cms";
import type { BrandingConfigInput } from "@/validations/media";

export function BrandingStudio({
  initialPublished,
  initialDraft,
  initialVersion,
  initialPublishedVersion,
  initialSiteSettings,
  initialSiteSettingsVersion,
}: {
  initialPublished: BrandingConfigInput;
  initialDraft: BrandingConfigInput;
  initialVersion: number;
  initialPublishedVersion: number;
  initialSiteSettings?: CmsSettingsInput | null;
  initialSiteSettingsVersion?: number;
}) {
  const [draft, setDraft] = React.useState<BrandingConfigInput>(initialDraft);
  const [published, setPublished] = React.useState<BrandingConfigInput>(initialPublished);
  const [version, setVersion] = React.useState(initialVersion);
  const [publishedVersion, setPublishedVersion] = React.useState(initialPublishedVersion);
  const [siteSettings, setSiteSettings] = React.useState<CmsSettingsInput | null>(
    initialSiteSettings ?? null
  );
  const [siteSettingsVersion, setSiteSettingsVersion] = React.useState<number>(
    initialSiteSettingsVersion ?? 1
  );
  const [busy, setBusy] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<CmsSaveStatus>("idle");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function saveDraft() {
    setBusy(true);
    setSaveStatus("saving");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/website/branding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to save branding draft.");
        setSaveStatus("failed");
        return;
      }
      setVersion(json.data.version);

      if (siteSettings) {
        const settingsRes = await fetch("/api/admin/cms/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedVersion: siteSettingsVersion,
            settings: {
              ...siteSettings,
              faviconUrl: draft.faviconUrl,
              ogImageUrl: draft.ogShareImageUrl,
            },
          }),
        });
        if (settingsRes.ok) {
          const settingsJson = await settingsRes.json();
          if (typeof settingsJson?.version === "number") {
            setSiteSettingsVersion(settingsJson.version);
          }
        }
      }

      setSaveStatus("saved");
      setNotice(
        `Saved ${siteSettings?.siteName || BRAND_NAME} branding draft v${json.data.version}. Preview carefully before publishing.`
      );
    } finally {
      setBusy(false);
    }
  }

  async function publishBranding() {
    setBusy(true);
    setSaveStatus("publishing");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/website/branding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to publish branding.");
        setSaveStatus("failed");
        return;
      }
      setPublished(json.data.published);
      setPublishedVersion(json.data.publishedVersion);

      if (siteSettings) {
        const syncedSettings: CmsSettingsInput = {
          ...siteSettings,
          faviconUrl: draft.faviconUrl,
          ogImageUrl: draft.ogShareImageUrl,
        };
        const settingsSaveRes = await fetch("/api/admin/cms/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedVersion: siteSettingsVersion,
            settings: syncedSettings,
          }),
        });
        let latestVersion = siteSettingsVersion;
        if (settingsSaveRes.ok) {
          const savedJson = await settingsSaveRes.json();
          if (typeof savedJson?.version === "number") {
            latestVersion = savedJson.version;
            setSiteSettingsVersion(latestVersion);
          }
        }
        const pubRes = await fetch("/api/admin/cms/settings/publish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: latestVersion }),
        });
        if (pubRes.ok) {
          const pubJson = await pubRes.json();
          if (typeof pubJson?.version === "number") {
            setSiteSettingsVersion(pubJson.version);
          }
        }
      }

      setSaveStatus("published");
      setNotice(
        `Published ${siteSettings?.siteName || BRAND_NAME} branding, icons, and website identity v${json.data.publishedVersion}.`
      );
    } finally {
      setBusy(false);
    }
  }

  function restoreOfficialDefaults() {
    setDraft({
      ...draft,
      primaryLogoUrl: BRAND_ASSETS.primaryLogo,
      darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
      headerLogoUrl: BRAND_ASSETS.primaryLogo,
      footerLogoUrl: BRAND_ASSETS.primaryLogo,
      faviconUrl: BRAND_ASSETS.faviconSvg,
      appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
      ogShareImageUrl: BRAND_ASSETS.ogImage,
      defaultPropertyCoverUrl: BRAND_ASSETS.defaultPropertyCover,
    });
    if (siteSettings) {
      setSiteSettings({
        ...siteSettings,
        siteName: BRAND_NAME,
        tagline: BRAND_TAGLINE,
        copyrightLabel: "All rights reserved.",
        faviconUrl: BRAND_ASSETS.faviconSvg,
        ogImageUrl: BRAND_ASSETS.ogImage,
      });
    }
    setSaveStatus("unsaved");
    setNotice(
      `Loaded official ${BRAND_NAME} default logos, favicons, and metadata into draft. Save or publish to apply.`
    );
  }

  const brandSlots: Array<{
    key: keyof BrandingConfigInput;
    assetIdKey?: keyof BrandingConfigInput;
    label: string;
    helper: string;
    selectionMode: "logo" | "favicon" | "single-image";
    purpose: "BRAND_LOGO" | "FAVICON" | "CMS_CONTENT_IMAGE";
    darkPreview?: boolean;
  }> = [
    {
      key: "primaryLogoUrl",
      assetIdKey: "primaryLogoAssetId",
      label: "Primary Horizontal Logo",
      helper: "Full vector wordmark & symbol for light backgrounds (`/branding/land-space-finder-logo.svg`).",
      selectionMode: "logo",
      purpose: "BRAND_LOGO",
    },
    {
      key: "darkLogoUrl",
      assetIdKey: "darkLogoAssetId",
      label: "White / Dark-Background Logo",
      helper: "High-contrast white logo variant for navy surfaces (`/branding/land-space-finder-logo-white.svg`).",
      selectionMode: "logo",
      purpose: "BRAND_LOGO",
      darkPreview: true,
    },
    {
      key: "headerLogoUrl",
      assetIdKey: "headerLogoAssetId",
      label: "Header Navbar Logo",
      helper: "Displayed in the primary website navigation bar across desktop and mobile.",
      selectionMode: "logo",
      purpose: "BRAND_LOGO",
    },
    {
      key: "footerLogoUrl",
      assetIdKey: "footerLogoAssetId",
      label: "Footer Brand Logo",
      helper: "Displayed alongside property25 footer links and copyright notice.",
      selectionMode: "logo",
      purpose: "BRAND_LOGO",
    },
    {
      key: "faviconUrl",
      assetIdKey: "faviconAssetId",
      label: "Website Favicon (Browser Tab Icon)",
      helper: "Official crisp vector & ICO favicon (`/icon.svg?v=lsf2`).",
      selectionMode: "favicon",
      purpose: "FAVICON",
    },
    {
      key: "appleTouchIconUrl",
      assetIdKey: "appleTouchIconAssetId",
      label: "Apple Touch Icon (180×180)",
      helper: "Home-screen bookmark icon (`/apple-icon.png?v=lsf2`).",
      selectionMode: "favicon",
      purpose: "FAVICON",
    },
    {
      key: "ogShareImageUrl",
      assetIdKey: "ogShareImageAssetId",
      label: "Default Social / Open Graph Image (1200×630)",
      helper: "Displayed when property25 links are shared on WhatsApp, LinkedIn, or X.",
      selectionMode: "single-image",
      purpose: "CMS_CONTENT_IMAGE",
    },
    {
      key: "defaultPropertyCoverUrl",
      label: "Default Property Fallback Cover",
      helper: "Displayed gracefully when a property listing has no uploaded photograph.",
      selectionMode: "single-image",
      purpose: "CMS_CONTENT_IMAGE",
    },
  ];

  const previewName = siteSettings?.siteName || BRAND_NAME;
  const previewTagline = siteSettings?.tagline || BRAND_TAGLINE;

  return (
    <div className="space-y-6">
      {/* Unified UI-07 Branding Action Bar */}
      <CmsEditorialActionBar
        eyebrow={`Super Admin • ${BRAND_NAME} Identity & Icons`}
        title="Brand Assets, Logos & Favicon Studio"
        subtitle={`Official Display Name: ${BRAND_NAME} (${BRAND_MONOGRAM}) • Draft v${version} • Published v${publishedVersion}`}
        status={saveStatus}
        draftVersion={version}
        publishedVersion={publishedVersion}
        busy={busy}
        saveLabel="Save Draft"
        publishLabel="Publish Branding Live"
        onSaveDraft={() => void saveDraft()}
        onPublish={() => void publishBranding()}
        extraActions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={restoreOfficialDefaults}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Official Defaults</span>
          </Button>
        }
      />

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
        >
          {error}
        </div>
      ) : null}

      {/* Browser Tab, Light/Dark Navbar, Mobile Header & Brand Palette Preview */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#110D10] p-5 text-[#FAF6F0] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Live Brand, Favicon, Mobile &amp; Navbar Legibility Preview</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Active Published Favicon: {published.faviconUrl}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {/* Simulated Browser Tab */}
          <div className="flex items-center gap-2 rounded-t-xl border border-white/15 bg-slate-900 px-3.5 py-2 text-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.faviconUrl}
              alt="Favicon preview"
              className="h-4 w-4 rounded-sm object-contain"
            />
            <span className="font-semibold text-white">
              {previewName} | Buy, Sell &amp; Rent Properties
            </span>
          </div>

          {/* Simulated Desktop Light Navbar Lockup */}
          <div className="flex items-center rounded-xl bg-white px-4 py-2.5 text-slate-900 shadow">
            <BrandLogo
              variant="header"
              siteName={previewName}
              customLogoUrl={draft.headerLogoUrl}
            />
          </div>

          {/* Simulated Mobile Header Bar */}
          <div
            data-testid="branding-mobile-header-preview"
            className="flex w-60 items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900 shadow"
          >
            <BrandLogo
              variant="header"
              siteName={previewName}
              customLogoUrl={draft.headerLogoUrl}
            />
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600">
              <Menu className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          {/* Simulated Deep-Navy Footer Lockup */}
          <div className="flex items-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5">
            <BrandLogo
              variant="dark"
              siteName={previewName}
              subtitle={previewTagline}
            />
          </div>
        </div>

        {/* Approved Brand Palette */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-[11px]">
          <span className="inline-flex items-center gap-1 text-slate-300">
            <Palette className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
            Palette:
          </span>
          {[
            { name: "Primary Navy", hex: BRAND_COLORS.primaryNavy },
            { name: "Velvet Merlot", hex: BRAND_COLORS.velvetMerlot },
            { name: "Champagne Gold", hex: BRAND_COLORS.champagneGold },
            { name: "Silk Cream", hex: BRAND_COLORS.silkCream },
            { name: "Slate", hex: BRAND_COLORS.slate },
          ].map((c) => (
            <span
              key={c.hex}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-slate-100"
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/30"
                style={{ backgroundColor: c.hex }}
              />
              {c.name} ({c.hex})
            </span>
          ))}
        </div>
      </div>

      {/* Site Display Identity Controls (when SiteSetting draft is wired) */}
      {siteSettings ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-heading text-base font-bold text-slate-900">
            Public Brand Identity &amp; Footer Configuration
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Synced automatically with public website header, footer, and global SEO metadata upon publish.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1 text-xs font-semibold text-slate-700">
              <span>Official Display Name</span>
              <input
                type="text"
                value={siteSettings.siteName}
                onChange={(e) =>
                  setSiteSettings((prev) =>
                    prev ? { ...prev, siteName: e.target.value } : prev
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-700">
              <span>Public Tagline</span>
              <input
                type="text"
                value={siteSettings.tagline}
                onChange={(e) =>
                  setSiteSettings((prev) =>
                    prev ? { ...prev, tagline: e.target.value } : prev
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-700">
              <span>Footer Copyright Label</span>
              <input
                type="text"
                value={siteSettings.copyrightLabel}
                onChange={(e) =>
                  setSiteSettings((prev) =>
                    prev ? { ...prev, copyrightLabel: e.target.value } : prev
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-700">
              <span>Default SEO Title</span>
              <input
                type="text"
                value={siteSettings.defaultSeoTitle}
                onChange={(e) =>
                  setSiteSettings((prev) =>
                    prev ? { ...prev, defaultSeoTitle: e.target.value } : prev
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-700">
              <span>Default SEO Description</span>
              <input
                type="text"
                value={siteSettings.defaultSeoDescription}
                onChange={(e) =>
                  setSiteSettings((prev) =>
                    prev ? { ...prev, defaultSeoDescription: e.target.value } : prev
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-1">
              <span>Footer Description</span>
              <input
                type="text"
                value={siteSettings.footerDescription}
                onChange={(e) =>
                  setSiteSettings((prev) =>
                    prev ? { ...prev, footerDescription: e.target.value } : prev
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
              />
            </label>
          </div>
        </div>
      ) : null}

      {/* Editable Brand Asset Slots */}
      <div className="grid gap-5 md:grid-cols-2">
        {brandSlots.map((slot) => {
          const val = String(draft[slot.key] ?? "");
          return (
            <div
              key={slot.key}
              className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border p-2 ${
                    slot.darkPreview
                      ? "border-[#D4AF37]/30 bg-[#0A0709]"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  {val ? (
                    val.endsWith(".svg") || val.includes("/icon.svg") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={val} alt={slot.label} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <OptimizedMediaImage
                        src={val}
                        alt={slot.label}
                        variant="tinyThumb"
                        sizes="96px"
                      />
                    )
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-heading text-sm font-bold text-slate-900">
                    {slot.label}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">{slot.helper}</p>
                </div>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  aria-label={slot.label}
                  value={val}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, [slot.key]: e.target.value }));
                    setSaveStatus("unsaved");
                  }}
                  className="w-full rounded-xl border border-border px-3 py-2 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
                />
                <MediaPickerTriggerButton
                  label="Select from Media Library"
                  selectionMode={slot.selectionMode}
                  defaultPurpose={slot.purpose}
                  onAssetSelected={(asset) => {
                    setDraft((prev) => ({
                      ...prev,
                      [slot.key]: asset.publicUrl,
                      ...(slot.assetIdKey ? { [slot.assetIdKey]: asset.id } : {}),
                    }));
                    setSaveStatus("unsaved");
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
