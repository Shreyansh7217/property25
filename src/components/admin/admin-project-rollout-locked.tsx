import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";

/**
 * Default-Deny Server-Rendered Locked View for BE-04 Admin Project & Developer Routes
 * (Phases 01 & 33). Rendered whenever `ENABLE_ADMIN_PROJECT_MANAGEMENT !== "true"`.
 */
export function AdminProjectRolloutLockedScreen({
  areaTitle = "Projects & Developers Management",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Release Governance"
      description="Module implemented behind property25's default-deny rollout boundary."
    >
      <div className="mx-auto max-w-2xl py-8" data-testid="project-rollout-locked-screen">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-card sm:p-10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="secondary">FEATURE LOCKED</Badge>
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
            property25 Release Governance · {areaTitle}
          </p>

          <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            Feature Locked — Rollout Approval Required
          </h2>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The backend services, APIs, and Super Admin console for {areaTitle} are
            implemented and verified, but remain intentionally locked under default-deny
            governance until explicitly approved for activation.
          </p>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <p>
              Direct route access and mutation APIs under <code>/api/admin/projects/*</code>{" "}
              and <code>/api/admin/developers/*</code> are blocked server-side until
              explicit rollout activation is authorized. All platform feature locks
              (including Builder Dashboard) remain unchanged.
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
              href="/admin/properties"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
            >
              Manage Properties
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
