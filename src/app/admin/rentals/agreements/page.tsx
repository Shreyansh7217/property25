import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminRentalsConsole } from "@/components/admin/admin-rentals-console";
import { AdminRentalsLockedScreen } from "@/components/admin/admin-rentals-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { RentalRolloutLockedError } from "@/modules/rentals/errors";
import { getSuperAdminRentalOperationsOverview } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export default async function AdminRentalsAgreementsPage() {
  try {
    const overview = await getSuperAdminRentalOperationsOverview(
      await getCurrentActor()
    );
    return (
      <AdminRentalsConsole
        overview={JSON.parse(JSON.stringify(overview))}
        sectionTitle="Rent Agreements Governance"
      />
    );
  } catch (error) {
    if (error instanceof RentalRolloutLockedError) {
      return <AdminRentalsLockedScreen areaTitle="Rent Agreements Governance" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Rent Agreements Governance" />;
    }
    throw error;
  }
}
