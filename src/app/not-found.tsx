import Link from "next/link";
import { Home, Search } from "lucide-react";
import { BrandSymbol } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { BRAND_NAME } from "@/lib/constants/brand";

export default function NotFound() {
  return (
    <main className="flex min-h-[75vh] flex-col items-center justify-center px-4 py-16 text-center">
      <BrandSymbol framed className="h-14 w-14 shadow-subtle" />

      <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-accent">
        404 • {BRAND_NAME}
      </p>

      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        This page could not be found
      </h1>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        The address you requested does not exist or is no longer available on {BRAND_NAME}.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button asChild variant="default">
          <Link href="/">
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Return to Homepage</span>
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/properties">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Browse Properties</span>
          </Link>
        </Button>
      </div>
    </main>
  );
}
