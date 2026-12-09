import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminHomeLoansApplicationsConsole } from "@/components/admin/admin-home-loans-console";
import { AdminHomeLoansLockedScreen } from "@/components/admin/admin-home-loans-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminLoanApplications } from "@/modules/home-loans/application-service";
import { HomeLoanRolloutLockedError } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export default async function AdminHomeLoansApplicationsPage() {
  try {
    const applications = await listAdminLoanApplications(await getCurrentActor());
    return (
      <AdminHomeLoansApplicationsConsole
        initialApplications={JSON.parse(JSON.stringify(applications))}
      />
    );
  } catch (error) {
    if (error instanceof HomeLoanRolloutLockedError) {
      return <AdminHomeLoansLockedScreen areaTitle="Home Loan Applications Queue" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Home Loan Applications Queue" />;
    }
    throw error;
  }
}
