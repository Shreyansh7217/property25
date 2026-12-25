"use client";

import * as React from "react";
import { completeNavigationProgress } from "@/components/loading/navigation-progress";
import { LoadingErrorState } from "@/components/loading/loading-primitives";

export default function PropertyDetailErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    completeNavigationProgress();
  }, []);

  return (
    <LoadingErrorState
      title="Unable to load this property listing"
      description="This listing could not be loaded right now. Please retry or browse active properties."
      code={error.digest}
      onRetry={reset}
      retryLabel="Reload Listing"
      secondaryHref="/properties"
      secondaryLabel="Browse Properties"
    />
  );
}
