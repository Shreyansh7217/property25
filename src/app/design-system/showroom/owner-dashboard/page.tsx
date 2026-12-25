import * as React from "react";
import { notFound } from "next/navigation";
import { OwnerDashboardPreviewClient } from "./owner-dashboard-preview-client";

export const dynamic = "force-dynamic";

export default function OwnerDashboardShowroomPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return (
    <React.Suspense fallback={null}>
      <OwnerDashboardPreviewClient />
    </React.Suspense>
  );
}
