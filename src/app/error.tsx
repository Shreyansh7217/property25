"use client";

import * as React from "react";
import Link from "next/link";
import { Home, HelpCircle } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/constants/brand";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="property25-theme flex min-h-screen flex-col bg-section text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandIdentity
            href="/"
            variant="header"
            siteName={BRAND_NAME}
            subtitle={BRAND_TAGLINE}
            className="max-[419px]:[&_.brand-tagline]:hidden"
          />
          <Link
            href="/contact"
            className="shrink-0 whitespace-nowrap rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            Contact Support
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full max-w-lg space-y-5">
          <ErrorState
            title="We could not load this page right now"
            description="A temporary issue interrupted rendering this view. Please try reloading or return to the homepage."
            code={error.digest}
            onRetry={reset}
            retryLabel="Reload View"
            className="w-full rounded-2xl bg-surface shadow-card"
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="primary">
              <Link href="/">
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return to Homepage</span>
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/help">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span>Visit Help Center</span>
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
