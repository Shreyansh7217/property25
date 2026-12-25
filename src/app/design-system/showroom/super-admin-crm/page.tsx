import * as React from "react";
import { notFound } from "next/navigation";
import { SuperAdminCrmPreviewClient } from "./super-admin-crm-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminCrmShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <React.Suspense fallback={<div className="p-8 text-sm">Loading Property25 Central CRM Preview...</div>}>
      <SuperAdminCrmPreviewClient />
    </React.Suspense>
  );
}
