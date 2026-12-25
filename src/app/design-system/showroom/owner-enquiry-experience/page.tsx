import * as React from "react";
import { notFound } from "next/navigation";
import { OwnerEnquiryPreviewClient } from "./owner-enquiry-preview-client";

export const dynamic = "force-dynamic";

export default function OwnerEnquiryExperienceShowroomPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-sm text-muted-foreground">
          Loading Owner Enquiry Experience preview...
        </div>
      }
    >
      <OwnerEnquiryPreviewClient />
    </React.Suspense>
  );
}
