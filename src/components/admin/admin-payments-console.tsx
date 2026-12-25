"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Columns3,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  IndianRupee,
  Layers,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { escapeCsvCellSafe } from "@/lib/admin/bulk-property-helpers";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminSlideDrawer,
} from "@/components/admin/admin-primitives";
import {
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminMonetizationSubnav,
  GatewayHealthPanel,
  LockedMonetizationCapabilitiesCard,
  PaymentStatusBadge,
  RefundConfirmationDialog,
  RevenueCategoryBreakdown,
  RevenueTrendChart,
  formatBillingModelLabel,
  formatFinanceIstDateTime,
  formatInrPaise,
} from "@/components/admin/monetization-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useIsMobileViewport } from "@/hooks/use-mobile-viewport";
import { cn } from "@/lib/utils/cn";
import type {
  BillingAccountingConfigDoc,
  BillingInvoiceDoc,
  BillingRefundDoc,
  CommercialEntitlementDoc,
  CommercialPurchaseDoc,
  FeaturedPromotionDoc,
  PaymentWebhookEventDoc,
} from "@/models/Monetization";

const PURCHASE_STATUS_OPTIONS = [
  "CREATED",
  "PENDING_PAYMENT",
  "AUTHORIZED",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
  "DISPUTED",
] as const;

const BILLING_MODEL_OPTIONS = [
  "FREE_LISTING_POLICY",
  "ONE_TIME_LISTING_PACKAGE",
  "FEATURED_PROMOTION",
  "SUBSCRIPTION",
  "ADD_ON",
  "ADVERTISING_PACKAGE",
] as const;

const ACCOUNT_TYPE_OPTIONS = [
  "OWNER",
  "BROKER",
  "BROKER_AGENCY",
  "BUILDER_DEVELOPER",
] as const;
import type {
  BillingRevenueSummary,
  ReconciliationDiscrepancy,
} from "@/modules/billing/checkout-and-subscription";
import type { RazorpayConfigStatus } from "@/modules/billing/razorpay-adapter";

export type AdminPaymentsTab =
  | "overview"
  | "payments"
  | "invoices"
  | "refunds"
  | "entitlements"
  | "reconciliation"
  | "accounting";

