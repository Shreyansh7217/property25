import { BarChart3 } from "lucide-react";
import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
} from "@/components/admin/platform-ops-primitives";

/**
 * Default-Deny Server-Rendered Locked View for BE-11 Super Admin Business Intelligence
 * & Advanced Market Analytics (`/admin/analytics/market-intelligence`).
 */
export function AdminMarketIntelligenceLockedScreen({
  areaTitle = "Business Intelligence & Market Analytics",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Analytics"
      description="This module is not open in the current release."
    >
      <div className="space-y-6">
        <AdminCommsSupportSubnav active="analytics" />

        <AdminLockedModule
          testId="market-intelligence-locked-screen"
          heading={`${areaTitle} is not open yet`}
          needs="It can be opened once there are enough listings and authorised sale records to give reliable numbers."
          note="Public city and locality pages, locality comparison and the calculators keep working."
          action={{
            href: "/resources/rental-yield-calculator",
            label: "Open Rental Yield Calculator",
            icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
          }}
        />

        <LockedPlatformOpsCapabilitiesCard domain="analytics" />
      </div>
    </AdminShell>
  );
}
