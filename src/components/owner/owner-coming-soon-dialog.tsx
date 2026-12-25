"use client";

import * as React from "react";
import { OwnerFeatureIcon } from "@/components/owner/owner-feature-icon";
import { FeatureComingSoonDialog } from "@/components/shared/feature-coming-soon-dialog";
import {
  getOwnerFutureCategoryMeta,
  OWNER_UPCOMING_SUPPORTING_MESSAGE,
  type OwnerFutureFeatureDefinition,
} from "@/lib/owner/owner-feature-registry";

export interface OwnerComingSoonDialogProps {
  feature: OwnerFutureFeatureDefinition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExploreAll?: () => void;
  restoreFocusRef?: React.RefObject<HTMLElement | null>;
}

export function OwnerComingSoonDialog({
  feature,
  open,
  onOpenChange,
  onExploreAll,
  restoreFocusRef,
}: OwnerComingSoonDialogProps) {
  const category = feature ? getOwnerFutureCategoryMeta(feature.category) : null;

  return (
    <FeatureComingSoonDialog
      open={open && Boolean(feature)}
      onOpenChange={onOpenChange}
      shellClassName="property25-owner-shell"
      testId="owner-coming-soon-dialog"
      featureName={feature?.name ?? ""}
      categoryLabel={category?.name}
      description={feature?.description ?? ""}
      plannedCapabilities={feature?.plannedCapabilities ?? []}
      icon={
        feature ? (
          <OwnerFeatureIcon name={feature.icon} className="h-7 w-7" />
        ) : null
      }
      isPartial={feature?.status === "partial"}
      existingCapabilitiesSummary={feature?.existingCapabilitiesSummary}
      existingRoute={feature?.existingRoute}
      existingRouteLabel={feature?.existingRouteLabel}
      supportingMessage={OWNER_UPCOMING_SUPPORTING_MESSAGE}
      primaryButtonLabel="Got it"
      onExploreAll={onExploreAll}
      exploreAllLabel="Browse all upcoming tools"
      restoreFocusRef={restoreFocusRef}
    />
  );
}
