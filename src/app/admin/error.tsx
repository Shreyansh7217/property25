"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function AdminErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container flex min-h-[70vh] flex-col items-center justify-center gap-4 py-16">
      <ErrorState
        title="Admin console view could not be loaded"
        description="An unexpected error occurred while loading this administration module. Retry or return to the Admin Workspace."
        code={error.digest}
        onRetry={reset}
        retryLabel="Retry Module"
        className="w-full max-w-lg"
      />
      <Button asChild variant="outline" size="sm">
        <Link href="/admin">Back to Admin Workspace</Link>
      </Button>
    </div>
  );
}
