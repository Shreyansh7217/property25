"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function DashboardErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4 py-12">
      <ErrorState
        title="Workspace section temporarily unavailable"
        description={
          error.message ||
          "We could not load this dashboard view. Retry the request or return to your account overview."
        }
        code={error.digest}
        onRetry={reset}
        retryLabel="Retry View"
        className="w-full max-w-lg"
      />
      <Button asChild variant="outline" size="sm">
        <Link href="/dashboard">Return to Dashboard Overview</Link>
      </Button>
    </div>
  );
}
