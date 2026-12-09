"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function SearchRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container py-12">
      <ErrorState
        title="Unable to load search results"
        description={
          error.message ||
          "An unexpected error occurred while loading marketplace search results."
        }
        code={error.digest}
        onRetry={reset}
        retryLabel="Retry Search"
        className="mx-auto max-w-xl"
      />
      <div className="mt-6 flex justify-center">
        <Button asChild variant="outline" size="sm">
          <Link href="/">Return to Homepage</Link>
        </Button>
      </div>
    </div>
  );
}
