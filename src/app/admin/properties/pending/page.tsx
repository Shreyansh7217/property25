import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminPendingApprovalsConsole } from "@/components/admin/admin-pending-approvals-console";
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
      title="Pending Approvals"
      eyebrow="Property Operations"
      description="Check submitted listings and approve them, ask for changes or reject them."
    >
      <AdminPendingApprovalsConsole />
    </AdminShell>
  );
}
