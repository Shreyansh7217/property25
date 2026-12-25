import Link from "next/link";
import { ArrowLeft, Building2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProjectNotFoundPage() {
  return (
    <div className="min-h-[68vh] bg-section px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-xl border border-border bg-surface p-8 text-center shadow-card sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
          Project Unavailable
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Project not found
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          This residential development is not currently published or the link may have moved. Browse verified active projects or search available properties across India.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            variant="primary"
            size="default"
            className="gap-2 rounded-[10px]"
          >
            <Link href="/projects">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Browse New Projects</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="default"
            className="gap-2 rounded-[10px] border-border text-foreground"
          >
            <Link href="/properties">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search Properties</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="default"
            className="gap-1.5 rounded-[10px] text-foreground"
          >
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Home</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
