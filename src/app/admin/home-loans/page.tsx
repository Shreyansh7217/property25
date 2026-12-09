import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminHomeLoansOverview } from "@/components/admin/admin-home-loans-console";
import { AdminHomeLoansLockedScreen } from "@/components/admin/admin-home-loans-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getHomeLoansOperationalReport } from "@/modules/home-loans/application-service";
import { HomeLoanRolloutLockedError } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export default async function AdminHomeLoansPage() {
  try {
    const report = await getHomeLoansOperationalReport(await getCurrentActor());
    return <AdminHomeLoansOverview report={JSON.parse(JSON.stringify(report))} />;
  } catch (error) {
    if (error instanceof HomeLoanRolloutLockedError) {
      return <AdminHomeLoansLockedScreen areaTitle="Home Loans & Banking Overview" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Home Loans & Banking Overview" />;
    }
    throw error;
  }
}
