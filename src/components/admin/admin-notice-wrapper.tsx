"use client";

import type { ReactNode } from "react";
import { useAdminFrame } from "@/components/admin/admin-frame-context";

/** Inside the admin layout the page already has its <main>; on its own the notice needs one. */
export function AdminNoticeWrapper({ children }: { children: ReactNode }) {
  if (useAdminFrame() !== null) {
    return <div className="py-6 text-p25-neutral-900">{children}</div>;
  }
  return (
    <main className="min-h-screen bg-ivory-50 px-5 py-16 text-p25-neutral-900">{children}</main>
  );
}
