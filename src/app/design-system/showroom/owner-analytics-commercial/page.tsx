import * as React from "react";
import { notFound } from "next/navigation";
import { OwnerAnalyticsCommercialPreviewClient } from "./owner-analytics-commercial-preview-client";

export const dynamic = "force-dynamic";

export default function OwnerAnalyticsCommercialShowroomPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-sm text-muted-foreground">
          Loading Owner Analytics &amp; Commercial preview...
        </div>
      }
    >
      <OwnerAnalyticsCommercialPreviewClient />
    </React.Suspense>
  );
}
