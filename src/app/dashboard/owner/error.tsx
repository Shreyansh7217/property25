"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, LayoutDashboard, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OwnerDashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <div
        role="alert"
        className="rounded-2xl border border-destructive/25 bg-surface p-6 text-center shadow-subtle sm:p-8"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-foreground sm:text-2xl">
          Unable to load this owner workspace view
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          A temporary error interrupted loading your owner dashboard data. Your saved
          properties and account settings remain safe.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button
            type="button"
            onClick={reset}
            className="h-11 gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 gap-2 rounded-xl border-border bg-surface px-5 text-sm font-semibold"
          >
            <Link href="/dashboard/owner">
              <LayoutDashboard className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              <span>Return to Owner Overview</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
