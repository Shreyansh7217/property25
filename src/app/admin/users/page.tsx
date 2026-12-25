import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminUsersConsole } from "@/components/admin/admin-users-console";
import { hasPermission } from "@/lib/auth/rbac";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: Promise<{
    role?: string;
    status?: string;
    verificationStatus?: string;
    query?: string;
  }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:view_users");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="User account management" />;
    }
    throw error;
  }

  const sp = searchParams ? await searchParams : {};

  return (
    <AdminShell
      title="People & User Management"
      eyebrow="People Management"
      description="Inspect registered buyers, tenants, owners, brokers, builders, and staff accounts with server-enforced RBAC and audit traceability."
    >
      <AdminUsersConsole
        initialRole={sp.role ?? ""}
        initialStatus={sp.status ?? ""}
        initialVerificationStatus={sp.verificationStatus ?? ""}
        initialQuery={sp.query ?? ""}
        canManageStatus={hasPermission(actor, "admin:suspend_users")}
      />
    </AdminShell>
  );
}
