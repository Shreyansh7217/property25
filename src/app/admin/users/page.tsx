import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminUsersConsole } from "@/components/admin/admin-users-console";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  try { assertPermission(await getCurrentActor(), "admin:view_users"); }
  catch (error) { if (error instanceof AuthorizationError) return <AdminAccessNotice area="User account management" />; throw error; }
  return (
    <AdminShell
      title="Users & Roles"
      eyebrow="Account Management"
      description="Search verified account records and review their current roles and status."
    >
      <AdminUsersConsole />
    </AdminShell>
  );
}
