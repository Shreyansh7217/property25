"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LocalityPageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-section px-4 py-16">
      <div className="max-w-md space-y-4 rounded-2xl border border-border bg-surface p-6 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-foreground">
          Unable to load locality intelligence
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          A temporary connection issue interrupted loading this neighborhood page.
          Please retry or browse verified Indian cities.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button type="button" variant="accent" size="sm" onClick={reset} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/cities">Explore Cities</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
