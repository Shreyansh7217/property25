import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminPendingPropertiesPage() {
  try {
    assertPermission(await getCurrentActor(), "moderation:review_queue");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Pending Property Approvals" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Pending Property Approvals"
      eyebrow="Property Taxonomy & Inventory"
      description="Inspect submitted residential, commercial, PG, and plot listings awaiting moderation approval, change requests, or rejection."
    >
      <AdminPropertiesConsole initialStatus="PENDING_MODERATION" />
    </AdminShell>
  );
}
