import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { LISTING_STATUS_VALUES } from "@/validations/property-admin";

export const dynamic = "force-dynamic";

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  try {
    assertPermission(await getCurrentActor(), "property:moderate");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property listing inventory & moderation" />;
    }
    throw error;
  }

  const sp = await searchParams;
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const validStatuses = new Set<string>(["ALL", ...LISTING_STATUS_VALUES]);
  const initialStatus =
    rawStatus && validStatuses.has(rawStatus.toUpperCase())
      ? rawStatus.toUpperCase()
      : "ALL";

  return <AdminPropertiesConsole initialStatus={initialStatus} />;
}
