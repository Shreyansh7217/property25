import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";
import { CmsConsole } from "@/components/admin/cms-console";

export const dynamic = "force-dynamic";

export default async function CmsAdminPage() {
  try { assertPermission(await getCurrentActor(), "admin:manage_cms_content"); }
  catch (error) {
    if (error instanceof AuthorizationError) return <AdminAccessNotice area="Content management" />;
    throw error;
  }
  return <CmsConsole />;
}
