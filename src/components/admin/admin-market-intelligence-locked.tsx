import Link from "next/link";
import { ArrowLeft, BarChart3, Lock, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
} from "@/components/admin/platform-ops-primitives";
import { Badge } from "@/components/ui/badge";

/**
 * Default-Deny Server-Rendered Locked View for BE-11 Super Admin Business Intelligence
 * & Advanced Market Analytics (`/admin/analytics/market-intelligence`).
 */
export function AdminMarketIntelligenceLockedScreen({
  areaTitle = "Business Intelligence & Market Analytics",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Analytics Governance"
      description="Automated property valuation foundation, historical market snapshots, and internal business intelligence implemented behind property25's default-deny feature governance."
    >
      <div className="space-y-6">
        <AdminCommsSupportSubnav active="analytics" />

        <div
          className="mx-auto max-w-3xl py-2"
          data-testid="market-intelligence-locked-screen"
        >
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="secondary">FEATURE LOCKED</Badge>
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
            property25 Release Governance · Advanced Analytics
          </p>

          <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            Feature Locked — Statistical Data Sufficiency & Approval Required
          </h2>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The property valuation baseline, historical price snapshot ledger, locality trend
            aggregator, and Super Admin Business Intelligence console are built and tested in
            isolation, but remain intentionally locked in production until sufficient multi-period
            listings, authorized transaction data, and operational sign-off are complete.
          </p>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <p>
              Existing public locality pages (<code>/cities/[city]/[locality]</code>),
              locality comparison (<code>/localities/compare</code>), and public financial
              calculators (<code>/resources/rental-yield-calculator</code>,{" "}
              <code>/resources/emi-calculator</code>) remain active. Advanced Analytics and AI
              modules remain strictly locked with zero feature flag changes.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-burgundy-700 px-5 text-sm font-semibold text-white shadow-subtle transition hover:bg-burgundy-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Admin Dashboard
            </Link>
            <Link
              href="/resources/rental-yield-calculator"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Open Rental Yield Calculator
            </Link>
          </div>
        </div>
        </div>

        <LockedPlatformOpsCapabilitiesCard domain="analytics" />
      </div>
    </AdminShell>
  );
}
