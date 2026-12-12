import Link from "next/link";
import { ArrowLeft, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CityNotFoundPage() {
  return (
    <div className="min-h-[68vh] bg-section px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-border bg-surface p-8 text-center shadow-subtle sm:p-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-section text-accent">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Location Unavailable
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          City not found
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          This city is not currently listed in our active directory or the link may have changed.
          Browse our supported Indian cities or open full property search.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="accent" size="default" className="gap-2">
            <Link href="/cities">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Explore Supported Cities</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="default" className="gap-2">
            <Link href="/properties">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search All Properties</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="default" className="gap-1.5">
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
