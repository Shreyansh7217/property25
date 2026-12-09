import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AdminSocietyRolloutLockedScreen({
  title = "Housing Society Management",
  detail = "Direct route access and mutation APIs under /api/admin/societies/* and /api/societies/* remain blocked server-side under property25's default-deny governance until explicitly approved.",
}: {
  title?: string;
  detail?: string;
}) {
  return (
    <AdminShell
      title={title}
      eyebrow="Release Governance"
      description="Module implemented behind property25's default-deny rollout boundary."
    >
      <div
        data-testid="society-rollout-locked-screen"
        className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-section text-primary">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <Badge variant="outline" className="bg-section text-[11px] font-bold uppercase tracking-wider">
            Feature Locked
          </Badge>
        </div>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
          property25 Release Governance · {title}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-primary">
          Feature Locked — Rollout Approval Required
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The backend domain model, non-destructive property matching engine, Super Admin CRUD console,
          and public discovery views for {title} are implemented and verified, but remain intentionally
          locked under default-deny governance until explicitly activated.
        </p>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>{detail}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href="/admin">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Admin Dashboard</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/properties">Manage Properties</Link>
          </Button>
        </div>
      </div>
    </AdminShell>
  );
}

export function PublicSocietyRolloutLockedScreen() {
  return (
    <div
      data-testid="public-society-locked-screen"
      className="mx-auto max-w-2xl px-4 py-16 sm:py-24"
    >
      <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-subtle">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-section text-accent">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-primary">
          Housing Society Directory Is Not Yet Publicly Enabled
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Explore verified published properties, new residential projects, and locality intelligence
          across India while community profiles await official data onboarding and rollout approval.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild variant="accent" size="sm">
            <Link href="/properties">Explore Properties</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/projects">Browse Projects</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
