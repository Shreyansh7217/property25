import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";

/**
 * Default-Deny Server-Rendered Locked View for BE-10 Home Loans & Banking Admin Routes
 * (Phases 01, 33, 46).
 */
export function AdminHomeLoansLockedScreen({
  areaTitle = "Home Loans & Banking Management",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Banking Governance"
      description="Home Loans & Banking foundation implemented behind property25's default-deny governance boundary."
    >
      <div
        className="mx-auto max-w-2xl py-8"
        data-testid="home-loans-rollout-locked-screen"
      >
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="secondary">FEATURE LOCKED</Badge>
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
            property25 Release Governance · {areaTitle}
          </p>

          <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            Feature Locked — Bank Partnership & Compliance Approval Required
          </h2>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The backend services, consent controls, partner referral adapter, and Super Admin
            console for {areaTitle} are implemented and tested in isolation, but remain
            intentionally locked pending verified bank/NBFC partnership agreements, legal/RBI
            Digital Lending compliance review, and private document vault provisioning.
          </p>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <p>
              Public EMI, Affordability, Down Payment, and Manual Home Loan Comparison
              calculators under <code>/resources/*</code> remain active. Loan Applications,
              Partner Referrals, and Lender Callbacks remain locked with zero feature flag
              modifications.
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
              href="/resources/emi-calculator"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
            >
              Open Public EMI Calculator
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
