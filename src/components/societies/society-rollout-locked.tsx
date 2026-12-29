import Link from "next/link";
import { Lock } from "lucide-react";
import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";

export function AdminSocietyRolloutLockedScreen({
  title = "Housing Society Management",
}: {
  title?: string;
}) {
  return (
    <AdminShell
      title={title}
      eyebrow="Property Operations"
      description="This module is not open in the current release."
    >
      <AdminLockedModule
        testId="society-rollout-locked-screen"
        heading="Housing societies are not open yet"
        needs="It can be opened once its rollout is approved and switched on in the server settings."
        note="Society records cannot be viewed or changed here until then. Property listings are not affected."
        action={{ href: "/admin/properties", label: "Manage Properties" }}
      />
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
          Explore published properties, new residential projects, and locality intelligence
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
