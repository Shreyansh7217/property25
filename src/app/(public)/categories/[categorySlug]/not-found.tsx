import Link from "next/link";
import { ArrowLeft, Layers, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CategoryNotFoundPage() {
  return (
    <div className="min-h-[68vh] bg-section px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-xl border border-border bg-surface p-8 text-center shadow-card sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
          <Layers className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
          Category Unavailable
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Property category not found
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          This property category does not exist or is currently inactive. Browse supported categories or search active listings across India.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            variant="primary"
            size="default"
            className="gap-2 rounded-[10px]"
          >
            <Link href="/categories">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Browse Categories</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="default"
            className="gap-2 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
          >
            <Link href="/properties">
              <Search className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              <span>Search All Properties</span>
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
