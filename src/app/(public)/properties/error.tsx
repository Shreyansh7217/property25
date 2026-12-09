"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function PropertiesRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container py-12">
      <ErrorState
        title="Unable to load property discovery results"
        description={
          error.message ||
          "An unexpected error occurred while querying active property filters."
        }
        code={error.digest}
        onRetry={reset}
        retryLabel="Retry Discovery"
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
