import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminHomeLoansPartnersConsole } from "@/components/admin/admin-home-loans-console";
import { AdminHomeLoansLockedScreen } from "@/components/admin/admin-home-loans-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminLendingPartners } from "@/modules/home-loans/catalog-service";
import { HomeLoanRolloutLockedError } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export default async function AdminHomeLoansPartnersPage() {
  try {
    const partners = await listAdminLendingPartners(await getCurrentActor());
    return (
      <AdminHomeLoansPartnersConsole
        initialPartners={JSON.parse(JSON.stringify(partners))}
      />
    );
  } catch (error) {
    if (error instanceof HomeLoanRolloutLockedError) {
      return <AdminHomeLoansLockedScreen areaTitle="Lending Partners Registry" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Lending Partners Registry" />;
    }
    throw error;
  }
}
