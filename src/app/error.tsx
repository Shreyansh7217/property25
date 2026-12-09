"use client";

import * as React from "react";
import { ErrorState } from "@/components/ui/error-state";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="container flex min-h-[70vh] items-center justify-center py-16">
      <ErrorState
        title="We could not load this page right now"
        description="A temporary issue interrupted rendering this view. Please try again or return to the homepage."
        code={error.digest}
        onRetry={reset}
        retryLabel="Reload View"
        className="w-full max-w-lg"
      />
    </main>
  );
}

