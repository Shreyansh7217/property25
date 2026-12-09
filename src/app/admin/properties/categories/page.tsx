import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { TaxonomyCategoriesConsole } from "@/components/admin/taxonomy-categories-console";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_taxonomy");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property taxonomy management" />;
    }
    throw error;
  }

  return <TaxonomyCategoriesConsole />;
}
