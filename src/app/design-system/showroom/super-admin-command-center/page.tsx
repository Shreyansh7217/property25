import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SuperAdminCommandCenterPreviewClient } from "./super-admin-command-center-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminCommandCenterShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-blue-700">Loading Command Center showroom...</div>}>
      <SuperAdminCommandCenterPreviewClient />
    </Suspense>
  );
}
