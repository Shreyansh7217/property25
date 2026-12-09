"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  BillingInvoiceDoc,
  CommercialEntitlementDoc,
  CommercialPurchaseDoc,
  CommercialSubscriptionMetaDoc,
} from "@/models/Monetization";
import type { PlanWithCurrentVersion } from "@/modules/billing/plan-service";

function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function PricingCatalogView({
  plans,
  isAuthenticated,
  defaultOrganizationId,
}: {
  plans: PlanWithCurrentVersion[];
  isAuthenticated: boolean;
  defaultOrganizationId?: string | null;
}) {
  const router = useRouter();
  const [busyPlanCode, setBusyPlanCode] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const startCheckout = async (planCode: string) => {
    if (!isAuthenticated) {
      router.push(`/login?redirectTo=${encodeURIComponent("/pricing")}`);
      return;
    }
    setBusyPlanCode(planCode);
    setError(null);
    try {
      const idempotencyKey = `chk_${planCode}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planCode,
          quantity: 1,
          organizationId: defaultOrganizationId ?? null,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to initiate checkout.");
      router.push(`/checkout/${data.purchase.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to initiate checkout.");
      setBusyPlanCode(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-3xl space-y-3">
        <Badge variant="secondary">Transparent Commercial Packages</Badge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          property25 Listing & Subscription Packages
        </h1>
        <p className="text-sm leading-6 text-muted-foreground sm:text-base">
          Clear, versioned commercial packages for Property Owners, Brokers, Agencies, and
          Developers. All totals, applicable taxes, and renewal terms are calculated
          server-side with zero hidden charges.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {error}
        </div>
      ) : null}

      {plans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center space-y-2">
          <p className="font-display text-lg font-bold text-foreground">
            Commercial Packages Pending Approval
          </p>
          <p className="mx-auto max-w-xl text-sm text-muted-foreground">
            No paid packages have been published yet. Free listing terms and approved paid
            plans will appear here once finalized.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {plans.map(({ plan, currentVersion }) => {
            if (!currentVersion) return null;
            const isFree = currentVersion.baseAmountPaise === 0;
            return (
              <article
                key={plan.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-subtle"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={isFree ? "secondary" : "default"}>
                      {isFree ? "Free Policy" : plan.billingModel.replaceAll("_", " ")}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      v{currentVersion.versionNumber}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-foreground">
                      {plan.publicName}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Eligible: {plan.eligibleAccountTypes.join(", ")}
                    </p>
                  </div>

                  <div className="border-y border-border py-4">
                    <p className="font-display text-3xl font-bold text-foreground">
                      {isFree ? "₹0.00" : formatInr(currentVersion.baseAmountPaise)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {currentVersion.billingInterval} · {currentVersion.durationDays} days ·{" "}
                      {currentVersion.taxTreatment === "TAX_EXCLUSIVE_GST"
                        ? "Applicable GST calculated at checkout"
                        : currentVersion.taxTreatment === "TAX_INCLUSIVE_GST"
                          ? "Inclusive of applicable GST"
                          : "Tax treatment pending final review"}
                    </p>
                  </div>

                  {plan.description ? (
                    <p className="text-sm text-muted-foreground">{plan.description}</p>
                  ) : null}

                  <ul className="space-y-2 text-xs text-foreground">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>
                        {currentVersion.entitlementSpec.activeListingSlots} Active Listing
                        Slot(s)
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      <span>
                        {currentVersion.entitlementSpec.featuredListingCredits} Featured
                        Listing Credit(s)
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <span>
                        Renewal: {currentVersion.entitlementSpec.renewalPolicy.replaceAll("_", " ")}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-border">
                  <Button
                    type="button"
                    className="w-full"
                    disabled={busyPlanCode === plan.internalCode}
                    onClick={() => startCheckout(plan.internalCode)}
                  >
                    {busyPlanCode === plan.internalCode
                      ? "Preparing Checkout..."
                      : isFree
                        ? "Select Free Plan"
                        : "Proceed to Test Checkout"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface-muted/50 p-6 space-y-2 text-xs text-muted-foreground">
        <h2 className="font-semibold text-foreground">
          Billing Transparency & Tax Disclosure
        </h2>
        <p>
          All prices are calculated authoritatively on property25 servers. Platform
          feature locks remain strictly governed by property25 release policy; a package
          never overrides unreleased platform modules.
        </p>
      </section>
    </div>
  );
}

export function CheckoutWorkspace({
  initialPurchase,
  initialEntitlements,
  initialInvoice,
  testSimulatorEnabled,
  gatewayMode,
}: {
  initialPurchase: CommercialPurchaseDoc;
  initialEntitlements: CommercialEntitlementDoc[];
  initialInvoice: BillingInvoiceDoc | null;
  testSimulatorEnabled: boolean;
  gatewayMode: string;
}) {
  const [purchase, setPurchase] = React.useState(initialPurchase);
  const [entitlements, setEntitlements] = React.useState(initialEntitlements);
  const [invoice, setInvoice] = React.useState(initialInvoice);
  const [busy, setBusy] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const runTestPayment = async (
    outcome: "CAPTURED" | "AUTHORIZED_ONLY" | "FAILED"
  ) => {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/billing/checkout/test-simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseId: purchase.id, outcome }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Payment verification failed.");
      setPurchase(data.purchase);
      setEntitlements(data.entitlements ?? []);
      setInvoice(data.invoice ?? null);
      setStatusMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment verification failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Server-Authoritative Checkout ({gatewayMode})
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            {purchase.planSnapshot.publicName}
          </h1>
        </div>
        <Badge variant={purchase.status === "PAID" ? "default" : "secondary"}>
          {purchase.status}
        </Badge>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {statusMessage}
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

      {/* Payable Breakdown */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle space-y-4">
        <h2 className="font-display text-base font-bold text-foreground">
          Order Summary & Total Payable
        </h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Purchase Reference</dt>
            <dd className="font-mono text-xs text-foreground">{purchase.id}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Provider Order ID</dt>
            <dd className="font-mono text-xs text-foreground">
              {purchase.providerOrderId ?? "Pending"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Purchaser Scope</dt>
            <dd className="text-foreground">
              {purchase.accountType} ({purchase.organizationId ?? "Individual"})
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-2">
            <dt className="text-muted-foreground">Taxable Base Amount</dt>
            <dd className="text-foreground">{formatInr(purchase.taxableAmountPaise)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">
              Applicable Tax ({purchase.taxSnapshot.taxTreatment})
            </dt>
            <dd className="text-foreground">{formatInr(purchase.taxAmountPaise)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-bold">
            <dt className="text-foreground">Total Payable ({purchase.currency})</dt>
            <dd className="text-foreground" data-testid="checkout-total-payable">
              {formatInr(purchase.totalAmountPaise)}
            </dd>
          </div>
        </dl>

        {purchase.status === "PAID" ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-emerald-900">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Payment Verified Server-Side</span>
            </div>
            <p className="text-xs text-emerald-900">
              Verified Payment ID: <code>{purchase.providerPaymentId}</code> · Active
              Entitlements Granted: {entitlements.length}
            </p>
            <div className="flex flex-wrap gap-3">
              {invoice ? (
                <a
                  href={`/api/billing/invoices/${invoice.id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Download {invoice.isComplianceFinal ? "Tax Invoice" : "Draft Statement"} PDF
                </a>
              ) : null}
              <Link
                href="/dashboard/billing"
                className="inline-flex h-9 items-center rounded-lg border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
              >
                Open Account Billing
              </Link>
            </div>
          </div>
        ) : purchase.status === "FAILED" ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Payment Failed — No Entitlements Granted</span>
            </div>
            <p>{purchase.failureReason ?? "Payment was declined at the payment gateway."}</p>
            <Link
              href="/pricing"
              className="inline-flex text-xs font-semibold text-red-900 underline"
            >
              Return to Pricing
            </Link>
          </div>
        ) : (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Success is never displayed from a browser callback alone. Backend verifies
                Razorpay HMAC-SHA256 signature and gateway capture status before activating
                entitlements.
              </span>
            </div>

            {testSimulatorEnabled ? (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => runTestPayment("CAPTURED")}
                >
                  <CreditCard className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {busy ? "Verifying..." : "Complete Verified Test Payment"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => runTestPayment("FAILED")}
                >
                  Simulate Failed Payment
                </Button>
              </div>
            ) : (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                Razorpay Checkout requires verified Test Mode merchant credentials
                (<code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>). Live mode is
                strictly disabled.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function CustomerBillingPanel({
  subscriptions,
  entitlements,
  purchases,
  invoices,
}: {
  subscriptions: CommercialSubscriptionMetaDoc[];
  entitlements: CommercialEntitlementDoc[];
  purchases: CommercialPurchaseDoc[];
  invoices: BillingInvoiceDoc[];
}) {
  const [subs, setSubs] = React.useState(subscriptions);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const handleCancel = async (subscriptionId: string) => {
    setBusyId(subscriptionId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/billing/subscriptions/${subscriptionId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: "Customer requested cancellation at end of current billing period",
          immediate: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Cancellation failed.");
      setSubs((prev) =>
        prev.map((s) => (s.id === subscriptionId ? data.subscription : s))
      );
      setNotice("Subscription cancellation recorded cleanly.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancellation failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Billing, Subscriptions & Invoices
          </h1>
          <p className="text-sm text-muted-foreground">
            Inspect active subscriptions, verified listing entitlements, and downloadable
            billing statements.
          </p>
        </div>
        <Link
          href="/pricing"
          className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-semibold text-accent-foreground hover:bg-brand-primary-hover"
        >
          Browse Approved Plans
        </Link>
      </div>

      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      ) : null}

      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-foreground">
          Subscriptions ({subs.length})
        </h2>
        {subs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active or historical subscriptions.</p>
        ) : (
          subs.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{s.planName}</span>
                  <Badge variant={s.status === "ACTIVE" ? "default" : "secondary"}>
                    {s.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Period ends: {new Date(s.currentPeriodEnd).toISOString().slice(0, 10)} ·
                  Slots: {s.entitlementSnapshot.activeListingSlots} · Featured:{" "}
                  {s.entitlementSnapshot.featuredListingCredits}
                </p>
              </div>
              {s.status === "ACTIVE" && !s.cancelAtPeriodEnd ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyId === s.id}
                  onClick={() => handleCancel(s.id)}
                >
                  Request Cancellation
                </Button>
              ) : null}
            </div>
          ))
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-foreground">
          Verified Entitlements & Quotas ({entitlements.length})
        </h2>
        {entitlements.length === 0 ? (
          <p className="text-sm text-muted-foreground">No entitlements issued yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {entitlements.map((e) => (
              <div
                key={e.id}
                className="rounded-xl border border-border bg-background p-4 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{e.capabilityType}</span>
                  <Badge variant="outline">{e.status}</Badge>
                </div>
                <p className="text-muted-foreground">
                  Used: {e.consumedUnits} / {e.totalUnits} units
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-foreground">
          Payment History & Invoices ({purchases.length})
        </h2>
        {purchases.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recorded purchases.</p>
        ) : (
          purchases.map((p) => {
            const inv = invoices.find((i) => i.purchaseId === p.id);
            return (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4 text-xs"
              >
                <div>
                  <span className="font-semibold text-foreground">
                    {p.planSnapshot.publicName}
                  </span>{" "}
                  · {formatInr(p.totalAmountPaise)} · <Badge variant="outline">{p.status}</Badge>
                </div>
                {inv ? (
                  <a
                    href={`/api/billing/invoices/${inv.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    {inv.invoiceNumber} PDF
                  </a>
                ) : null}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
