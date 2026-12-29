"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/admin-enterprise-primitives";
import { AdminFrame } from "@/components/admin/admin-frame";
import { useAdminFrame } from "@/components/admin/admin-frame-context";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { resolveFeatureKeyForAdminPath } from "@/modules/features/registry";

// The server cannot run layout effects, and React warns when asked to.
const useBrowserLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

export interface AdminShellProps {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: React.ReactNode;
  hidePageHeader?: boolean;
  children: React.ReactNode;
}

/**
 * Page heading and body for an admin screen. The sidebar and top bar come from the admin
 * layout, so they stay in place between pages. Used on its own it draws them itself.
 */
export function AdminShell(props: AdminShellProps) {
  const frame = useAdminFrame();
  if (frame) return <AdminShellContent {...props} />;
  return (
    <AdminFrame title={props.title} eyebrow={props.eyebrow}>
      <AdminShellContent {...props} />
    </AdminFrame>
  );
}

function AdminShellContent({
  title,
  eyebrow = "Platform Administration",
  description,
  actions,
  hidePageHeader = false,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const frame = useAdminFrame();
  const setPageMeta = frame?.setPageMeta;

  useBrowserLayoutEffect(() => {
    setPageMeta?.({ title, eyebrow });
  }, [setPageMeta, title, eyebrow]);

  const routeFeatureKey = isPublicLaunchMode() ? resolveFeatureKeyForAdminPath(pathname) : null;
  if (routeFeatureKey && frame && !frame.activeFeatureKeys.has(routeFeatureKey)) {
    return <FeatureLockedScreen featureKey={routeFeatureKey} />;
  }

  return (
    <div className="space-y-6">
      {!hidePageHeader ? (
        <AdminPageHeader
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={actions}
        />
      ) : null}
      {children}
    </div>
  );
}
