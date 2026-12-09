import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { STAMP_DUTY_JURISDICTION_REGISTRY } from "@/lib/calculators/stamp-duty-rules";
import { isStampDutyDbEngineEnabled } from "@/lib/calculators/stamp-duty-rollout-gate";
import { compareStaticVsVersionedRuleEngine } from "@/lib/calculators/stamp-duty-static-migration";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Stamp Duty Rule Governance | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminStampDutyRulesPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Stamp Duty Rule Governance" />;
    }
    throw error;
  }

  const verifiedCount = STAMP_DUTY_JURISDICTION_REGISTRY.filter(
    (r) => r.reviewStatus === "VERIFIED"
  ).length;
  const pendingCount = STAMP_DUTY_JURISDICTION_REGISTRY.length - verifiedCount;
  const dbRuleEngineEnabled = isStampDutyDbEngineEnabled();
  const parity = compareStaticVsVersionedRuleEngine();

  return (
    <AdminShell
      title="Statutory Stamp Duty Rule Registry"
      eyebrow="Financial Calculator Governance"
      description="Review source-verified Indian state stamp duty and registration rules powering public estimators. Unverified jurisdictions remain strictly disabled for official calculations until verified against State Registration Department gazettes."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-section/70 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-primary">
            <Lock className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              <strong>MongoDB Versioned Rule Engine:</strong>{" "}
              {dbRuleEngineEnabled
                ? "Enabled for Super Admin rule authoring"
                : "Installed behind default-deny governance (read-only static verified fallback active)"}
              {" · "}
              <span className="font-semibold text-emerald-700">
                {parity.passedCases}/{parity.totalCases} Statutory Parity Verified
              </span>
            </span>
          </div>
          <Link
            href="/admin/settings/stamp-duty-rules/manage"
            className="font-semibold text-accent hover:underline"
          >
            Open Rule Engine Governance →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Verified Official Jurisdictions
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
              {verifiedCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pending Official Verification
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-amber-700">
              {pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              CMS Separation Policy
            </p>
            <p className="mt-1 text-xs font-medium text-primary">
              Editorial copy in Website CMS cannot alter statutory calculation formulas or rates.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-subtle">
          <table className="min-w-full divide-y divide-border text-left text-xs sm:text-sm">
            <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold text-primary">State / UT</th>
                <th className="px-4 py-3 font-semibold text-primary">Review Status</th>
                <th className="px-4 py-3 font-semibold text-primary">Official Source</th>
                <th className="px-4 py-3 font-semibold text-primary">Effective &amp; Verification Dates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {STAMP_DUTY_JURISDICTION_REGISTRY.map((rule) => (
                <tr key={rule.stateCode}>
                  <td className="px-4 py-3 font-semibold text-primary">
                    {rule.stateName}{" "}
                    <span className="font-mono text-[11px] text-muted-foreground">
                      ({rule.stateCode})
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {rule.reviewStatus === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>VERIFIED</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>PENDING REVIEW</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {rule.officialSourceUrl ? (
                      <a
                        href={rule.officialSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                      >
                        <span>{rule.officialDepartmentName}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">
                        Official rule verification pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {rule.effectiveDateNote ? (
                      <div>
                        <p className="text-primary">{rule.effectiveDateNote}</p>
                        <p className="mt-0.5 text-[11px]">
                          Last verified: <strong>{rule.lastVerifiedDate}</strong>
                        </p>
                      </div>
                    ) : (
                      <span>Unavailable — Manual rate entry only on public UI</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
