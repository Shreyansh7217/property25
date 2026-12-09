"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileText, RefreshCw, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  BillingAccountingConfigDoc,
  BillingInvoiceDoc,
  BillingRefundDoc,
  CommercialPurchaseDoc,
} from "@/models/Monetization";
import type {
  BillingRevenueSummary,
  ReconciliationDiscrepancy,
} from "@/modules/billing/checkout-and-subscription";
import type { RazorpayConfigStatus } from "@/modules/billing/razorpay-adapter";

function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AdminPaymentsConsole({
  initialPurchases,
  initialRefunds,
  initialInvoices,
  initialGatewayStatus,
  initialDiscrepancies,
  initialRevenue,
  initialAccountingConfig,
}: {
  initialPurchases: CommercialPurchaseDoc[];
  initialRefunds: BillingRefundDoc[];
  initialInvoices: BillingInvoiceDoc[];
  initialGatewayStatus: RazorpayConfigStatus;
  initialDiscrepancies: ReconciliationDiscrepancy[];
  initialRevenue: BillingRevenueSummary;
  initialAccountingConfig: BillingAccountingConfigDoc;
}) {
  const [tab, setTab] = React.useState<
    "payments" | "reconciliation" | "refunds" | "accounting"
  >("payments");
  const [purchases, setPurchases] = React.useState(initialPurchases);
  const [refunds, setRefunds] = React.useState(initialRefunds);
  const [invoices, setInvoices] = React.useState(initialInvoices);
  const [discrepancies, setDiscrepancies] = React.useState(initialDiscrepancies);
  const [revenue, setRevenue] = React.useState(initialRevenue);
  const [loading, setLoading] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Accounting config state
  const [legalSellerName, setLegalSellerName] = React.useState(
    initialAccountingConfig.legalSellerName ?? ""
  );
  const [billingAddressLine1, setBillingAddressLine1] = React.useState(
    initialAccountingConfig.billingAddressLine1 ?? ""
  );
  const [stateCode, setStateCode] = React.useState(
    initialAccountingConfig.stateCode ?? ""
  );
  const [gstin, setGstin] = React.useState(initialAccountingConfig.gstin ?? "");
  const [billingSupportEmail, setBillingSupportEmail] = React.useState(
    initialAccountingConfig.billingSupportEmail ?? ""
  );

  const refreshAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, recRes] = await Promise.all([
        fetch("/api/admin/billing/payments", { cache: "no-store" }),
        fetch("/api/admin/billing/reconciliation", { cache: "no-store" }),
      ]);
      const payJson = await payRes.json();
      const recJson = await recRes.json();
      if (payRes.ok) {
        setPurchases(payJson.purchases ?? []);
        setRefunds(payJson.refunds ?? []);
        setInvoices(payJson.invoices ?? []);
      }
      if (recRes.ok) {
        setDiscrepancies(recJson.discrepancies ?? []);
        setRevenue(recJson.revenue ?? initialRevenue);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh ledger.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefundDecision = async (
    refundId: string,
    decision: "APPROVE_AND_SUBMIT" | "REJECT"
  ) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/billing/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refundId,
          decision,
          notes: `Super Admin reviewed refund decision: ${decision}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Refund action failed.");
      setNotice(`Refund ${refundId} updated to ${data.refund.status}.`);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refund action failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAccounting = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/billing/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legalSellerName: legalSellerName.trim() || null,
          tradeName: "PROPERTY25",
          billingAddressLine1: billingAddressLine1.trim() || null,
          stateCode: stateCode.trim() || null,
          gstin: gstin.trim().toUpperCase() || null,
          gstRegistrationStatus: gstin.trim()
            ? "REGISTERED_VERIFIED"
            : "UNREGISTERED_OR_PENDING",
          invoicePrefix: initialAccountingConfig.invoicePrefix || "LSF",
          creditNotePrefix: initialAccountingConfig.creditNotePrefix || "LSF-CN",
          defaultTaxTreatment: initialAccountingConfig.defaultTaxTreatment,
          billingSupportEmail: billingSupportEmail.trim() || null,
          reason: "Super Admin updated seller identity and billing accounting metadata",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to save accounting config.");
      setNotice("Accounting & tax configuration saved cleanly (live gateway remains disabled).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminShell
      title="Payments, Reconciliation & Tax Settings"
      eyebrow="Financial Operations"
      description="Inspect provider-verified transactions, discrepancy reports, refunds, invoices, and seller tax posture. Manual unpaid-to-paid shortcuts are intentionally disabled."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/billing/plans"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Plans
          </Link>
          <Button type="button" size="sm" variant="outline" onClick={refreshAll} disabled={loading}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Gateway Status Banner */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>
                Gateway Provider: {initialGatewayStatus.provider} ({initialGatewayStatus.status})
              </span>
            </div>
            <Badge variant="outline">
              Live Mode: {initialGatewayStatus.liveModeApproved ? "APPROVED" : "DISABLED"}
            </Badge>
          </div>
          <p className="mt-1.5 leading-5">{initialGatewayStatus.message}</p>
        </div>

        {/* Factual Revenue Summary Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs font-medium text-muted-foreground">Gross Captured</p>
            <p className="mt-1 font-display text-xl font-bold text-foreground">
              {formatInr(revenue.grossCapturedPaise)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {revenue.capturedPaymentsCount} captured / {revenue.paymentAttemptsCount} attempts
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs font-medium text-muted-foreground">Taxes Collected</p>
            <p className="mt-1 font-display text-xl font-bold text-foreground">
              {formatInr(revenue.taxCollectedPaise)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Ex-Tax Net: {formatInr(revenue.netExTaxPaise)}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs font-medium text-muted-foreground">Refunds Processed</p>
            <p className="mt-1 font-display text-xl font-bold text-foreground">
              {formatInr(revenue.refundedPaise)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {revenue.refundsProcessedCount} processed refund(s)
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs font-medium text-muted-foreground">Open Discrepancies</p>
            <p className="mt-1 font-display text-xl font-bold text-foreground">
              {revenue.openDiscrepanciesCount}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {revenue.invoicesIssuedCount} invoice document(s)
            </p>
          </div>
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

        {/* Accessible Tabs */}
        <div role="tablist" className="flex flex-wrap gap-2 border-b border-border pb-3">
          {(
            [
              ["payments", `Payments (${purchases.length})`],
              ["reconciliation", `Reconciliation (${discrepancies.length})`],
              ["refunds", `Refunds (${refunds.length})`],
              ["accounting", "Accounting & Tax Setup"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === id
                  ? "bg-accent text-accent-foreground"
                  : "border border-border bg-surface text-foreground hover:bg-surface-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "payments" ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
            {purchases.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No payment transactions recorded.
              </p>
            ) : (
              purchases.map((p) => {
                const relatedInvoice = invoices.find((inv) => inv.purchaseId === p.id);
                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-border bg-background p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {p.planSnapshot.publicName}
                        </span>
                        <Badge variant={p.status === "PAID" ? "default" : "secondary"}>
                          {p.status}
                        </Badge>
                        <Badge variant="outline">{p.provider}</Badge>
                      </div>
                      <span className="font-bold text-foreground">
                        {formatInr(p.totalAmountPaise)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Purchase: <code>{p.id}</code> · Order: <code>{p.providerOrderId ?? "--"}</code> ·
                      Payment: <code>{p.providerPaymentId ?? "--"}</code>
                    </p>
                    {relatedInvoice ? (
                      <div className="pt-1">
                        <a
                          href={`/api/billing/invoices/${relatedInvoice.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          View {relatedInvoice.isComplianceFinal ? "Tax Invoice" : "Draft Statement"} PDF ({relatedInvoice.invoiceNumber})
                        </a>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        ) : null}

        {tab === "reconciliation" ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
            {discrepancies.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Zero financial discrepancies detected across purchases, entitlements, invoices, and refunds.
              </div>
            ) : (
              discrepancies.map((d, idx) => (
                <div
                  key={`${d.entityId}-${idx}`}
                  className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
                >
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                    <span>{d.type}</span>
                    <Badge variant="outline">{d.severity}</Badge>
                  </div>
                  <p className="mt-1">{d.summary}</p>
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "refunds" ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
            {refunds.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No refund requests recorded.
              </p>
            ) : (
              refunds.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-border bg-background p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      Refund {r.id} · {formatInr(r.amountPaise)}
                    </span>
                    <Badge variant="secondary">{r.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Purchase: <code>{r.purchaseId}</code> · Reason: {r.reason}
                  </p>
                  {r.status === "REQUESTED" ? (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={loading}
                        onClick={() => handleRefundDecision(r.id, "APPROVE_AND_SUBMIT")}
                      >
                        Approve & Submit to Gateway
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loading}
                        onClick={() => handleRefundDecision(r.id, "REJECT")}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "accounting" ? (
          <form
            onSubmit={handleSaveAccounting}
            className="space-y-4 rounded-2xl border border-border bg-surface p-5"
          >
            <h2 className="font-display text-base font-bold text-foreground">
              Seller Legal Identity & GST Posture
            </h2>
            <p className="text-xs text-muted-foreground">
              Leave blank if GST registration is pending — invoices will be automatically marked
              as non-final drafts without fabricating any GSTIN.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="acc-legal" className="block text-xs font-semibold">
                  Legal Seller Name
                </label>
                <input
                  id="acc-legal"
                  value={legalSellerName}
                  onChange={(e) => setLegalSellerName(e.target.value)}
                  placeholder="Verified entity legal name"
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-gstin" className="block text-xs font-semibold">
                  Verified 15-Digit GSTIN (Optional)
                </label>
                <input
                  id="acc-gstin"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="Leave blank if pending"
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-addr" className="block text-xs font-semibold">
                  Registered Billing Address
                </label>
                <input
                  id="acc-addr"
                  value={billingAddressLine1}
                  onChange={(e) => setBillingAddressLine1(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-state" className="block text-xs font-semibold">
                  Seller GST State Code (2 digits)
                </label>
                <input
                  id="acc-state"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  placeholder="e.g. 27 (Maharashtra), 29 (Karnataka)"
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-email" className="block text-xs font-semibold">
                  Billing Support Email
                </label>
                <input
                  id="acc-email"
                  type="email"
                  value={billingSupportEmail}
                  onChange={(e) => setBillingSupportEmail(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
            </div>
            <Button type="submit" disabled={loading}>
              Save Accounting Configuration
            </Button>
          </form>
        ) : null}
      </div>
    </AdminShell>
  );
}
