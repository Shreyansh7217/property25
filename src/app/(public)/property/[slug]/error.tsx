"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function PropertyDetailErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container flex min-h-[65vh] flex-col items-center justify-center gap-4 py-16">
      <ErrorState
        title="Unable to load this property listing"
        description="This listing could not be loaded right now. Please retry or browse active properties."
        code={error.digest}
        onRetry={reset}
        retryLabel="Reload Listing"
        className="w-full max-w-lg"
      />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href="/properties">Browse Properties</Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">Return Home</Link>
        </Button>
      </div>
    </div>
  );
}
