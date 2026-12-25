import * as React from "react";
import { notFound } from "next/navigation";
import { SuperAdminPlatformOpsPreviewClient } from "./super-admin-platform-ops-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminPlatformOpsShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-sm">
          Loading Property25 CMS, Support, Communications &amp; Analytics Preview...
        </div>
      }
    >
      <SuperAdminPlatformOpsPreviewClient />
    </React.Suspense>
  );
}
