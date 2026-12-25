import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SuperAdminPeoplePreviewClient } from "./super-admin-people-preview-client";

export const dynamic = "force-dynamic";

export default function SuperAdminPeopleShowroomPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-blue-700">Loading People Management showroom...</div>}>
      <SuperAdminPeoplePreviewClient />
    </Suspense>
  );
}
