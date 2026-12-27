import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Default-Deny Server-Rendered Locked View for BE-09 Monetization, Billing & Advertisement
 * Admin Routes (Phases 01, 42–45, 59).
 */
export function AdminMonetizationLockedScreen({
  areaTitle = "Monetization & Billing",
}: {
  areaTitle?: string;
  /** Registry key of the locked module, kept for callers; the screen does not show it. */
  featureKey?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Finance"
      description="This module is not open in the current release."
    >
      <AdminLockedModule
        testId="monetization-rollout-locked-screen"
        heading={`${areaTitle} is not open yet`}
        needs="It can be opened after payment gateway credentials, approved prices and the legal and GST review are in place."
        note="No live payments, subscriptions or ads run from this module while it is locked. Its status is in Feature Management."
        action={{
          href: "/admin/settings/features",
          label: "View Feature Management",
        }}
      />
    </AdminShell>
  );
}
