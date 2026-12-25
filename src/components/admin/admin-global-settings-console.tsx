"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Globe,
  HardDrive,
  Lock,
  Palette,
  Plug,
  Settings,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  AdminGovernanceSubnav,
  GovernanceStatusBadge,
  LockedSecurityGovernanceCard,
} from "@/components/admin/security-governance-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export type GlobalSettingsSection =
  | "GENERAL"
  | "REGISTRATION"
  | "LISTINGS_MEDIA"
  | "REGIONAL"
  | "INTEGRATIONS"
  | "MAINTENANCE_BACKUPS";

export interface PlatformIntegrationStatusCard {
  id: string;
  category: string;
  name: string;
  status: "CONFIGURED" | "DEV_CAPTURE" | "NOT_CONFIGURED" | "DEGRADED";
  environment: string;
  details: string;
  manageHref?: string;
  manageLabel?: string;
}

export interface AdminGlobalSettingsData {
  brandName: string;
  publicAppUrl: string;
  postingSummary: {
    maxImages: number;
    maxVideos: number;
    maxFloorPlans: number;
    maxBrochures: number;
    moderationRequired: boolean;
    reReviewOnPublishedEdit: boolean;
    allowedPurposes: string[];
    allowedRoles: string[];
  };
  mediaSummary: {
    maxImageSizeMb: number;
    maxVideoSizeMb: number;
    maxDocSizeMb: number;
    orphanRetentionDays: number;
    storageModeLabel: string;
    storageAvailable: boolean;
  };
  integrations: PlatformIntegrationStatusCard[];
}

const SETTINGS_NAV_ITEMS: Array<{
  id: GlobalSettingsSection;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "GENERAL",
    label: "General & Branding",
    description: "Brand identity, approved palette & public URL",
    icon: Palette,
  },
  {
    id: "REGISTRATION",
    label: "Registration & Access",
    description: "Public signup roles & verification gates",
    icon: UserCheck,
  },
  {
    id: "LISTINGS_MEDIA",
    label: "Listings & Media",
    description: "Posting rules, moderation & upload quotas",
    icon: Building2,
  },
  {
    id: "REGIONAL",
    label: "Regional & India Locale",
    description: "INR currency, IST timezone & stamp duty",
    icon: Globe,
  },
  {
    id: "INTEGRATIONS",
    label: "Integrations Center",
    description: "Payments, email, SMS, storage & search",
    icon: Plug,
  },
  {
    id: "MAINTENANCE_BACKUPS",
    label: "Maintenance & Backups",
    description: "Operational freeze & backup governance",
    icon: Wrench,
  },
];

