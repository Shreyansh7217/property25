import Link from "next/link";
import { ArrowLeft, Lock, Settings2, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  getFeatureDefinition,
  LOCKED_FEATURE_MODAL_COPY,
  type FeatureKey,
} from "@/modules/features/registry";

export function FeatureLockedScreen({
  featureKey,
  showAdminControls = true,
}: {
  featureKey: FeatureKey;
  showAdminControls?: boolean;
}) {
  const def = getFeatureDefinition(featureKey);

  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="rounded-2xl border border-border bg-surface p-8 shadow-card sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <Badge variant="secondary">LOCKED MODULE</Badge>
        </div>

        <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
          {def
            ? `${def.categoryLabel} · ${def.displayName}`
            : "property25 Release Governance"}
        </p>

        <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
          {LOCKED_FEATURE_MODAL_COPY.title}
        </h2>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {LOCKED_FEATURE_MODAL_COPY.description}
        </p>

        {def ? (
          <div className="mt-6 rounded-xl border border-border bg-surface-muted/70 p-4 text-xs leading-5 text-muted-foreground">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                Module: {def.displayName}
              </span>
              <code className="rounded bg-surface px-2 py-0.5 font-mono text-[11px] text-slate-700">
                {def.featureKey}
              </code>
            </div>
            <p className="mt-1.5">{def.description}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-foreground">Readiness:</span>
              <span>{def.readiness}</span>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-xs leading-5 text-foreground">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <p>
            Direct route navigation and API endpoints for locked modules are
            restricted on the server until an authorized Super Admin verifies and
            enables the module.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {showAdminControls ? (
            <>
              <Link
                href="/admin/settings/features"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-brand-primary-hover"
              >
                <Settings2 className="h-4 w-4" aria-hidden="true" />
                Open Feature Management
              </Link>
              <Link
                href="/admin"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Admin Dashboard
              </Link>
            </>
          ) : (
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-brand-primary-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Public Marketplace
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
