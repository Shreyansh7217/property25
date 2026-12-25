"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, LayoutDashboard, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      data-testid="admin-error-boundary"
      className="flex min-h-[70vh] items-center justify-center bg-ivory-50/40 px-4 py-16"
    >
      <div className="w-full max-w-lg rounded-2xl border border-p25-neutral-200 bg-surface p-7 shadow-elevated">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
          Super Admin Command Center
        </p>
        <h1 className="mt-1 font-display text-xl font-bold text-p25-neutral-900">
          This administrative view could not be loaded
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-blue-700">
          An unexpected issue interrupted loading this Super Admin module. Your account session and platform data remain unaffected. Retry loading or return to the Executive Dashboard.
        </p>
        {error.digest ? (
          <p className="mt-3 inline-flex rounded-md border border-p25-neutral-200 bg-ivory-50 px-2.5 py-1 font-mono text-[11px] text-slate-blue-700">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={reset}
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry Module</span>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin">
              <LayoutDashboard className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Return to Executive Dashboard</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
