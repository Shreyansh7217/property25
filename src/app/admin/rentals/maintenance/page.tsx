import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminRentalsConsole } from "@/components/admin/admin-rentals-console";
import { AdminRentalsLockedScreen } from "@/components/admin/admin-rentals-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { RentalRolloutLockedError } from "@/modules/rentals/errors";
import { getSuperAdminRentalOperationsOverview } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export default async function AdminRentalsMaintenancePage() {
  try {
    const overview = await getSuperAdminRentalOperationsOverview(
      await getCurrentActor()
    );
    return (
      <AdminRentalsConsole
        overview={JSON.parse(JSON.stringify(overview))}
        sectionTitle="Maintenance Operations Oversight"
      />
    );
  } catch (error) {
    if (error instanceof RentalRolloutLockedError) {
      return <AdminRentalsLockedScreen areaTitle="Maintenance Operations Oversight" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Maintenance Operations Oversight" />;
    }
    throw error;
  }
}
