"use client";

import * as React from "react";
import { AdminPanelIcon } from "@/components/admin/admin-panel-icon";
import { FeatureComingSoonDialog } from "@/components/shared/feature-coming-soon-dialog";
import {
  ADMIN_COMING_SOON_MESSAGE,
  getSuperAdminCategoryById,
  type AdminPanelDefinition,
} from "@/lib/admin/super-admin-feature-registry";

export interface AdminComingSoonDialogProps {
  panel: AdminPanelDefinition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExploreAll?: () => void;
  restoreFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Single reusable Coming Soon modal for all planned / partial Super Admin
 * Command Center capabilities. Reuses the shared `FeatureComingSoonDialog`
 * architecture (Burgundy Prime #6B0F29, Slate Blue #2F4A64, Soft Gray #D5D9DD,
 * Ivory Creme #F8F4EA, Deep Slate #1E2936).
 *
 * Guarantees zero network requests, zero route mutations, zero fake waitlists,
 * and zero invented release dates.
 */
export function AdminComingSoonDialog({
  panel,
  open,
  onOpenChange,
  onExploreAll,
  restoreFocusRef,
}: AdminComingSoonDialogProps) {
  const category = panel ? getSuperAdminCategoryById(panel.category) : undefined;

  return (
    <FeatureComingSoonDialog
      open={open && Boolean(panel)}
      onOpenChange={onOpenChange}
      themeClassName="property25-admin-portal"
      shellClassName="property25-admin-dialog"
      testId="admin-coming-soon-dialog"
      featureName={panel?.name ?? ""}
      categoryLabel={
        category ? `${String(category.number).padStart(2, "0")} · ${category.name}` : undefined
      }
      description={panel?.description ?? ""}
      plannedCapabilities={panel?.plannedCapabilities ?? []}
      icon={panel ? <AdminPanelIcon name={panel.icon} className="h-7 w-7" /> : null}
      isPartial={panel?.status === "PARTIAL"}
      existingCapabilitiesSummary={panel?.existingCapabilitiesSummary}
      existingRoute={panel?.existingRoute}
      existingRouteLabel={panel?.existingRouteLabel}
      supportingMessage={ADMIN_COMING_SOON_MESSAGE}
      primaryButtonLabel="Got it"
      onExploreAll={onExploreAll}
      exploreAllLabel="Explore Command Center Registry"
      restoreFocusRef={restoreFocusRef}
    />
  );
}
