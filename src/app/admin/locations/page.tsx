import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { LocationsConsole } from "@/components/admin/locations-console";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminLocationsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_locations");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="India location management" />;
    }
    throw error;
  }

  return <LocationsConsole />;
}
