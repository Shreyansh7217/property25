import Link from "next/link";
import { ArrowLeft, Building2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PropertyNotFoundPage() {
  return (
    <div className="min-h-[68vh] bg-warm/30 px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-border bg-surface p-8 text-center shadow-card sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-warm/70 text-slate-blue-700">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
          Listing Unavailable
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Property not found
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          This listing may have been sold, rented, unpublished by the advertiser, or moved to a
          new address. Explore verified active listings across India instead.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            size="default"
            className="gap-2 bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <Link href="/properties">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Back to Search</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="default"
            className="gap-2 border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/60"
          >
            <Link href="/">
              <ArrowLeft className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              <span>Return to Homepage</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
