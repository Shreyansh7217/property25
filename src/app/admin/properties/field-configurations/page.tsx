import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { FieldConfigurationsConsole } from "@/components/admin/field-configurations-console";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminFieldConfigurationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_taxonomy");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Dynamic property field configuration" />;
    }
    throw error;
  }

  const params = await searchParams;
  const rawTypeId = Array.isArray(params.typeId) ? params.typeId[0] : params.typeId;

  return <FieldConfigurationsConsole initialTypeId={rawTypeId} />;
}
