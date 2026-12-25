import * as React from "react";
import { notFound } from "next/navigation";
import { OwnerDashboardFinalPreviewClient } from "./owner-dashboard-final-preview-client";

export const dynamic = "force-dynamic";

export default function OwnerDashboardFinalShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return (
    <React.Suspense fallback={null}>
      <OwnerDashboardFinalPreviewClient />
    </React.Suspense>
  );
}
