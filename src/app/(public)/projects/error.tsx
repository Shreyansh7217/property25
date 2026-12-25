"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProjectsDirectoryError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-section px-4 py-16">
      <div className="max-w-md space-y-4 rounded-xl border border-border bg-surface p-7 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-warm text-primary">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-foreground">
          Unable to load New Projects right now
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A temporary connection issue interrupted the project directory. Please retry or browse active property listings.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={reset}
            className="gap-1.5 rounded-[10px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-[10px] border-border text-foreground"
          >
            <Link href="/properties">Browse Properties</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
