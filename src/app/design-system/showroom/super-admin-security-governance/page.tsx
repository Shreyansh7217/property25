import * as React from "react";
import { notFound } from "next/navigation";
import { SuperAdminSecurityGovernancePreviewClient } from "./super-admin-security-governance-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminSecurityGovernanceShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-sm">
          Loading Property25 Security Center &amp; Platform Governance Preview...
        </div>
      }
    >
      <SuperAdminSecurityGovernancePreviewClient />
    </React.Suspense>
  );
}
