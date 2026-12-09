import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminMarketIntelligenceConsole } from "@/components/admin/admin-market-intelligence-console";
import { AdminMarketIntelligenceLockedScreen } from "@/components/admin/admin-market-intelligence-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { MarketIntelligenceRolloutLockedError } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceAdminAccess } from "@/modules/market-intelligence/rollout-gate";
import { getSuperAdminBusinessIntelligenceReport } from "@/modules/market-intelligence/snapshot-and-trends-service";

export const dynamic = "force-dynamic";

export default async function AdminMarketIntelligencePage() {
  try {
    const actor = await getCurrentActor();
    assertMarketIntelligenceAdminAccess(
      actor,
      "Business Intelligence & Market Analytics"
    );
    const report = await getSuperAdminBusinessIntelligenceReport();
    return (
      <AdminMarketIntelligenceConsole
        initialReport={JSON.parse(JSON.stringify(report))}
      />
    );
  } catch (error) {
    if (error instanceof MarketIntelligenceRolloutLockedError) {
      return (
        <AdminMarketIntelligenceLockedScreen areaTitle="Business Intelligence & Market Analytics" />
      );
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Business Intelligence & Market Analytics" />;
    }
    throw error;
  }
}
