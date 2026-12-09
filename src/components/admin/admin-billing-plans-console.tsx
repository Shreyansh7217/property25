"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, RefreshCw, ShieldCheck, Layers, Archive } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  CommercialAccountType,
  CommercialBillingModel,
  BillingInterval,
  TaxTreatment,
} from "@/models/Monetization";
import type { PlanWithCurrentVersion } from "@/modules/billing/plan-service";

function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AdminBillingPlansConsole({
  initialPlans,
  mode = "list",
  initialSelectedPlan,
}: {
  initialPlans: PlanWithCurrentVersion[];
  mode?: "list" | "create" | "detail";
  initialSelectedPlan?: PlanWithCurrentVersion | null;
}) {
  const [plans, setPlans] = React.useState<PlanWithCurrentVersion[]>(initialPlans);
  const [selected, setSelected] = React.useState<PlanWithCurrentVersion | null>(
    initialSelectedPlan ?? null
  );
  const [showCreate, setShowCreate] = React.useState(mode === "create");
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
      const res = await fetch(
        `/api/admin/billing/plans/${selected.plan.id}/versions`,
        {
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
        }
      );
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

  return (
    <AdminShell
      title={
        mode === "detail" && selected
          ? `Plan: ${selected.plan.publicName}`
          : "Commercial Plans & Versioning"
      }
      eyebrow="Monetization Catalog"
      description="Configure draft commercial packages, immutable price/benefit versions, and account eligibility. Plans never auto-publish."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/subscriptions"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Subscriptions
          </Link>
          <Link
            href="/admin/payments"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Payments Console
          </Link>
          <Button
            type="button"
            size="sm"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {showCreate ? "Close Draft Form" : "New Draft Plan"}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {message ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {message}
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {error}
          </div>
        ) : null}

        {showCreate ? (
          <form
            onSubmit={handleCreatePlan}
            className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-4"
            aria-label="Create Draft Commercial Plan"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-foreground">
                Create Draft Commercial Plan
              </h2>
              <Badge variant="secondary">Starts as DRAFT</Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="plan-code" className="block text-xs font-semibold text-foreground">
                  Internal Code
                </label>
                <input
                  id="plan-code"
                  required
                  placeholder="e.g. AGENCY_TEST_FIXTURE"
                  value={internalCode}
                  onChange={(e) => setInternalCode(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-name" className="block text-xs font-semibold text-foreground">
                  Public Name
                </label>
                <input
                  id="plan-name"
                  required
                  placeholder="e.g. Agency Listing Package (Test)"
                  value={publicName}
                  onChange={(e) => setPublicName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-model" className="block text-xs font-semibold text-foreground">
                  Billing Model
                </label>
                <select
                  id="plan-model"
                  value={billingModel}
                  onChange={(e) => setBillingModel(e.target.value as CommercialBillingModel)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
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
                <label htmlFor="plan-account" className="block text-xs font-semibold text-foreground">
                  Eligible Account Type
                </label>
                <select
                  id="plan-account"
                  value={eligibleAccountType}
                  onChange={(e) =>
                    setEligibleAccountType(e.target.value as CommercialAccountType)
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="OWNER">Property Owner</option>
                  <option value="BROKER">Independent Broker</option>
                  <option value="BROKER_AGENCY">Agency Organization</option>
                  <option value="BUILDER_DEVELOPER">Builder / Developer</option>
                </select>
              </div>

              <div>
                <label htmlFor="plan-interval" className="block text-xs font-semibold text-foreground">
                  Billing Interval
                </label>
                <select
                  id="plan-interval"
                  value={billingInterval}
                  onChange={(e) => setBillingInterval(e.target.value as BillingInterval)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="ONE_TIME">One-Time</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                  <option value="SEMI_ANNUAL">Semi-Annual</option>
                  <option value="ANNUAL">Annual</option>
                </select>
              </div>

              <div>
                <label htmlFor="plan-price" className="block text-xs font-semibold text-foreground">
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
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-tax" className="block text-xs font-semibold text-foreground">
                  Tax Treatment
                </label>
                <select
                  id="plan-tax"
                  value={taxTreatment}
                  onChange={(e) => setTaxTreatment(e.target.value as TaxTreatment)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="UNCONFIGURED_DRAFT">Unconfigured Draft (Pending Tax Review)</option>
                  <option value="TAX_EXCLUSIVE_GST">Tax Exclusive GST (Requires Rate)</option>
                  <option value="TAX_INCLUSIVE_GST">Tax Inclusive GST (Requires Rate)</option>
                  <option value="EXEMPT">Tax Exempt</option>
                </select>
              </div>

              <div>
                <label htmlFor="plan-gst" className="block text-xs font-semibold text-foreground">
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
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-sac" className="block text-xs font-semibold text-foreground">
                  SAC Code (Optional)
                </label>
                <input
                  id="plan-sac"
                  placeholder="e.g. 998365"
                  value={sacCode}
                  onChange={(e) => setSacCode(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-days" className="block text-xs font-semibold text-foreground">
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
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-slots" className="block text-xs font-semibold text-foreground">
                  Active Listing Slots
                </label>
                <input
                  id="plan-slots"
                  type="number"
                  min="0"
                  required
                  value={activeListingSlots}
                  onChange={(e) => setActiveListingSlots(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="plan-featured" className="block text-xs font-semibold text-foreground">
                  Featured Credits
                </label>
                <input
                  id="plan-featured"
                  type="number"
                  min="0"
                  required
                  value={featuredListingCredits}
                  onChange={(e) => setFeaturedListingCredits(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="plan-desc" className="block text-xs font-semibold text-foreground">
                Description
              </label>
              <textarea
                id="plan-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                Save Draft Plan
              </Button>
            </div>
          </form>
        ) : null}

        {selected ? (
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-foreground">
                    {selected.plan.publicName}
                  </h2>
                  <Badge variant="outline">{selected.plan.internalCode}</Badge>
                  <Badge variant="secondary">{selected.plan.publicationStatus}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Current Version: v{selected.plan.currentVersionNumber} · Model:{" "}
                  {selected.plan.billingModel} · Eligible:{" "}
                  {selected.plan.eligibleAccountTypes.join(", ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selected.plan.publicationStatus !== "APPROVED_FOR_PUBLIC" ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={loading}
                    onClick={() =>
                      handleStatusUpdate(selected.plan.id, "APPROVED_FOR_PUBLIC")
                    }
                  >
                    <ShieldCheck className="mr-1.5 h-4 w-4" aria-hidden="true" />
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
                  >
                    <Archive className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Archive
                  </Button>
                ) : null}
              </div>
            </div>

            <form
              onSubmit={handleCreateVersion}
              className="rounded-xl border border-border bg-surface-muted/50 p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-foreground">
                Publish New Immutable Plan Version
              </h3>
              <p className="text-xs text-muted-foreground">
                Historical invoices and existing paid subscriptions retain their frozen version
                snapshot.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ver-price" className="block text-xs font-semibold">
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
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ver-reason" className="block text-xs font-semibold">
                    Change Reason (Audit Required)
                  </label>
                  <input
                    id="ver-reason"
                    required
                    minLength={5}
                    placeholder="e.g. Approved Q4 catalog update"
                    value={newVerReason}
                    onChange={(e) => setNewVerReason(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                  />
                </div>
              </div>
              <Button type="submit" size="sm" disabled={loading}>
                <Layers className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Create Version v{selected.plan.currentVersionNumber + 1}
              </Button>
            </form>

            {selected.versions && selected.versions.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Immutable Version History
                </h3>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {selected.versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-foreground">
                          v{v.versionNumber}
                        </span>{" "}
                        · {formatInr(v.baseAmountPaise)} · {v.billingInterval} ·{" "}
                        {v.durationDays}d · {v.entitlementSpec.activeListingSlots} slots /{" "}
                        {v.entitlementSpec.featuredListingCredits} featured
                      </div>
                      <Badge variant={v.status === "ACTIVE" ? "default" : "secondary"}>
                        {v.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-foreground">
              Configured Commercial Plans ({plans.length})
            </h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={refreshPlans}
              disabled={loading}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {plans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No commercial plans configured yet. property25 does not invent prices or
              packages — create a draft plan above when commercial terms are approved.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {plans.map(({ plan, currentVersion }) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-background p-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {plan.publicName}
                      </span>
                      <Badge
                        variant={
                          plan.publicationStatus === "APPROVED_FOR_PUBLIC"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {plan.publicationStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Code: <code>{plan.internalCode}</code> · v{plan.currentVersionNumber} ·{" "}
                      {plan.billingModel}
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      {currentVersion
                        ? `${formatInr(currentVersion.baseAmountPaise)} / ${currentVersion.billingInterval}`
                        : "No active version"}
                    </p>
                    {currentVersion ? (
                      <p className="text-xs text-muted-foreground">
                        Slots: {currentVersion.entitlementSpec.activeListingSlots} · Featured:{" "}
                        {currentVersion.entitlementSpec.featuredListingCredits} · Tax:{" "}
                        {currentVersion.taxTreatment}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                    <Link
                      href={`/admin/billing/plans/${plan.id}`}
                      className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
                    >
                      Inspect & Version
                    </Link>
                    {plan.publicationStatus !== "APPROVED_FOR_PUBLIC" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loading}
                        onClick={() =>
                          handleStatusUpdate(plan.id, "APPROVED_FOR_PUBLIC")
                        }
                      >
                        Approve
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
