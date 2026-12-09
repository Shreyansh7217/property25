import Link from "next/link";
import { ArrowLeft, KeyRound, Lock, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";

/**
 * Default-Deny Server-Rendered Locked View for BE-12 Super Admin Rental Management
 * (`/admin/rentals*`).
 */
export function AdminRentalsLockedScreen({
  areaTitle = "Rental Property Management & Tenancy Operations",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Rental Operations Governance"
      description="Rental tenancy workflows, digital agreement drafting, rent ledgers, maintenance tickets, and NRI property manager delegation implemented behind property25's default-deny governance boundary."
    >
      <div
        className="mx-auto max-w-2xl py-8"
        data-testid="rentals-locked-screen"
      >
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="secondary">FEATURE LOCKED</Badge>
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
            property25 Release Governance · Rental Management
          </p>

          <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            Feature Locked — Legal, KYC, E-Stamp &amp; Payment Approval Required
          </h2>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The rental tenancy lifecycle, versioned rent agreement draft engine, rent schedule &amp;
            immutable ledger, maintenance ticketing, and NRI representative delegation modules are
            implemented and verified in isolation, but remain intentionally locked until legal
            review, regulated KYC/e-Sign/e-Stamp providers, encrypted private document storage, and
            payment gateway approvals are complete.
          </p>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <p>
              Owner Dashboard, Tenant Dashboard, Payments, Subscriptions, and all other Future
              &amp; Locked features remain untouched and locked with zero feature flag changes.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-brand-primary-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Admin Dashboard
            </Link>
            <Link
              href="/resources/rental-yield-calculator"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Public Rental Yield Tool
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
