"use client";

import * as React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-900 antialiased">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 flex justify-center">
            <BrandLogo variant="header" />
          </div>
          <h1 className="mt-2 text-xl font-bold text-slate-900">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            An unexpected issue occurred while loading property25. Please try again or return to the homepage.
          </p>
          {error.digest ? (
            <p className="mt-2 font-mono text-xs text-slate-400">
              Reference: {error.digest}
            </p>
          ) : null}
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Go Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
