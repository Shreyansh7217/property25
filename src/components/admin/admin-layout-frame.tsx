"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AdminFrame } from "@/components/admin/admin-frame";

/** Sign-in and private previews are full pages of their own, without the admin sidebar. */
function isStandalonePage(pathname: string | null): boolean {
  return Boolean(
    pathname && (pathname === "/admin/sign-in" || /^\/admin\/.+\/preview$/.test(pathname))
  );
}

export function AdminLayoutFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isStandalonePage(pathname)) return <>{children}</>;
  return <AdminFrame>{children}</AdminFrame>;
}
