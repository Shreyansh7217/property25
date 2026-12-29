"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";

export interface AdminRentalsOverviewDto {
  generatedAtIso: string;
  disclosure: string;
  metrics: {
    totalTenancies: number;
    activeTenancies: number;
    expiringLeasesWithin60Days: number;
    totalAgreements: number;
    draftAgreements: number;
    scheduledRentTotalInr: number;
    confirmedRentReceivedInr: number;
    verifiedOutstandingRentInr: number;
    heldSecurityDepositLiabilitiesInr: number;
    openMaintenanceTickets: number;
    resolvedMaintenanceTickets: number;
    activePropertyManagerAssignments: number;
    registeredVendors: number;
  };
  reconciliationHealth: {
    isClean: boolean;
    issueCount: number;
    issues: Array<{ code: string; severity: string; detail: string }>;
  };
  providerReadiness: Array<{
    providerKey: string;
    status: string;
    liveConfigured: boolean;
    message: string;
  }>;
  recentTenancies: Array<{
    tenancyId: string;
    propertyTitleSnapshot: string;
    jurisdictionCity: string;
    jurisdictionState: string;
    monthlyRentInr: number;
    status: string;
    leaseStartDate: string;
    leaseEndDate: string;
  }>;
  recentAgreements: Array<{
    agreementId: string;
    tenancyId: string;
    jurisdictionState: string;
    currentVersionNumber: number;
    status: string;
    eStampStatus: string;
    eSignStatus: string;
  }>;
  recentMaintenanceTickets: Array<{
    ticketId: string;
    tenancyId: string;
    category: string;
    priority: string;
    title: string;
    status: string;
  }>;
}

function fmtInr(v: number): string {
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}

export function AdminRentalsConsole({
  overview,
  sectionTitle = "Rental Management Operations",
}: {
  overview: AdminRentalsOverviewDto;
  sectionTitle?: string;
}) {
  return (
    <AdminShell
      title={sectionTitle}
      eyebrow="Rental Operations Desk"
      description="Factual tenancy counts, draft agreement governance, rent ledger reconciliation, maintenance oversight, and external provider readiness."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/rentals"
            className="inline-flex h-9 items-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Overview
          </Link>
          <Link
            href="/admin/rentals/tenancies"
            className="inline-flex h-9 items-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Tenancies
          </Link>
          <Link
            href="/admin/rentals/agreements"
            className="inline-flex h-9 items-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Agreements
          </Link>
          <Link
            href="/admin/rentals/maintenance"
            className="inline-flex h-9 items-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Maintenance
          </Link>
        </div>
      }
    >
      <div className="space-y-6" data-testid="admin-rentals-console">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{overview.disclosure}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs text-muted-foreground">Tenancies (Active / Total)</p>
            <p className="mt-2 font-display text-2xl font-bold text-foreground">
              {overview.metrics.activeTenancies} / {overview.metrics.totalTenancies}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {overview.metrics.expiringLeasesWithin60Days} expiring within 60 days
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs text-muted-foreground">Confirmed Rent Received</p>
            <p className="mt-2 font-display text-2xl font-bold text-foreground">
              {fmtInr(overview.metrics.confirmedRentReceivedInr)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Scheduled charges: {fmtInr(overview.metrics.scheduledRentTotalInr)}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs text-muted-foreground">Held Deposit Liabilities</p>
            <p className="mt-2 font-display text-2xl font-bold text-foreground">
              {fmtInr(overview.metrics.heldSecurityDepositLiabilitiesInr)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tracked strictly separate from rent revenue
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <p className="text-xs text-muted-foreground">Maintenance Tickets</p>
            <p className="mt-2 font-display text-2xl font-bold text-foreground">
              {overview.metrics.openMaintenanceTickets} Open
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {overview.metrics.resolvedMaintenanceTickets} resolved ·{" "}
              {overview.metrics.activePropertyManagerAssignments} active managers
            </p>
          </div>
        </div>

        {/* External Provider Readiness */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <h2 className="font-display text-lg font-bold text-foreground">
            External Provider Readiness (KYC / E-Stamp / E-Sign)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {overview.providerReadiness.map((p) => (
              <div key={p.providerKey} className="rounded-xl border border-border/70 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-foreground">{p.providerKey}</span>
                  <Badge variant="outline">{p.status}</Badge>
                </div>
                <p className="mt-2 leading-5 text-muted-foreground">{p.message}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Tenancies Table */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <h2 className="font-display text-lg font-bold text-foreground">
            Recent Tenancies ({overview.recentTenancies.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-3 font-semibold">Property</th>
                  <th className="py-2 pr-3 font-semibold">Jurisdiction</th>
                  <th className="py-2 pr-3 font-semibold">Monthly Rent</th>
                  <th className="py-2 pr-3 font-semibold">Term (Canonical IST Date)</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-border/60">
                {overview.recentTenancies.length === 0 ? (
                  <tr role="row">
                    <td role="cell" colSpan={5} className="py-4 text-center text-muted-foreground">
                      No tenancies recorded yet.
                    </td>
                  </tr>
                ) : (
                  overview.recentTenancies.map((t) => (
                    <tr role="row" key={t.tenancyId}>
                      <td role="cell" className="py-2.5 pr-3 font-medium text-foreground">
                        {t.propertyTitleSnapshot}
                      </td>
                      <td role="cell" data-label="Jurisdiction" className="py-2.5 pr-3">
                        {t.jurisdictionCity}, {t.jurisdictionState}
                      </td>
                      <td role="cell" data-label="Monthly Rent" className="py-2.5 pr-3">{fmtInr(t.monthlyRentInr)}</td>
                      <td role="cell" data-label="Term (Canonical IST Date)" className="py-2.5 pr-3">
                        {t.leaseStartDate} → {t.leaseEndDate}
                      </td>
                      <td role="cell" data-label="Status" className="py-2.5">
                        <Badge variant="outline">{t.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Maintenance & Reconciliation */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <h2 className="font-display text-lg font-bold text-foreground">
              Maintenance Queue ({overview.recentMaintenanceTickets.length})
            </h2>
            <div className="mt-3 space-y-2.5 text-xs">
              {overview.recentMaintenanceTickets.length === 0 ? (
                <p className="text-muted-foreground">No maintenance tickets logged.</p>
              ) : (
                overview.recentMaintenanceTickets.map((m) => (
                  <div
                    key={m.ticketId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 p-3"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{m.title}</p>
                      <p className="text-muted-foreground">
                        {m.category} · Priority {m.priority}
                      </p>
                    </div>
                    <Badge variant="outline">{m.status}</Badge>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-foreground">
                Financial Reconciliation Diagnostics
              </h2>
              <Badge variant={overview.reconciliationHealth.isClean ? "secondary" : "outline"}>
                {overview.reconciliationHealth.isClean ? "CLEAN" : "REVIEW REQUIRED"}
              </Badge>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              {overview.reconciliationHealth.issues.length === 0 ? (
                <p className="text-muted-foreground">Zero ledger reconciliation exceptions.</p>
              ) : (
                overview.reconciliationHealth.issues.map((iss, idx) => (
                  <div key={idx} className="rounded-xl border border-border/70 p-3">
                    <span className="font-semibold text-foreground">
                      [{iss.severity}] {iss.code}
                    </span>
                    <p className="mt-1 text-muted-foreground">{iss.detail}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
