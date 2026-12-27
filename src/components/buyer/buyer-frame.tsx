"use client";

import * as React from "react";
import { BrowserHistoryGuard } from "@/components/buyer/browser-history-guard";
import { BuyerDashboardShell, type BuyerDashboardShellProps } from "@/components/buyer/buyer-shell";
import { CompareProvider } from "@/components/compare/compare-context";
import { FloatingCompareTray } from "@/components/compare/floating-compare-tray";
import { PropertyMediaAccessProvider } from "@/components/property/property-media-access";
import { SavedPropertiesProvider } from "@/components/property/saved-properties-context";
import { LazyToaster } from "@/components/ui/lazy-toaster";

export interface BuyerFrameProps extends BuyerDashboardShellProps {
  accountKey: string;
  canSeePhotos: boolean;
  savedIds: string[];
}

export function BuyerFrame({ accountKey, canSeePhotos, savedIds, children, ...shell }: BuyerFrameProps) {
  return (
    <CompareProvider>
      <BrowserHistoryGuard accountKey={accountKey} />
      <PropertyMediaAccessProvider access={canSeePhotos ? "full" : "phone"}>
        <SavedPropertiesProvider mode="account" initialIds={savedIds}>
          <BuyerDashboardShell {...shell}>{children}</BuyerDashboardShell>
          <FloatingCompareTray aboveBottomNav />
          <LazyToaster viewportClassName="bottom-20 lg:bottom-4" />
        </SavedPropertiesProvider>
      </PropertyMediaAccessProvider>
    </CompareProvider>
  );
}