export function AdminGlobalSettingsConsole({
  data,
  initialSection = "GENERAL",
}: {
  data: AdminGlobalSettingsData;
  initialSection?: GlobalSettingsSection;
}) {
  const [section, setSection] = React.useState<GlobalSettingsSection>(initialSection);

  const configuredIntegrationsCount = data.integrations.filter(
    (i) => i.status === "CONFIGURED"
  ).length;

  return (
    <div className="space-y-5" data-testid="admin-global-settings">
      <AdminGovernanceSubnav active="settings" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Vertical Settings Navigation */}
        <aside
          aria-label="Global platform settings categories"
          className="rounded-2xl border border-p25-neutral-200 bg-surface p-3 shadow-subtle lg:col-span-3"
        >
          <p className="px-2.5 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
            Configuration Domains
          </p>
          <div className="space-y-1">
            {SETTINGS_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isCurrent = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors",
                    isCurrent
                      ? "bg-burgundy-700 text-white shadow-subtle"
                      : "text-p25-neutral-900 hover:bg-ivory-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0",
                      isCurrent ? "text-white" : "text-burgundy-700"
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold">{item.label}</p>
                    <p
                      className={cn(
                        "mt-0.5 text-[11px] leading-snug",
                        isCurrent ? "text-white/85" : "text-slate-blue-700"
                      )}
                    >
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Settings Workspace */}
        <main className="space-y-5 lg:col-span-9">
          {section === "GENERAL" ? (
            <section className="space-y-5 rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle">
              <div className="flex flex-col items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    General &amp; Brand Identity
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-p25-neutral-900">
                    Platform Identity &amp; Approved Design Governance
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-blue-700">
                    Core marketplace branding, logos, and site copy are managed via versioned CMS snapshots without unrestricted custom CSS or scripts.
                  </p>
                </div>
                <GovernanceStatusBadge status="ACTIVE" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-600">
                    Approved Platform Brand
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-p25-neutral-900">
                    {data.brandName}
                  </p>
                  <p className="mt-1 text-xs text-slate-blue-700">
                    Canonical Public URL:{" "}
                    <code className="font-mono text-p25-neutral-900">{data.publicAppUrl}</code>
                  </p>
                </div>

                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-600">
                    Locked Brand Palette Tokens
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    {[
                      { name: "Burgundy", hex: "#6B0F29", swatch: "bg-burgundy-700" },
                      { name: "Slate Blue", hex: "#2F4A64", swatch: "bg-slate-blue-700" },
                      { name: "Ivory", hex: "#F8F4EA", swatch: "bg-ivory-50 border border-p25-neutral-200" },
                      { name: "Deep Slate", hex: "#1E2936", swatch: "bg-p25-neutral-900" },
                    ].map((c) => (
                      <span
                        key={c.hex}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-p25-neutral-200 bg-surface px-2 py-1 text-p25-neutral-900"
                      >
                        <span className={cn("h-3 w-3 rounded-sm", c.swatch)} aria-hidden="true" />
                        <span>{c.hex}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button
                  asChild
                  size="sm"
                  className="gap-1.5 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                >
                  <Link href="/admin/website/branding">
                    <span>Open Branding &amp; Logo Studio</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                  <Link href="/admin/cms">
                    <span>Edit Site Copy &amp; Footer</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </section>
          ) : null}

          {section === "REGISTRATION" ? (
            <section className="space-y-5 rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle">
              <div className="flex flex-col items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    Registration &amp; Account Isolation
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-p25-neutral-900">
                    Self-Registration Rules &amp; Role Verification Gates
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-blue-700">
                    Enforced server-side across public signup and authentication handlers.
                  </p>
                </div>
                <GovernanceStatusBadge status="ENFORCED" />
              </div>

              <div className="divide-y divide-p25-neutral-200 rounded-xl border border-p25-neutral-200">
                {[
                  {
                    label: "Allowed Public Marketplace Roles",
                    value: "BUYER, TENANT, OWNER, BROKER (pending verification), BUILDER (pending verification)",
                    status: "ACTIVE",
                  },
                  {
                    label: "Internal Administrative Role Exclusion",
                    value: "SUPER_ADMIN, ADMIN, MODERATOR, SUPPORT_STAFF cannot be requested via public registration",
                    status: "PROTECTED",
                  },
                  {
                    label: "Mandatory Email Verification",
                    value: "Accounts must hold verified emailVerifiedAt before session issuance or role elevation",
                    status: "ENFORCED",
                  },
                  {
                    label: "Business Verification Gate",
                    value: "Broker & Builder elevated privileges require explicit admin approval in Business Verification Queue",
                    status: "ENFORCED",
                  },
                ].map((rule) => (
                  <div
                    key={rule.label}
                    className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-bold text-p25-neutral-900">{rule.label}</p>
                      <p className="text-slate-blue-700">{rule.value}</p>
                    </div>
                    <GovernanceStatusBadge status={rule.status} />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  asChild
                  size="sm"
                  className="gap-1.5 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                >
                  <Link href="/admin/security?tab=ROLES_MATRIX">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect Authoritative RBAC Matrix</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="text-xs">
                  <Link href="/admin/users/brokers">Open Verification Queue</Link>
                </Button>
              </div>
            </section>
          ) : null}

          {section === "LISTINGS_MEDIA" ? (
            <section className="space-y-5 rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle">
              <div className="flex flex-col items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    Property Listing &amp; Media Policies
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-p25-neutral-900">
                    Active Upload Limits &amp; Moderation Governance
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-blue-700">
                    Live values persisted in PostgreSQL via the property posting and media settings services.
                  </p>
                </div>
                <GovernanceStatusBadge status="ACTIVE" />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-p25-neutral-900">
                      Property Posting Rules
                    </h3>
                    <Building2 className="h-4 w-4 text-burgundy-700" aria-hidden="true" />
                  </div>
                  <dl className="mt-3 space-y-1.5 text-slate-blue-700">
                    <div className="flex justify-between">
                      <dt>Max Photos / Floor Plans</dt>
                      <dd className="font-mono font-bold text-p25-neutral-900">
                        {data.postingSummary.maxImages} / {data.postingSummary.maxFloorPlans}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Max Videos / Brochures</dt>
                      <dd className="font-mono font-bold text-p25-neutral-900">
                        {data.postingSummary.maxVideos} / {data.postingSummary.maxBrochures}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Pre-Publish Moderation</dt>
                      <dd className="font-semibold text-p25-neutral-900">
                        {data.postingSummary.moderationRequired ? "Required" : "Direct"}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Re-Review Published Edits</dt>
                      <dd className="font-semibold text-p25-neutral-900">
                        {data.postingSummary.reReviewOnPublishedEdit ? "Enforced" : "Off"}
                      </dd>
                    </div>
                  </dl>
                  <Button asChild variant="outline" size="sm" className="mt-4 h-8 w-full text-xs">
                    <Link href="/admin/properties/settings">Configure Posting Policies</Link>
                  </Button>
                </div>

                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-p25-neutral-900">
                      Media Storage &amp; Quotas
                    </h3>
                    <HardDrive className="h-4 w-4 text-burgundy-700" aria-hidden="true" />
                  </div>
                  <dl className="mt-3 space-y-1.5 text-slate-blue-700">
                    <div className="flex justify-between">
                      <dt>Max Image / Video / PDF</dt>
                      <dd className="font-mono font-bold text-p25-neutral-900">
                        {data.mediaSummary.maxImageSizeMb}MB / {data.mediaSummary.maxVideoSizeMb}MB /{" "}
                        {data.mediaSummary.maxDocSizeMb}MB
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Orphan Retention</dt>
                      <dd className="font-mono font-bold text-p25-neutral-900">
                        {data.mediaSummary.orphanRetentionDays} days
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="shrink-0">Storage Backend</dt>
                      <dd className="truncate font-semibold text-p25-neutral-900">
                        {data.mediaSummary.storageModeLabel}
                      </dd>
                    </div>
                  </dl>
                  <Button asChild variant="outline" size="sm" className="mt-4 h-8 w-full text-xs">
                    <Link href="/admin/settings/media">Configure Media Quotas</Link>
                  </Button>
                </div>
              </div>
            </section>
          ) : null}

          {section === "REGIONAL" ? (
            <section className="space-y-5 rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle">
              <div className="flex flex-col items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    Regional &amp; India Localization
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-p25-neutral-900">
                    Indian Real Estate Formatting &amp; Statutory Rules
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-blue-700">
                    Consistent display conventions across public listings, calculators, billing invoices, and administrative dashboards without mutating stored values.
                  </p>
                </div>
                <GovernanceStatusBadge status="ACTIVE" />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: "Currency", value: "INR (₹) · Exact Integer Paise Ledger" },
                  { label: "Timezone", value: "Asia/Kolkata (IST, UTC+05:30)" },
                  { label: "Locale & Numbering", value: "en-IN (Lakhs / Crores Grouping)" },
                  { label: "Primary Area Units", value: "Sq.ft, Sq.yd, Sq.m, Acre, Hectare" },
                  { label: "Regional Land Units", value: "Bigha, Kanal, Marla, Guntha, Cent" },
                  { label: "Statutory Stamp Duty", value: "State-Wise Rule Engine (Admin Managed)" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3.5 text-xs"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-600">
                      {item.label}
                    </p>
                    <p className="mt-1 font-semibold text-p25-neutral-900">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  asChild
                  size="sm"
                  className="gap-1.5 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                >
                  <Link href="/admin/settings/stamp-duty-rules">
                    <span>Manage Statutory Stamp Duty Rules</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="text-xs">
                  <Link href="/admin/settings/notifications">Notification Delivery Settings</Link>
                </Button>
              </div>
            </section>
          ) : null}

          {section === "INTEGRATIONS" ? (
            <section className="space-y-5 rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle">
              <div className="flex flex-col items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    Third-Party Integrations Center
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-p25-neutral-900">
                    External Providers &amp; Runtime Readiness ({configuredIntegrationsCount} /{" "}
                    {data.integrations.length} Configured)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-blue-700">
                    Server-inspected readiness only — private API keys, webhook secrets, and database URLs are never exposed to client responses.
                  </p>
                </div>
                <GovernanceStatusBadge status="PROTECTED" />
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {data.integrations.map((prov) => (
                  <div
                    key={prov.id}
                    className="flex flex-col justify-between rounded-xl border border-p25-neutral-200 bg-ivory-50/50 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                          {prov.category}
                        </span>
                        <GovernanceStatusBadge status={prov.status} />
                      </div>
                      <h3 className="mt-2 font-display text-sm font-bold text-p25-neutral-900">
                        {prov.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-blue-700">
                        {prov.details}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-p25-neutral-200 pt-2.5 text-[11px]">
                      <span className="font-mono text-slate-blue-600">{prov.environment}</span>
                      {prov.manageHref ? (
                        <Link
                          href={prov.manageHref}
                          className="inline-flex items-center gap-1 font-semibold text-burgundy-700 hover:underline"
                        >
                          <span>{prov.manageLabel ?? "Manage"}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-blue-600">Env Managed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {section === "MAINTENANCE_BACKUPS" ? (
            <div className="space-y-5">
              <section className="rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                      Operational Governance
                    </span>
                    <h2 className="mt-1 font-display text-lg font-bold text-p25-neutral-900">
                      Maintenance Windows &amp; Database Backup Governance
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-blue-700">
                      Honest infrastructure posture: neither a runtime maintenance switch nor automated in-app database backups are implemented yet.
                    </p>
                  </div>
                  <GovernanceStatusBadge status="LOCKED" />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
                    <div className="flex items-center gap-2 font-bold text-p25-neutral-900">
                      <Lock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>Public Maintenance Mode Toggle</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-slate-blue-700">
                      Intentionally omitted rather than simulated with a fake switch. Controlled
                      module locks can be managed safely via Feature Flags until runtime maintenance
                      middleware is approved.
                    </p>
                    <Button asChild variant="outline" size="sm" className="mt-3 h-8 text-xs">
                      <Link href="/admin/settings/features">Open Feature Flags</Link>
                    </Button>
                  </div>

                  <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
                    <div className="flex items-center gap-2 font-bold text-p25-neutral-900">
                      <Settings className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>Database Backups &amp; Point-in-Time Restore</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-slate-blue-700">
                      Managed strictly at the PostgreSQL hosting infrastructure level. Raw database
                      dumps and destructive one-click restore buttons are never exposed in the web
                      application.
                    </p>
                    <Button asChild variant="outline" size="sm" className="mt-3 h-8 text-xs">
                      <Link href="/admin/system/performance">Inspect System Health</Link>
                    </Button>
                  </div>
                </div>
              </section>

              <LockedSecurityGovernanceCard domain="settings-system" />
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
