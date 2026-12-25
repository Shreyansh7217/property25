import * as React from "react";
import { notFound } from "next/navigation";
import { SuperAdminPropertiesPreviewClient } from "./super-admin-properties-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminPropertiesShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <React.Suspense fallback={<div className="p-8 text-sm">Loading Property25 Property Control Preview...</div>}>
      <SuperAdminPropertiesPreviewClient />
    </React.Suspense>
  );
}
