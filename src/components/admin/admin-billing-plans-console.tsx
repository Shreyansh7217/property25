"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  CheckCircle2,
  Crown,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminMonetizationSubnav,
  LockedMonetizationCapabilitiesCard,
  PaymentStatusBadge,
  formatBillingModelLabel,
  formatInrPaise,
} from "@/components/admin/monetization-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type {
  BillingInterval,
  CommercialAccountType,
  CommercialBillingModel,
  TaxTreatment,
} from "@/models/Monetization";
import type { PlanWithCurrentVersion } from "@/modules/billing/plan-service";

export function AdminBillingPlansConsole({
  initialPlans,
  mode = "list",
  initialSelectedPlan,
  skipShell = false,
}: {
  initialPlans: PlanWithCurrentVersion[];
  mode?: "list" | "create" | "detail";
  initialSelectedPlan?: PlanWithCurrentVersion | null;
  skipShell?: boolean;
}) {
  const [plans, setPlans] = React.useState<PlanWithCurrentVersion[]>(initialPlans);
  const [selected, setSelected] = React.useState<PlanWithCurrentVersion | null>(
    initialSelectedPlan ?? null
  );
  const [showCreate, setShowCreate] = React.useState(mode === "create");
  const [roleFilter, setRoleFilter] = React.useState<"ALL" | CommercialAccountType>("ALL");
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Draft Plan Creation Form
  const [internalCode, setInternalCode] = React.useState("");
  const [publicName, setPublicName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [billingModel, setBillingModel] =
    React.useState<CommercialBillingModel>("SUBSCRIPTION");
  const [billingInterval, setBillingInterval] =
    React.useState<BillingInterval>("MONTHLY");
  const [eligibleAccountType, setEligibleAccountType] =
    React.useState<CommercialAccountType>("BROKER_AGENCY");
  const [baseAmountRupees, setBaseAmountRupees] = React.useState("0");
  const [taxTreatment, setTaxTreatment] =
    React.useState<TaxTreatment>("UNCONFIGURED_DRAFT");
  const [gstRatePercent, setGstRatePercent] = React.useState("");
  const [sacCode, setSacCode] = React.useState("");
  const [durationDays, setDurationDays] = React.useState("30");
  const [activeListingSlots, setActiveListingSlots] = React.useState("10");
  const [featuredListingCredits, setFeaturedListingCredits] = React.useState("2");

  // New Version Form (Detail view)
  const [newVerRupees, setNewVerRupees] = React.useState(
    initialSelectedPlan?.currentVersion
      ? String(initialSelectedPlan.currentVersion.baseAmountPaise / 100)
      : "0"
  );
  const [newVerReason, setNewVerReason] = React.useState("");

  const refreshPlans = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/billing/plans", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load plans.");
      setPlans(data.plans ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to refresh plans.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const baseAmountPaise = Math.round((Number(baseAmountRupees) || 0) * 100);
      const gstRateBps =
        taxTreatment === "TAX_EXCLUSIVE_GST" || taxTreatment === "TAX_INCLUSIVE_GST"
          ? Math.round((Number(gstRatePercent) || 0) * 100)
          : null;

      const res = await fetch("/api/admin/billing/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          internalCode: internalCode.trim().toUpperCase(),
          publicName: publicName.trim(),
          description: description.trim(),
          eligibleAccountTypes: [eligibleAccountType],
          billingModel,
          currency: "INR",
          baseAmountPaise,
          taxTreatment,
          sacCode: sacCode.trim() || null,
          gstRateBps,
          billingInterval,
          durationDays: Math.max(1, Number(durationDays) || 30),
          entitlementSpec: {
            activeListingSlots: Math.max(0, Number(activeListingSlots) || 0),
            featuredListingCredits: Math.max(0, Number(featuredListingCredits) || 0),
            promotionDurationDays: 14,
            promotionType: "FEATURED_LISTING",
            allowedCategories: [],
            allowedPurposes: [],
            featureCapabilityKeys: [],
            pendingCountsTowardQuota: true,
            renewalPolicy: "MANUAL_RENEWAL",
          },
          changeReason: "Admin draft plan created via Plan Management Console",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to create draft plan.");

      setMessage(
        `Draft plan "${data.plan.publicName}" (${data.plan.internalCode}) created in DRAFT status (not published).`
      );
      setInternalCode("");
      setPublicName("");
      setDescription("");
      setShowCreate(false);
      await refreshPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create draft plan.");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (
    planId: string,
    publicationStatus: "REVIEW_PENDING" | "APPROVED_FOR_PUBLIC" | "ARCHIVED"
  ) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/billing/plans/${planId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicationStatus,
          reason: `Super Admin transitioned plan publication status to ${publicationStatus}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Status update failed.");
      setMessage(`Plan updated to ${publicationStatus}.`);
      if (selected?.plan.id === planId) {
        setSelected(data);
      }
      await refreshPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected?.currentVersion) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/billing/plans/${selected.plan.id}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseAmountPaise: Math.round((Number(newVerRupees) || 0) * 100),
          taxTreatment: selected.currentVersion.taxTreatment,
          sacCode: selected.currentVersion.sacCode,
          gstRateBps: selected.currentVersion.gstRateBps,
          billingInterval: selected.currentVersion.billingInterval,
          durationDays: selected.currentVersion.durationDays,
          entitlementSpec: selected.currentVersion.entitlementSpec,
          changeReason: newVerReason.trim() || "Commercial price version revision",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Version creation failed.");
      setSelected(data);
      setNewVerReason("");
      setMessage(
        `Created immutable version v${data.plan.currentVersionNumber}. Previous version superseded safely without modifying historical invoices.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Version creation failed.");
    } finally {
      setLoading(false);
    }
  };

  const filteredPlans = React.useMemo(() => {
    if (roleFilter === "ALL") return plans;
    return plans.filter((p) => p.plan.eligibleAccountTypes.includes(roleFilter));
  }, [plans, roleFilter]);

  const approvedCount = plans.filter(
    (p) => p.plan.publicationStatus === "APPROVED_FOR_PUBLIC"
  ).length;
  const draftCount = plans.filter(
    (p) =>
      p.plan.publicationStatus === "DRAFT" || p.plan.publicationStatus === "REVIEW_PENDING"
  ).length;
  const archivedCount = plans.filter((p) => p.plan.publicationStatus === "ARCHIVED").length;

  const previewPaise = Math.round((Number(baseAmountRupees) || 0) * 100);

  const content = (
    <div className="space-y-5">
      <AdminMonetizationSubnav active="plans" />

      {message ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{message}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900"
        >
          {error}
        </div>
      ) : null}

      {/* Plan Catalog KPIs */}
      <section
        aria-label="Commercial plan catalog summary"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <AdminMetricCard
          label="Total Plans"
          value={plans.length.toLocaleString("en-IN")}
          supportingText="Versioned commercial definitions"
          icon={<Layers className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="Approved Catalog"
          value={approvedCount.toLocaleString("en-IN")}
          supportingText="Approved for public eligibility"
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <AdminMetricCard
          label="Draft / Review"
          value={draftCount.toLocaleString("en-IN")}
          supportingText="Unpublished — requires approval"
          icon={<Crown className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <AdminMetricCard
          label="Archived"
          value={archivedCount.toLocaleString("en-IN")}
          supportingText="Preserved for historical invoices"
          icon={<Archive className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
      </section>

      {showCreate ? (
        <AdminPanel
          title="Create Draft Commercial Plan"
          description="All new plans start in DRAFT status and never auto-publish. Price changes later generate immutable versions."
          icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          badge={<PaymentStatusBadge status="DRAFT" />}
        >
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <form
              onSubmit={handleCreatePlan}
              className="space-y-4 xl:col-span-2"
              aria-label="Create Draft Commercial Plan"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="plan-code" className="block text-xs font-semibold text-p25-neutral-900">
                    Internal Code
                  </label>
                  <input
                    id="plan-code"
                    required
                    placeholder="e.g. AGENCY_PRO_30D"
                    value={internalCode}
                    onChange={(e) => setInternalCode(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-name" className="block text-xs font-semibold text-p25-neutral-900">
                    Public Name
                  </label>
                  <input
                    id="plan-name"
                    required
                    placeholder="e.g. Agency Pro Listing Pack"
                    value={publicName}
                    onChange={(e) => setPublicName(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-model" className="block text-xs font-semibold text-p25-neutral-900">
                    Billing Model
                  </label>
                  <select
                    id="plan-model"
                    value={billingModel}
                    onChange={(e) => setBillingModel(e.target.value as CommercialBillingModel)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  >
                    <option value="FREE_LISTING_POLICY">Free Listing Policy</option>
                    <option value="ONE_TIME_LISTING_PACKAGE">One-Time Listing Package</option>
                    <option value="FEATURED_PROMOTION">Featured Promotion</option>
                    <option value="SUBSCRIPTION">Subscription</option>
                    <option value="ADD_ON">Add-On Capacity</option>
                    <option value="ADVERTISING_PACKAGE">Advertising Package</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="plan-account" className="block text-xs font-semibold text-p25-neutral-900">
                    Eligible Account Type
                  </label>
                  <select
                    id="plan-account"
                    value={eligibleAccountType}
                    onChange={(e) =>
                      setEligibleAccountType(e.target.value as CommercialAccountType)
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  >
                    <option value="OWNER">Property Owner</option>
                    <option value="BROKER">Independent Broker</option>
                    <option value="BROKER_AGENCY">Agency Organization</option>
                    <option value="BUILDER_DEVELOPER">Builder / Developer</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="plan-interval" className="block text-xs font-semibold text-p25-neutral-900">
                    Billing Interval
                  </label>
                  <select
                    id="plan-interval"
                    value={billingInterval}
                    onChange={(e) => setBillingInterval(e.target.value as BillingInterval)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  >
                    <option value="ONE_TIME">One-Time</option>
                    <option value="MONTHLY">Monthly</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="SEMI_ANNUAL">Semi-Annual</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="plan-price" className="block text-xs font-semibold text-p25-neutral-900">
                    Base Price (INR)
                  </label>
                  <input
                    id="plan-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={baseAmountRupees}
                    onChange={(e) => setBaseAmountRupees(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-tax" className="block text-xs font-semibold text-p25-neutral-900">
                    Tax Treatment
                  </label>
                  <select
                    id="plan-tax"
                    value={taxTreatment}
                    onChange={(e) => setTaxTreatment(e.target.value as TaxTreatment)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  >
                    <option value="UNCONFIGURED_DRAFT">Unconfigured Draft</option>
                    <option value="TAX_EXCLUSIVE_GST">Tax Exclusive GST</option>
                    <option value="TAX_INCLUSIVE_GST">Tax Inclusive GST</option>
                    <option value="EXEMPT">Tax Exempt</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="plan-gst" className="block text-xs font-semibold text-p25-neutral-900">
                    Reviewed GST Rate (%)
                  </label>
                  <input
                    id="plan-gst"
                    type="number"
                    min="0"
                    max="28"
                    step="0.01"
                    placeholder="Optional until reviewed"
                    value={gstRatePercent}
                    onChange={(e) => setGstRatePercent(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-sac" className="block text-xs font-semibold text-p25-neutral-900">
                    SAC Code (Optional)
                  </label>
                  <input
                    id="plan-sac"
                    placeholder="e.g. 998365"
                    value={sacCode}
                    onChange={(e) => setSacCode(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-days" className="block text-xs font-semibold text-p25-neutral-900">
                    Duration (Days)
                  </label>
                  <input
                    id="plan-days"
                    type="number"
                    min="1"
                    max="1825"
                    required
                    value={durationDays}
                    onChange={(e) => setDurationDays(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-slots" className="block text-xs font-semibold text-p25-neutral-900">
                    Active Listing Slots
                  </label>
                  <input
                    id="plan-slots"
                    type="number"
                    min="0"
                    required
                    value={activeListingSlots}
                    onChange={(e) => setActiveListingSlots(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="plan-featured" className="block text-xs font-semibold text-p25-neutral-900">
                    Featured Credits
                  </label>
                  <input
                    id="plan-featured"
                    type="number"
                    min="0"
                    required
                    value={featuredListingCredits}
                    onChange={(e) => setFeaturedListingCredits(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="plan-desc" className="block text-xs font-semibold text-p25-neutral-900">
                  Description
                </label>
                <textarea
                  id="plan-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={loading}
                  className="bg-burgundy-700 text-white hover:bg-burgundy-800"
                >
                  Save Draft Plan
                </Button>
              </div>
            </form>

            {/* Customer-Facing Preview Card */}
            <aside className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 text-xs">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-burgundy-700">
                Customer-Facing Plan Preview
              </p>
              <div className="mt-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {eligibleAccountType.replaceAll("_", " ")}
                  </Badge>
                  <PaymentStatusBadge status="DRAFT" />
                </div>
                <p className="font-display text-base font-bold text-p25-neutral-900">
                  {publicName.trim() || "Untitled Plan Draft"}
                </p>
                <p className="font-display text-2xl font-bold text-burgundy-700 tabular-nums">
                  {formatInrPaise(previewPaise)}{" "}
                  <span className="text-xs font-normal text-slate-blue-700">
                    / {billingInterval.toLowerCase()}
                  </span>
                </p>
                <ul className="space-y-1 border-t border-p25-neutral-100 pt-2.5 text-[11px] text-slate-blue-700">
                  <li>· {Number(activeListingSlots) || 0} Active Listing Slots</li>
                  <li>· {Number(featuredListingCredits) || 0} Featured Credits</li>
                  <li>· Validity: {Math.max(1, Number(durationDays) || 30)} days</li>
                  <li>· Tax: {taxTreatment.replaceAll("_", " ")}</li>
                </ul>
              </div>
            </aside>
          </div>
        </AdminPanel>
      ) : null}

      {selected ? (
        <AdminPanel
          title={selected.plan.publicName}
          description={`Current Version: v${selected.plan.currentVersionNumber} · Model: ${formatBillingModelLabel(selected.plan.billingModel)} · Eligible: ${selected.plan.eligibleAccountTypes.join(", ")}`}
          icon={<Crown className="h-4 w-4" aria-hidden="true" />}
          badge={<PaymentStatusBadge status={selected.plan.publicationStatus} />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {selected.plan.publicationStatus !== "APPROVED_FOR_PUBLIC" ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleStatusUpdate(selected.plan.id, "APPROVED_FOR_PUBLIC")}
                  className="bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                >
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Approve for Catalog
                </Button>
              ) : null}
              {selected.plan.publicationStatus !== "ARCHIVED" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loading}
                  onClick={() => handleStatusUpdate(selected.plan.id, "ARCHIVED")}
                  className="text-xs"
                >
                  <Archive className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Archive
                </Button>
              ) : null}
            </div>
          }
        >
          <div className="space-y-5">
            <form
              onSubmit={handleCreateVersion}
              className="space-y-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4"
            >
              <h3 className="text-xs font-bold text-p25-neutral-900">
                Publish New Immutable Plan Version
              </h3>
              <p className="text-[11.5px] text-slate-blue-700">
                Historical invoices and existing paid subscriptions retain their frozen version snapshot without retroactive modification.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ver-price" className="block text-xs font-semibold text-p25-neutral-900">
                    New Base Price (INR)
                  </label>
                  <input
                    id="ver-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={newVerRupees}
                    onChange={(e) => setNewVerRupees(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
                <div>
                  <label htmlFor="ver-reason" className="block text-xs font-semibold text-p25-neutral-900">
                    Change Reason (Audit Required)
                  </label>
                  <input
                    id="ver-reason"
                    required
                    minLength={5}
                    placeholder="e.g. Approved quarterly catalog revision"
                    value={newVerReason}
                    onChange={(e) => setNewVerReason(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs text-p25-neutral-900"
                  />
                </div>
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={loading}
                className="bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
              >
                <Layers className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Create Version v{selected.plan.currentVersionNumber + 1}
              </Button>
            </form>

            {selected.versions && selected.versions.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                  Immutable Version History
                </h3>
                <div className="divide-y divide-p25-neutral-200 rounded-xl border border-p25-neutral-200">
                  {selected.versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                    >
                      <div className="text-slate-blue-700">
                        <strong className="text-p25-neutral-900">v{v.versionNumber}</strong> ·{" "}
                        <span className="font-semibold text-p25-neutral-900 tabular-nums">
                          {formatInrPaise(v.baseAmountPaise)}
                        </span>{" "}
                        · {v.billingInterval} · {v.durationDays}d ·{" "}
                        {v.entitlementSpec.activeListingSlots} slots /{" "}
                        {v.entitlementSpec.featuredListingCredits} featured
                      </div>
                      <PaymentStatusBadge status={v.status} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </AdminPanel>
      ) : null}

      {/* Role Filter Pills + Plan Directory */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "ALL", label: "All Account Roles" },
            { id: "BROKER", label: "Independent Brokers" },
            { id: "BROKER_AGENCY", label: "Broker Agencies" },
            { id: "OWNER", label: "Property Owners" },
            { id: "BUILDER_DEVELOPER", label: "Builders & Developers" },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setRoleFilter(pill.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              roleFilter === pill.id
                ? "bg-burgundy-700 text-white shadow-subtle"
                : "border border-p25-neutral-200 bg-surface text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <AdminPanel
        title={`Configured Commercial Plans (${filteredPlans.length})`}
        description="Property25 never invents arbitrary pricing or unlimited benefits — plans reflect approved entitlements and immutable versions."
        icon={<Layers className="h-4 w-4" aria-hidden="true" />}
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={refreshPlans}
            disabled={loading}
            className="h-8 text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        }
      >
        {filteredPlans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-8 text-center text-xs text-slate-blue-700">
            No commercial plans match this account role filter. Create a draft plan when commercial terms are formally approved.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredPlans.map(({ plan, currentVersion }) => (
              <article
                key={plan.id}
                className="flex flex-col justify-between rounded-xl border border-p25-neutral-200 bg-ivory-50/40 p-4 shadow-subtle"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-p25-neutral-900">
                        {plan.publicName}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                        {plan.internalCode} · v{plan.currentVersionNumber} ·{" "}
                        {formatBillingModelLabel(plan.billingModel)}
                      </p>
                    </div>
                    <PaymentStatusBadge status={plan.publicationStatus} />
                  </div>

                  <p className="font-display text-xl font-bold text-burgundy-700 tabular-nums">
                    {currentVersion
                      ? `${formatInrPaise(currentVersion.baseAmountPaise)} / ${currentVersion.billingInterval
                          .replaceAll("_", "-")
                          .toLowerCase()
                          .replace(/\b\w/g, (c) => c.toUpperCase())}`
                      : "No active version"}
                  </p>

                  {currentVersion ? (
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-blue-700">
                      <span className="rounded-md border border-p25-neutral-200 bg-surface px-2 py-0.5 font-medium text-p25-neutral-900">
                        {currentVersion.entitlementSpec.activeListingSlots} Listing Slots
                      </span>
                      <span className="rounded-md border border-p25-neutral-200 bg-surface px-2 py-0.5 font-medium text-p25-neutral-900">
                        {currentVersion.entitlementSpec.featuredListingCredits} Featured Credits
                      </span>
                      <span className="rounded-md border border-p25-neutral-200 bg-surface px-2 py-0.5">
                        {currentVersion.durationDays} days
                      </span>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {plan.eligibleAccountTypes.map((role) => (
                      <Badge key={role} variant="outline" className="text-[10px]">
                        {role.replaceAll("_", " ")}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-p25-neutral-200 pt-3">
                  <Link
                    href={`/admin/billing/plans/${plan.id}`}
                    className="inline-flex h-8 items-center rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 hover:border-burgundy-300"
                  >
                    Inspect &amp; Version
                  </Link>
                  {plan.publicationStatus !== "APPROVED_FOR_PUBLIC" ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={loading}
                      onClick={() => handleStatusUpdate(plan.id, "APPROVED_FOR_PUBLIC")}
                      className="h-8 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                    >
                      Approve
                    </Button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </AdminPanel>

      <LockedMonetizationCapabilitiesCard />
    </div>
  );

  if (skipShell) return content;

  return (
    <AdminShell
      title={
        mode === "detail" && selected
          ? `Plan: ${selected.plan.publicName}`
          : "Membership Plans & Versioning"
      }
      eyebrow="Monetization Control Center · Catalog"
      description="Configure draft commercial packages, immutable price/benefit versions, and account role eligibility across brokers, owners, and developers."
      actions={
        <Button
          type="button"
          size="sm"
          onClick={() => setShowCreate((prev) => !prev)}
          className="bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          <span>{showCreate ? "Close Draft Form" : "New Draft Plan"}</span>
        </Button>
      }
    >
      {content}
    </AdminShell>
  );
}