export function AdminPaymentsConsole({
  initialPurchases,
  initialRefunds,
  initialInvoices,
  initialEntitlements = [],
  initialPromotions = [],
  initialWebhookEvents = [],
  initialGatewayStatus,
  initialDiscrepancies,
  initialRevenue,
  initialAccountingConfig,
  initialTab = "overview",
  skipShell = false,
}: {
  initialPurchases: CommercialPurchaseDoc[];
  initialRefunds: BillingRefundDoc[];
  initialInvoices: BillingInvoiceDoc[];
  initialEntitlements?: CommercialEntitlementDoc[];
  initialPromotions?: FeaturedPromotionDoc[];
  initialWebhookEvents?: PaymentWebhookEventDoc[];
  initialGatewayStatus: RazorpayConfigStatus;
  initialDiscrepancies: ReconciliationDiscrepancy[];
  initialRevenue: BillingRevenueSummary;
  initialAccountingConfig: BillingAccountingConfigDoc;
  initialTab?: AdminPaymentsTab;
  skipShell?: boolean;
}) {
  const [tab, setTab] = React.useState<AdminPaymentsTab>(initialTab);
  const [purchases, setPurchases] = React.useState(initialPurchases);
  const [refunds, setRefunds] = React.useState(initialRefunds);
  const [invoices, setInvoices] = React.useState(initialInvoices);
  const [entitlements, setEntitlements] = React.useState(initialEntitlements);
  const [promotions, setPromotions] = React.useState(initialPromotions);
  const [webhookEvents, setWebhookEvents] = React.useState(initialWebhookEvents);
  const [discrepancies, setDiscrepancies] = React.useState(initialDiscrepancies);
  const [revenue, setRevenue] = React.useState(initialRevenue);

  // Transaction search & filter state
  const [q, setQ] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [modelFilter, setModelFilter] = React.useState("ALL");
  const [dateRange, setDateRange] = React.useState<"ALL" | "7d" | "30d" | "90d">("ALL");
  const [showExtraColumns, setShowExtraColumns] = React.useState(false);

  // Slide Drawer state
  const [selectedPurchaseId, setSelectedPurchaseId] = React.useState<string | null>(null);
  const [drawerSection, setDrawerSection] = React.useState<
    "overview" | "payment" | "entitlements" | "documents"
  >("overview");

  // Refund confirmation dialog state
  const [refundModal, setRefundModal] = React.useState<{
    refund: BillingRefundDoc;
    decision: "APPROVE_AND_SUBMIT" | "REJECT";
  } | null>(null);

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
  const [stateCode, setStateCode] = React.useState(initialAccountingConfig.stateCode ?? "");
  const [gstin, setGstin] = React.useState(initialAccountingConfig.gstin ?? "");
  const [billingSupportEmail, setBillingSupportEmail] = React.useState(
    initialAccountingConfig.billingSupportEmail ?? ""
  );

  const isMobileViewport = useIsMobileViewport(767);

  const selectedPurchase = React.useMemo(
    () => purchases.find((p) => p.id === selectedPurchaseId) ?? null,
    [purchases, selectedPurchaseId]
  );

  const selectedPurchaseInvoice = React.useMemo(
    () =>
      selectedPurchase
        ? invoices.find((inv) => inv.purchaseId === selectedPurchase.id) ?? null
        : null,
    [invoices, selectedPurchase]
  );

  const selectedPurchaseEntitlements = React.useMemo(
    () =>
      selectedPurchase
        ? entitlements.filter((e) => e.purchaseId === selectedPurchase.id)
        : [],
    [entitlements, selectedPurchase]
  );

  const selectedPurchaseRefunds = React.useMemo(
    () =>
      selectedPurchase
        ? refunds.filter((r) => r.purchaseId === selectedPurchase.id)
        : [],
    [refunds, selectedPurchase]
  );

  const refreshAll = async (overrides?: {
    q?: string;
    status?: string;
    accountType?: string;
    billingModel?: string;
    dateRange?: "ALL" | "7d" | "30d" | "90d";
  }) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      const nextQ = overrides?.q ?? q;
      const nextStatus = overrides?.status ?? statusFilter;
      const nextRole = overrides?.accountType ?? roleFilter;
      const nextModel = overrides?.billingModel ?? modelFilter;
      const nextRange = overrides?.dateRange ?? dateRange;

      if (nextQ.trim()) params.set("q", nextQ.trim());
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      if (nextRole !== "ALL") params.set("accountType", nextRole);
      if (nextModel !== "ALL") params.set("billingModel", nextModel);
      if (nextRange !== "ALL") params.set("dateRange", nextRange);

      const [payRes, recRes] = await Promise.all([
        fetch(`/api/admin/billing/payments?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/billing/reconciliation", { cache: "no-store" }),
      ]);
      const payJson = await payRes.json();
      const recJson = await recRes.json();
      if (!payRes.ok) {
        throw new Error(payJson?.message || "Could not fetch financial transaction ledger.");
      }
      if (Array.isArray(payJson.purchases)) setPurchases(payJson.purchases);
      if (Array.isArray(payJson.refunds)) setRefunds(payJson.refunds);
      if (Array.isArray(payJson.invoices)) setInvoices(payJson.invoices);
      if (Array.isArray(payJson.entitlements)) setEntitlements(payJson.entitlements);
      if (Array.isArray(payJson.promotions)) setPromotions(payJson.promotions);
      if (Array.isArray(payJson.webhookEvents)) setWebhookEvents(payJson.webhookEvents);

      if (recRes.ok) {
        if (Array.isArray(recJson.discrepancies)) setDiscrepancies(recJson.discrepancies);
        if (recJson.revenue) setRevenue(recJson.revenue);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh ledger.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefundConfirm = async (notes: string) => {
    if (!refundModal || loading) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/billing/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refundId: refundModal.refund.id,
          decision: refundModal.decision,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Refund action failed.");
      setRefundModal(null);
      setNotice(`Refund ${refundModal.refund.id} updated to ${data.refund.status}.`);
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
      setNotice("Accounting & tax configuration saved cleanly (live gateway remains unchanged).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setLoading(false);
    }
  };

  const exportTransactionsCsv = () => {
    const headers = [
      "Purchase ID",
      "Plan Name",
      "Billing Model",
      "Account Type",
      "Currency",
      "Taxable INR",
      "Tax INR",
      "Total INR",
      "Status",
      "Provider",
      "Order Ref",
      "Payment Ref",
      "Created At (IST)",
    ];
    const rows = purchases.map((p) =>
      [
        p.id,
        p.planSnapshot.publicName,
        p.planSnapshot.billingModel,
        p.accountType,
        p.currency,
        (p.taxableAmountPaise / 100).toFixed(2),
        (p.taxAmountPaise / 100).toFixed(2),
        (p.totalAmountPaise / 100).toFixed(2),
        p.status,
        p.provider,
        p.providerOrderId ?? "",
        p.providerPaymentId ?? "",
        formatFinanceIstDateTime(p.createdAt),
      ]
        .map((c) => escapeCsvCellSafe(c))
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `property25-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    Boolean(q.trim()) ||
    statusFilter !== "ALL" ||
    roleFilter !== "ALL" ||
    modelFilter !== "ALL" ||
    dateRange !== "ALL";

  const clearFilters = () => {
    setQ("");
    setStatusFilter("ALL");
    setRoleFilter("ALL");
    setModelFilter("ALL");
    setDateRange("ALL");
    void refreshAll({
      q: "",
      status: "ALL",
      accountType: "ALL",
      billingModel: "ALL",
      dateRange: "ALL",
    });
  };

  const pendingRefundsCount = refunds.filter((r) => r.status === "REQUESTED").length;
  const computedPendingPaise =
    revenue.pendingPaymentPaise ??
    purchases
      .filter((p) => ["CREATED", "PENDING_PAYMENT", "AUTHORIZED"].includes(p.status))
      .reduce((acc, p) => acc + p.totalAmountPaise, 0);
  const computedPendingCount =
    revenue.pendingPaymentsCount ??
    purchases.filter((p) => ["CREATED", "PENDING_PAYMENT", "AUTHORIZED"].includes(p.status)).length;

  const content = (
    <div className="space-y-5">
      <AdminMonetizationSubnav
        active="payments"
        discrepancyBadgeCount={discrepancies.length}
      />

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Single-Row 7-Tab Operational Switcher (pinned near top so tables sit above the fold) */}
      <div className="space-y-2.5 rounded-xl border border-p25-neutral-200 bg-surface p-3.5 shadow-subtle">
        <div
          role="tablist"
          aria-label="Monetization control center tabs"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "overview", label: "Revenue Overview", icon: BarChart3 },
              { id: "payments", label: `Transactions (${purchases.length})`, icon: CreditCard },
              { id: "invoices", label: `Invoices (${invoices.length})`, icon: Receipt },
              { id: "refunds", label: `Refunds (${refunds.length})`, icon: RotateCcw },
              {
                id: "entitlements",
                label: `Entitlements (${entitlements.length + promotions.length})`,
                icon: Sparkles,
              },
              {
                id: "reconciliation",
                label: `Reconciliation (${discrepancies.length})`,
                icon: Activity,
              },
              { id: "accounting", label: "Tax & Seller Setup", icon: ShieldCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-burgundy-700 bg-burgundy-700 text-white shadow-subtle"
                    : "border-p25-neutral-200 bg-ivory-50/60 text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <p className="border-t border-p25-neutral-100 pt-2 text-[11.5px] text-slate-blue-700">
          <strong className="text-p25-neutral-900">Accounting Integrity:</strong> {revenue.note}{" "}
          Manual unpaid-to-paid overrides are disabled; paid entitlements require server-side gateway verification.
        </p>
      </div>

      {/* Full Gateway Posture & 6 KPI Cards on Overview; compact summary strip on operational tabs */}
      {tab === "overview" ? (
        <>
          <GatewayHealthPanel
            gatewayStatus={initialGatewayStatus}
            recentWebhookCount={webhookEvents.length}
            lastVerifiedWebhookAt={
              webhookEvents[0]?.receivedAt ? String(webhookEvents[0].receivedAt) : null
            }
          />

          <section
            aria-label="Factual financial summary metrics"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"
          >
            <AdminMetricCard
              label="Gross Captured"
              value={formatInrPaise(revenue.grossCapturedPaise)}
              supportingText={`${revenue.capturedPaymentsCount} captured / ${revenue.paymentAttemptsCount} attempts`}
              icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
              tone="brand"
              testId="fin-kpi-gross"
            />
            <AdminMetricCard
              label="Net Collections"
              value={formatInrPaise(revenue.netCollectionsAfterRefundsPaise)}
              supportingText={`Ex-Tax: ${formatInrPaise(revenue.netExTaxPaise)}`}
              icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
              tone="success"
              testId="fin-kpi-net"
            />
            <AdminMetricCard
              label="Pending / Auth"
              value={formatInrPaise(computedPendingPaise)}
              supportingText={`${computedPendingCount} awaiting capture`}
              icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
              tone={computedPendingCount > 0 ? "warning" : "slate"}
              testId="fin-kpi-pending"
            />
            <AdminMetricCard
              label="Taxes Collected"
              value={formatInrPaise(revenue.taxCollectedPaise)}
              supportingText={`${revenue.invoicesIssuedCount} invoice document(s)`}
              icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
              tone="slate"
              testId="fin-kpi-tax"
            />
            <AdminMetricCard
              label="Refunded"
              value={formatInrPaise(revenue.refundedPaise)}
              supportingText={`${revenue.refundsProcessedCount} processed · ${pendingRefundsCount} pending`}
              icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              tone={pendingRefundsCount > 0 ? "warning" : "slate"}
              testId="fin-kpi-refunded"
            />
            <AdminMetricCard
              label="Discrepancies"
              value={revenue.openDiscrepanciesCount.toLocaleString("en-IN")}
              supportingText={`${revenue.activeSubscriptionsCount} active subs`}
              icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
              tone={revenue.openDiscrepanciesCount > 0 ? "danger" : "success"}
              testId="fin-kpi-discrepancies"
            />
          </section>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-blue-700">
            <span>
              Gross:{" "}
              <strong className="font-semibold text-p25-neutral-900 tabular-nums">
                {formatInrPaise(revenue.grossCapturedPaise)}
              </strong>
            </span>
            <span>
              Pending:{" "}
              <strong className="font-semibold text-p25-neutral-900 tabular-nums">
                {formatInrPaise(computedPendingPaise)}
              </strong>
            </span>
            <span>
              Refunded:{" "}
              <strong className="font-semibold text-p25-neutral-900 tabular-nums">
                {formatInrPaise(revenue.refundedPaise)}
              </strong>
            </span>
            <span>
              Discrepancies:{" "}
              <strong className="font-semibold text-p25-neutral-900 tabular-nums">
                {revenue.openDiscrepanciesCount}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="font-mono text-slate-blue-700">
              {initialGatewayStatus.provider} ({initialGatewayStatus.mode.toUpperCase()})
            </span>
            <PaymentStatusBadge status={initialGatewayStatus.status} />
          </div>
        </div>
      )}

      {/* TAB 1: EXECUTIVE REVENUE OVERVIEW */}
      {tab === "overview" ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <AdminPanel
              title="Daily Captured Collections vs. Refunds (IST)"
              description="Server-verified INR collections plotted from actual paidAt and processed refund timestamps."
              icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
              className="xl:col-span-2"
            >
              <RevenueTrendChart data={revenue.dailyTrend ?? []} />
            </AdminPanel>

            <AdminPanel
              title="Collections by Product Category"
              description="Platform package collections grouped by billing model (excludes property listing prices)."
              icon={<Layers className="h-4 w-4" aria-hidden="true" />}
            >
              <RevenueCategoryBreakdown
                rows={revenue.revenueByCategory ?? []}
                totalGrossPaise={revenue.grossCapturedPaise}
              />
            </AdminPanel>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <AdminPanel
              title="Recent Transactions"
              description="Latest payment orders across subscriptions, paid listing packages, and featured promotions."
              icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
              className="xl:col-span-2"
              noPadding
              action={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setTab("payments")}
                  className="h-7 text-[11px]"
                >
                  View All ({purchases.length})
                </Button>
              }
            >
              {purchases.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-blue-700">
                  No commercial payment transactions recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-p25-neutral-200 text-xs">
                  {purchases.slice(0, 6).map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-ivory-50/60"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-p25-neutral-900">
                          {p.planSnapshot.publicName}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                          {p.id} · {p.accountType} · {formatFinanceIstDateTime(p.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <PaymentStatusBadge status={p.status} />
                        <span className="font-display text-sm font-bold text-p25-neutral-900 tabular-nums">
                          {formatInrPaise(p.totalAmountPaise)}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedPurchaseId(p.id);
                            setDrawerSection("overview");
                          }}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          Inspect
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AdminPanel>

            <AdminPanel
              title="Payment Status & Operations Health"
              description="Current transaction breakdown and quick links to live billing workflows."
              icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            >
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Captured", count: revenue.capturedPaymentsCount },
                    { label: "Pending / Auth", count: computedPendingCount },
                    { label: "Failed", count: revenue.failedPaymentsCount },
                    { label: "Refunds", count: revenue.refundsProcessedCount },
                    { label: "Active Subs", count: revenue.activeSubscriptionsCount },
                    { label: "Paying Accts", count: revenue.uniquePayingCustomersCount ?? 0 },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-p25-neutral-200 bg-ivory-50/60 p-2.5"
                    >
                      <p className="text-[10.5px] font-semibold text-slate-blue-700">{item.label}</p>
                      <p className="mt-0.5 font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                        {item.count.toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 border-t border-p25-neutral-200 pt-3">
                  <Link
                    href="/admin/settings/listing-pricing"
                    className="flex items-center justify-between rounded-lg border border-p25-neutral-200 bg-surface px-3 py-2 font-semibold text-p25-neutral-900 hover:border-burgundy-300"
                  >
                    <span>Broker ₹25 / Owner ₹99 Listing Pricing</span>
                    <ExternalLink className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/admin/leads/early-access"
                    className="flex items-center justify-between rounded-lg border border-p25-neutral-200 bg-surface px-3 py-2 font-semibold text-p25-neutral-900 hover:border-burgundy-300"
                  >
                    <span>₹25 Early Access Registration Campaign</span>
                    <ExternalLink className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </AdminPanel>
          </div>

          <LockedMonetizationCapabilitiesCard />
        </div>
      ) : null}

      {/* TAB 2: MASTER TRANSACTIONS DIRECTORY */}
      {tab === "payments" ? (
        <div className="space-y-4">
          {/* Quick Status Segments */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "All Transactions" },
                { id: "PAID", label: "Successful (Paid)" },
                { id: "PENDING_PAYMENT", label: "Pending Payment" },
                { id: "AUTHORIZED", label: "Authorized (Uncaptured)" },
                { id: "FAILED", label: "Failed" },
                { id: "REFUNDED", label: "Refunded" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.id);
                  void refreshAll({ status: pill.id });
                }}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                  statusFilter === pill.id
                    ? "bg-burgundy-700 text-white shadow-subtle"
                    : "border border-p25-neutral-200 bg-surface text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <AdminDataTableToolbar
            searchValue={q}
            onSearchChange={setQ}
            onSearchSubmit={() => void refreshAll({ q })}
            searchPlaceholder="Search purchase ID, Razorpay order/payment ref, plan code or user ID..."
            searchLabel="Search financial transactions"
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
            filters={
              <>
                <select
                  aria-label="Filter by transaction status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    void refreshAll({ status: e.target.value });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  {PURCHASE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by product category"
                  value={modelFilter}
                  onChange={(e) => {
                    setModelFilter(e.target.value);
                    void refreshAll({ billingModel: e.target.value });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Products</option>
                  {BILLING_MODEL_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {formatBillingModelLabel(m)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by account role"
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    void refreshAll({ accountType: e.target.value });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Account Roles</option>
                  {ACCOUNT_TYPE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by transaction date range"
                  value={dateRange}
                  onChange={(e) => {
                    const next = e.target.value as "ALL" | "7d" | "30d" | "90d";
                    setDateRange(next);
                    void refreshAll({ dateRange: next });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Time</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>
              </>
            }
            actions={
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowExtraColumns((prev) => !prev)}
                  className="hidden h-9 gap-1.5 text-xs lg:inline-flex"
                >
                  <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showExtraColumns ? "Compact Columns" : "Tax Columns"}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loading}
                  onClick={() => void refreshAll()}
                  className="h-9 text-xs"
                >
                  Refresh
                </Button>
              </>
            }
          />

          {purchases.length === 0 ? (
            <AdminEmptyState
              icon={CreditCard}
              title="No payment transactions match these filters"
              description="Clear filters or wait for server-verified checkout orders to populate the master transaction ledger."
              primaryAction={
                hasActiveFilters ? { label: "Clear Filters", onClick: clearFilters } : undefined
              }
            />
          ) : (
            <Card className="overflow-hidden border-p25-neutral-200 bg-surface shadow-subtle">
              {isMobileViewport ? (
                <div
                  data-testid="admin-transactions-mobile-cards"
                  className="divide-y divide-p25-neutral-200 text-xs"
                >
                  {purchases.map((p) => {
                    const relatedInvoice = invoices.find((inv) => inv.purchaseId === p.id);
                    return (
                      <div key={p.id} className="space-y-2.5 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-p25-neutral-900">
                              {p.planSnapshot.publicName}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                              {p.id}
                            </p>
                          </div>
                          <PaymentStatusBadge status={p.status} />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-p25-neutral-200 bg-ivory-50/70 px-3 py-2">
                          <span className="font-display text-base font-bold text-p25-neutral-900 tabular-nums">
                            {formatInrPaise(p.totalAmountPaise)}
                          </span>
                          <span className="text-[11px] text-slate-blue-700">
                            {p.accountType.replaceAll("_", " ")} ·{" "}
                            {formatBillingModelLabel(p.planSnapshot.billingModel)}
                          </span>
                        </div>
                        <p className="font-mono text-[10.5px] text-slate-blue-700">
                          Order: {p.providerOrderId ?? "—"} · Pay: {p.providerPaymentId ?? "—"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {relatedInvoice ? (
                            <a
                              href={`/api/billing/invoices/${relatedInvoice.id}/pdf`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-9 items-center gap-1 rounded-lg border border-p25-neutral-200 bg-surface px-3 font-semibold text-burgundy-700"
                            >
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>PDF</span>
                            </a>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setSelectedPurchaseId(p.id);
                              setDrawerSection("overview");
                            }}
                            className="h-9 flex-1 bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
                          >
                            Inspect Transaction
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                    <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Transaction &amp; Product</th>
                        <th className="px-4 py-3 font-semibold">Account / Role</th>
                        <th className="px-4 py-3 text-right font-semibold">Amount (INR)</th>
                        {showExtraColumns ? (
                          <th className="px-4 py-3 text-right font-semibold">Taxable / Tax</th>
                        ) : null}
                        <th className="px-4 py-3 font-semibold">Status &amp; Gateway Ref</th>
                        <th className="px-4 py-3 font-semibold">Created (IST)</th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-p25-neutral-200">
                      {purchases.map((p) => {
                        const relatedInvoice = invoices.find((inv) => inv.purchaseId === p.id);
                        return (
                          <tr key={p.id} className="align-top hover:bg-ivory-50/60">
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPurchaseId(p.id);
                                  setDrawerSection("overview");
                                }}
                                className="text-left font-semibold text-p25-neutral-900 hover:text-burgundy-700 hover:underline"
                              >
                                {p.planSnapshot.publicName}
                              </button>
                              <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                                {p.id} · {p.planCode} v{p.planVersionNumber}
                              </p>
                              <Badge variant="outline" className="mt-1 text-[10px]">
                                {formatBillingModelLabel(p.planSnapshot.billingModel)}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-p25-neutral-900">
                                {p.accountType.replaceAll("_", " ")}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                                User: {p.purchaserUserId}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <p className="font-display text-sm font-bold text-p25-neutral-900 tabular-nums">
                                {formatInrPaise(p.totalAmountPaise)}
                              </p>
                              <p className="text-[10.5px] text-slate-blue-700">{p.currency}</p>
                            </td>
                            {showExtraColumns ? (
                              <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[11px] text-slate-blue-700 tabular-nums">
                                <p>{formatInrPaise(p.taxableAmountPaise)}</p>
                                <p className="text-[10.5px]">Tax: {formatInrPaise(p.taxAmountPaise)}</p>
                              </td>
                            ) : null}
                            <td className="px-4 py-3.5">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <PaymentStatusBadge status={p.status} />
                                  <Badge variant="outline" className="text-[10px]">
                                    {p.provider}
                                  </Badge>
                                </div>
                                <p className="font-mono text-[10.5px] text-slate-blue-700">
                                  Ord: {p.providerOrderId ?? "—"}
                                </p>
                                <p className="font-mono text-[10.5px] text-slate-blue-700">
                                  Pay: {p.providerPaymentId ?? "—"}
                                </p>
                                {p.failureReason ? (
                                  <p className="text-[10.5px] text-rose-800">{p.failureReason}</p>
                                ) : null}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-[11px] text-slate-blue-700">
                              <p>{formatFinanceIstDateTime(p.createdAt)}</p>
                              {p.paidAt ? (
                                <p className="mt-0.5 text-[10.5px] font-medium text-emerald-800">
                                  Paid: {formatFinanceIstDateTime(p.paidAt)}
                                </p>
                              ) : null}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                {relatedInvoice ? (
                                  <a
                                    href={`/api/billing/invoices/${relatedInvoice.id}/pdf`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-p25-neutral-200 px-2 text-[11px] font-semibold text-burgundy-700 hover:bg-ivory-50"
                                  >
                                    <FileText className="h-3 w-3" aria-hidden="true" />
                                    <span>Invoice</span>
                                  </a>
                                ) : null}
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedPurchaseId(p.id);
                                    setDrawerSection("overview");
                                  }}
                                  className="h-7 bg-burgundy-700 px-2.5 text-[11px] font-semibold text-white hover:bg-burgundy-800"
                                >
                                  Inspect
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </div>
      ) : null}

      {/* TAB 3: INVOICES REGISTRY */}
      {tab === "invoices" ? (
        <AdminPanel
          title="Persisted Invoices & Draft Statements"
          description="Actual generated billing documents. Non-GST draft statements are strictly separated from verified tax invoices."
          icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
          noPadding
        >
          {invoices.length === 0 ? (
            <div className="p-6">
              <AdminEmptyState
                icon={Receipt}
                title="No invoices generated yet"
                description="Invoice documents are created automatically upon server-verified payment capture."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Invoice Number</th>
                    <th className="px-4 py-3 font-semibold">Customer &amp; Purchase</th>
                    <th className="px-4 py-3 font-semibold">Document Class</th>
                    <th className="px-4 py-3 text-right font-semibold">Taxable / GST</th>
                    <th className="px-4 py-3 text-right font-semibold">Grand Total</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-p25-neutral-200">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-ivory-50/60">
                      <td className="px-4 py-3">
                        <p className="font-mono font-semibold text-p25-neutral-900">
                          {inv.invoiceNumber}
                        </p>
                        <p className="text-[10.5px] text-slate-blue-700">
                          FY {inv.financialYear} · {formatFinanceIstDateTime(inv.issuedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-p25-neutral-900">
                          {inv.buyerSnapshot?.name ?? "Account Holder"}
                        </p>
                        <p className="font-mono text-[10.5px] text-slate-blue-700">
                          Purchase: {inv.purchaseId}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={inv.isComplianceFinal ? "default" : "outline"}
                          className="text-[10px]"
                        >
                          {inv.isComplianceFinal ? "Tax Invoice" : "Draft Statement (Non-Final)"}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[11px] tabular-nums text-slate-blue-700">
                        <p>{formatInrPaise(inv.taxableAmountPaise)}</p>
                        <p className="text-[10.5px]">Tax: {formatInrPaise(inv.totalTaxPaise)}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-display text-sm font-bold tabular-nums text-p25-neutral-900">
                        {formatInrPaise(inv.grandTotalPaise)}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={inv.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <a
                          href={`/api/billing/invoices/${inv.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-[11px] font-semibold text-burgundy-700 hover:bg-ivory-50"
                        >
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          <span>PDF</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminPanel>
      ) : null}

      {/* TAB 4: REFUND OPERATIONS */}
      {tab === "refunds" ? (
        <AdminPanel
          title="Controlled Refund Operations"
          description="Every refund approval requires explicit confirmation, refundable balance verification, and immutable audit notes before gateway submission."
          icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          noPadding
        >
          {refunds.length === 0 ? (
            <div className="p-6">
              <AdminEmptyState
                icon={RotateCcw}
                title="No refund requests recorded"
                description="Submitted refund requests and provider-verified refund reversals will appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-p25-neutral-200 text-xs">
              {refunds.map((r) => {
                const origPurchase = purchases.find((p) => p.id === r.purchaseId);
                return (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 hover:bg-ivory-50/60"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-p25-neutral-900">{r.id}</span>
                        <PaymentStatusBadge status={r.status} />
                        <span className="font-display text-sm font-bold text-burgundy-700 tabular-nums">
                          {formatInrPaise(r.amountPaise)}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-slate-blue-700">
                        Purchase: {r.purchaseId}
                        {origPurchase
                          ? ` · Original Total: ${formatInrPaise(origPurchase.totalAmountPaise)}`
                          : ""}
                        {r.providerRefundId ? ` · Provider Ref: ${r.providerRefundId}` : ""}
                      </p>
                      <p className="text-[11.5px] text-p25-neutral-900">
                        <strong>Reason:</strong> {r.reason}
                      </p>
                      {r.eligibilityNotes ? (
                        <p className="text-[11px] text-slate-blue-700">
                          Admin Review: {r.eligibilityNotes}
                        </p>
                      ) : null}
                    </div>

                    {r.status === "REQUESTED" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={loading}
                          onClick={() =>
                            setRefundModal({ refund: r, decision: "APPROVE_AND_SUBMIT" })
                          }
                          className="h-8 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                        >
                          Approve &amp; Submit to Gateway
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loading}
                          onClick={() => setRefundModal({ refund: r, decision: "REJECT" })}
                          className="h-8 text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </AdminPanel>
      ) : null}

      {/* TAB 5: ENTITLEMENTS & FEATURED PLACEMENTS */}
      {tab === "entitlements" ? (
        <div className="space-y-5">
          <AdminPanel
            title="Server-Verified Commercial Entitlements"
            description="Active listing slots, featured credits, and capability grants provisioned solely from server-verified payment capture."
            icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
            noPadding
          >
            {entitlements.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-blue-700">
                No commercial entitlement records present. Paid entitlements are never granted prior to verified capture.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Entitlement Code</th>
                      <th className="px-4 py-2.5 font-semibold">Capability</th>
                      <th className="px-4 py-2.5 font-semibold">Source Purchase</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Usage / Quota</th>
                      <th className="px-4 py-2.5 font-semibold">Valid Until</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-p25-neutral-200">
                    {entitlements.map((e) => {
                      const remaining = Math.max(0, e.totalUnits - e.consumedUnits - e.reservedUnits);
                      return (
                        <tr key={e.id} className="hover:bg-ivory-50/60">
                          <td className="px-4 py-3 font-mono font-semibold text-p25-neutral-900">
                            {e.entitlementCode}
                          </td>
                          <td className="px-4 py-3 text-p25-neutral-900">
                            {e.capabilityType.replaceAll("_", " ")}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-blue-700">
                            {e.purchaseId ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-p25-neutral-900">
                            <strong>{e.consumedUnits}</strong> / {e.totalUnits}{" "}
                            <span className="text-slate-blue-700">({remaining} left)</span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-blue-700">
                            {formatFinanceIstDateTime(e.validUntil)}
                          </td>
                          <td className="px-4 py-3">
                            <PaymentStatusBadge status={e.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>

          <AdminPanel
            title="Featured & Promoted Listing Placements"
            description="Sponsored placements retain mandatory transparency labels and never bypass property moderation approval."
            icon={<Layers className="h-4 w-4" aria-hidden="true" />}
            noPadding
          >
            {promotions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-blue-700">
                No featured property placements recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-p25-neutral-200 text-xs">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-ivory-50/60"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-p25-neutral-900">
                          {promo.promotionType.replaceAll("_", " ")}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          Label: {promo.sponsoredLabel}
                        </Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                        Property: {promo.propertyId ?? promo.projectId ?? "—"} ·{" "}
                        {formatFinanceIstDateTime(promo.startsAt)} →{" "}
                        {formatFinanceIstDateTime(promo.endsAt)}
                      </p>
                    </div>
                    <PaymentStatusBadge status={promo.approvalStatus} />
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>
      ) : null}

      {/* TAB 6: RECONCILIATION & SANITIZED WEBHOOK TIMELINE */}
      {tab === "reconciliation" ? (
        <div className="space-y-5">
          <AdminPanel
            title="7-Class Financial Reconciliation Report"
            description="Detects mismatches across purchases, entitlements, invoices, refunds, and webhook events without auto-overwriting financial records."
            icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          >
            {discrepancies.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  Zero financial discrepancies detected across purchases, entitlements, invoices, and refunds.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {discrepancies.map((d, idx) => (
                  <div
                    key={`${d.entityId}-${idx}`}
                    className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-semibold">
                      <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                      <span>{d.type.replaceAll("_", " ")}</span>
                      <PaymentStatusBadge status={d.severity} />
                      <span className="font-mono text-[10.5px] text-amber-900">
                        {d.entityType}: {d.entityId}
                      </span>
                    </div>
                    <p className="mt-1.5 leading-relaxed">{d.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>

          <AdminPanel
            title="Sanitized Payment Webhook & Activity Log"
            description="Deduplicated, HMAC-verified Razorpay webhook deliveries. Confidential secrets and card data are never stored or displayed."
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            noPadding
          >
            {webhookEvents.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-blue-700">
                No payment webhook deliveries recorded in this environment.
              </div>
            ) : (
              <div className="divide-y divide-p25-neutral-200 text-xs">
                {webhookEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-ivory-50/60"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-p25-neutral-900">
                          {ev.eventType}
                        </span>
                        <PaymentStatusBadge status={ev.processingStatus} />
                        {ev.signatureVerified ? (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            HMAC Verified
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-[10.5px] text-slate-blue-700">
                        Event: {ev.providerEventId}
                        {ev.providerOrderId ? ` · Order: ${ev.providerOrderId}` : ""}
                        {ev.providerPaymentId ? ` · Pay: ${ev.providerPaymentId}` : ""}
                      </p>
                      {ev.errorMessage ? (
                        <p className="text-[11px] text-amber-800">{ev.errorMessage}</p>
                      ) : null}
                    </div>
                    <span className="whitespace-nowrap text-[11px] text-slate-blue-700">
                      {formatFinanceIstDateTime(ev.receivedAt)} IST
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>
      ) : null}

      {/* TAB 7: SELLER IDENTITY & TAX POSTURE */}
      {tab === "accounting" ? (
        <AdminPanel
          title="Seller Legal Identity & GST Invoice Posture"
          description="Leave GSTIN blank if GST registration is pending — invoices automatically generate as clearly marked non-final drafts without fabricating statutory credentials."
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        >
          <form onSubmit={handleSaveAccounting} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="acc-legal" className="block text-xs font-semibold text-p25-neutral-900">
                  Legal Seller Name
                </label>
                <input
                  id="acc-legal"
                  value={legalSellerName}
                  onChange={(e) => setLegalSellerName(e.target.value)}
                  placeholder="Verified entity legal name"
                  className="mt-1 h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="acc-gstin" className="block text-xs font-semibold text-p25-neutral-900">
                  Verified 15-Digit GSTIN (Optional)
                </label>
                <input
                  id="acc-gstin"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="Leave blank if pending"
                  className="mt-1 h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="acc-addr" className="block text-xs font-semibold text-p25-neutral-900">
                  Registered Billing Address
                </label>
                <input
                  id="acc-addr"
                  value={billingAddressLine1}
                  onChange={(e) => setBillingAddressLine1(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="acc-state" className="block text-xs font-semibold text-p25-neutral-900">
                  Seller GST State Code (2 digits)
                </label>
                <input
                  id="acc-state"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  placeholder="e.g. 27 (Maharashtra), 29 (Karnataka)"
                  className="mt-1 h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="acc-email" className="block text-xs font-semibold text-p25-neutral-900">
                  Billing Support Email
                </label>
                <input
                  id="acc-email"
                  type="email"
                  value={billingSupportEmail}
                  onChange={(e) => setBillingSupportEmail(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-p25-neutral-200 pt-4">
              <p className="text-[11.5px] text-slate-blue-700">
                Invoice Prefix: <code>{initialAccountingConfig.invoicePrefix || "LSF"}</code> · Credit
                Note Prefix: <code>{initialAccountingConfig.creditNotePrefix || "LSF-CN"}</code>
              </p>
              <Button
                type="submit"
                disabled={loading}
                className="bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
              >
                Save Accounting Configuration
              </Button>
            </div>
          </form>
        </AdminPanel>
      ) : null}

      {/* TRANSACTION QUICK-VIEW SLIDE DRAWER */}
      <AdminSlideDrawer
        open={Boolean(selectedPurchase)}
        onClose={() => setSelectedPurchaseId(null)}
        title={
          selectedPurchase
            ? `${formatInrPaise(selectedPurchase.totalAmountPaise)} · ${selectedPurchase.planSnapshot.publicName}`
            : "Transaction Details"
        }
        subtitle={
          selectedPurchase
            ? `${selectedPurchase.id} · Created ${formatFinanceIstDateTime(selectedPurchase.createdAt)} IST`
            : undefined
        }
        badge={
          selectedPurchase ? (
            <>
              <PaymentStatusBadge status={selectedPurchase.status} />
              <Badge variant="outline" className="text-[10px]">
                {formatBillingModelLabel(selectedPurchase.planSnapshot.billingModel)}
              </Badge>
            </>
          ) : null
        }
        testId="transaction-detail-drawer"
      >
        {selectedPurchase ? (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-1.5 border-b border-p25-neutral-200 pb-3">
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "payment", label: "Payment & Tax" },
                  { id: "entitlements", label: `Entitlements (${selectedPurchaseEntitlements.length})` },
                  { id: "documents", label: "Invoice & Refunds" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerSection(t.id)}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition",
                    drawerSection === t.id
                      ? "bg-burgundy-700 text-white"
                      : "border border-p25-neutral-200 bg-ivory-50/70 text-slate-blue-700 hover:text-p25-neutral-900"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {drawerSection === "overview" ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Customer &amp; Purchased Product
                  </p>
                  <p className="font-semibold text-p25-neutral-900">
                    {selectedPurchase.planSnapshot.publicName} ({selectedPurchase.planCode} v
                    {selectedPurchase.planVersionNumber})
                  </p>
                  <p className="text-slate-blue-700">
                    Account Role: <strong className="text-p25-neutral-900">{selectedPurchase.accountType}</strong> ·
                    Interval: <strong className="text-p25-neutral-900">{selectedPurchase.planSnapshot.billingInterval}</strong> ·
                    Duration: <strong className="text-p25-neutral-900">{selectedPurchase.planSnapshot.durationDays} days</strong>
                  </p>
                  <p className="font-mono text-[11px] text-slate-blue-700">
                    User ID: {selectedPurchase.purchaserUserId}
                    {selectedPurchase.organizationId ? ` · Org: ${selectedPurchase.organizationId}` : ""}
                  </p>
                </div>

                <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4 space-y-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Payment Lifecycle Timestamps
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-blue-700">Order Created:</span>
                      <p className="font-semibold text-p25-neutral-900">
                        {formatFinanceIstDateTime(selectedPurchase.createdAt)} IST
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-blue-700">Payment Confirmed:</span>
                      <p className="font-semibold text-p25-neutral-900">
                        {selectedPurchase.paidAt
                          ? `${formatFinanceIstDateTime(selectedPurchase.paidAt)} IST`
                          : "Awaiting capture"}
                      </p>
                    </div>
                  </div>
                  {selectedPurchase.failureReason ? (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800">
                      Failure Reason: {selectedPurchase.failureReason}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {drawerSection === "payment" ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4 space-y-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Gateway &amp; Monetary Breakdown ({selectedPurchase.currency})
                  </p>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-blue-700">Provider</span>
                      <span className="font-semibold text-p25-neutral-900">{selectedPurchase.provider}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-blue-700">Order Ref</span>
                      <span className="text-p25-neutral-900">{selectedPurchase.providerOrderId ?? "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-blue-700">Payment Ref</span>
                      <span className="text-p25-neutral-900">{selectedPurchase.providerPaymentId ?? "—"}</span>
                    </div>
                    <div className="flex justify-between border-t border-p25-neutral-200 pt-1.5">
                      <span className="text-slate-blue-700">Base Subtotal</span>
                      <span className="tabular-nums text-p25-neutral-900">
                        {formatInrPaise(selectedPurchase.baseAmountPaise)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-blue-700">Taxable Amount</span>
                      <span className="tabular-nums text-p25-neutral-900">
                        {formatInrPaise(selectedPurchase.taxableAmountPaise)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-blue-700">
                        Tax ({selectedPurchase.taxSnapshot.taxTreatment.replaceAll("_", " ")})
                      </span>
                      <span className="tabular-nums text-p25-neutral-900">
                        {formatInrPaise(selectedPurchase.taxAmountPaise)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-p25-neutral-200 pt-1.5 font-bold text-p25-neutral-900">
                      <span>Total Captured / Payable</span>
                      <span className="tabular-nums">{formatInrPaise(selectedPurchase.totalAmountPaise)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {drawerSection === "entitlements" ? (
              <div className="space-y-2.5">
                {selectedPurchaseEntitlements.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/60 p-5 text-center text-slate-blue-700">
                    No entitlements linked to this transaction yet.
                  </p>
                ) : (
                  selectedPurchaseEntitlements.map((ent) => (
                    <div
                      key={ent.id}
                      className="rounded-xl border border-p25-neutral-200 bg-surface p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-p25-neutral-900">
                          {ent.capabilityType.replaceAll("_", " ")}
                        </span>
                        <PaymentStatusBadge status={ent.status} />
                      </div>
                      <p className="font-mono text-[11px] text-slate-blue-700">
                        Code: {ent.entitlementCode} · Consumed {ent.consumedUnits} / {ent.totalUnits}
                      </p>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {drawerSection === "documents" ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4 space-y-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Linked Invoice Document
                  </p>
                  {selectedPurchaseInvoice ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono font-semibold text-p25-neutral-900">
                          {selectedPurchaseInvoice.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-slate-blue-700">
                          {selectedPurchaseInvoice.isComplianceFinal
                            ? "Compliance Tax Invoice"
                            : "Draft Statement (Non-Final)"}
                        </p>
                      </div>
                      <a
                        href={`/api/billing/invoices/${selectedPurchaseInvoice.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-burgundy-700 px-3 text-xs font-semibold text-white hover:bg-burgundy-800"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open PDF</span>
                      </a>
                    </div>
                  ) : (
                    <p className="text-slate-blue-700">No invoice issued for this purchase.</p>
                  )}
                </div>

                <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4 space-y-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Refund History ({selectedPurchaseRefunds.length})
                  </p>
                  {selectedPurchaseRefunds.length === 0 ? (
                    <p className="text-slate-blue-700">No refunds recorded for this transaction.</p>
                  ) : (
                    selectedPurchaseRefunds.map((ref) => (
                      <div
                        key={ref.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-2.5"
                      >
                        <div>
                          <p className="font-mono font-semibold text-p25-neutral-900">{ref.id}</p>
                          <p className="text-[11px] text-slate-blue-700">{ref.reason}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-burgundy-700 tabular-nums">
                            {formatInrPaise(ref.amountPaise)}
                          </p>
                          <PaymentStatusBadge status={ref.status} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </AdminSlideDrawer>

      {/* CONTROLLED REFUND CONFIRMATION DIALOG */}
      <RefundConfirmationDialog
        open={Boolean(refundModal)}
        onOpenChange={(open) => {
          if (!open) setRefundModal(null);
        }}
        decision={refundModal?.decision ?? "APPROVE_AND_SUBMIT"}
        busy={loading}
        refundSummary={
          refundModal
            ? {
                refundId: refundModal.refund.id,
                purchaseId: refundModal.refund.purchaseId,
                amountPaise: refundModal.refund.amountPaise,
                originalTotalPaise: purchases.find((p) => p.id === refundModal.refund.purchaseId)
                  ?.totalAmountPaise,
                reason: refundModal.refund.reason,
              }
            : null
        }
        onConfirm={(notes) => void handleRefundConfirm(notes)}
      />
    </div>
  );

  if (skipShell) return content;

  return (
    <AdminShell
      title="Revenue, Payments & Financial Operations"
      eyebrow="Monetization Control Center"
      description="Monitor server-verified collections, transaction ledgers, invoices, controlled refunds, entitlements, reconciliation checks, and seller tax posture."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {purchases.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={exportTransactionsCsv}
              className="gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Ledger CSV</span>
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refreshAll()}
            disabled={loading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        </div>
      }
    >
      {content}
    </AdminShell>
  );
}
