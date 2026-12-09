import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminRentalsConsole } from "@/components/admin/admin-rentals-console";
import { AdminRentalsLockedScreen } from "@/components/admin/admin-rentals-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { RentalRolloutLockedError } from "@/modules/rentals/errors";
import { getSuperAdminRentalOperationsOverview } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export default async function AdminRentalsOverviewPage() {
  try {
    const overview = await getSuperAdminRentalOperationsOverview(
      await getCurrentActor()
    );
    return (
      <AdminRentalsConsole
        overview={JSON.parse(JSON.stringify(overview))}
        sectionTitle="Rental Management Operations"
      />
    );
  } catch (error) {
    if (error instanceof RentalRolloutLockedError) {
      return <AdminRentalsLockedScreen areaTitle="Rental Property Management" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Rental Property Management" />;
    }
    throw error;
  }
}
