import * as React from "react";
import { notFound } from "next/navigation";
import { OwnerPropertyMgmtPreviewClient } from "./owner-property-mgmt-preview-client";

export const dynamic = "force-dynamic";

export default function OwnerPropertyMgmtShowroomPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return (
    <React.Suspense fallback={null}>
      <OwnerPropertyMgmtPreviewClient />
    </React.Suspense>
  );
}
