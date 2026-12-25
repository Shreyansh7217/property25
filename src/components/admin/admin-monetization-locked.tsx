import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";

/**
 * Default-Deny Server-Rendered Locked View for BE-09 Monetization, Billing & Advertisement
 * Admin Routes (Phases 01, 42–45, 59).
 */
export function AdminMonetizationLockedScreen({
  areaTitle = "Monetization & Billing",
  featureKey = "payments_and_checkout",
}: {
  areaTitle?: string;
  featureKey?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Commercial Governance"
      description="Monetization foundation implemented behind Property25's default-deny governance boundary."
    >
      <div
        className="mx-auto max-w-2xl py-8"
        data-testid="monetization-rollout-locked-screen"
      >
        <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-6 shadow-subtle sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-burgundy-200 bg-ivory-100 text-burgundy-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="outline" className="border-burgundy-200 bg-ivory-50 text-burgundy-700">
              FEATURE LOCKED
            </Badge>
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-burgundy-700">
            Property25 Release Governance · {areaTitle}
          </p>

          <h2 className="mt-2 font-display text-2xl font-bold text-p25-neutral-900 sm:text-3xl">
            Feature Locked — Commercial Approval Required
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-blue-700">
            The backend services, APIs, and Super Admin workspace for {areaTitle} are
            built and verified, but remain intentionally locked (<code>{featureKey}</code>)
            pending merchant credentials, approved commercial pricing, and legal/GST sign-off.
          </p>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>
              Live payment processing, subscriptions, checkout routes, pricing pages, and
              advertisements remain completely disabled in the current Property25
              release. Zero feature flags have been modified.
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
              href="/admin/settings/features"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-p25-neutral-200 bg-surface px-4 text-sm font-semibold text-p25-neutral-900 transition hover:bg-ivory-50"
            >
              View Feature Registry
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
