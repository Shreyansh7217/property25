import Link from "next/link";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DeveloperNotFoundPage() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-section px-4 py-16">
      <div className="max-w-md space-y-4 rounded-xl border border-border bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Developer profile not found
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This developer profile may not be verified or currently published on Property25.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button asChild variant="primary" size="sm" className="rounded-[10px]">
            <Link href="/developers">Browse Verified Developers</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-[10px] border-border text-foreground"
          >
            <Link href="/projects">Explore New Projects</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
