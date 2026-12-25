import * as React from "react";
import { notFound } from "next/navigation";
import { SuperAdminMonetizationPreviewClient } from "./super-admin-monetization-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminMonetizationShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <React.Suspense
      fallback={<div className="p-8 text-sm">Loading Property25 Monetization Control Preview...</div>}
    >
      <SuperAdminMonetizationPreviewClient />
    </React.Suspense>
  );
}
