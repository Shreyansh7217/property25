import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminUserDetail } from "@/components/admin/admin-user-detail";
import { Button } from "@/components/ui/button";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { getAdminUser } from "@/modules/admin/users-service";
import { AuthServiceError } from "@/modules/auth/auth-errors";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentActor();
  try { assertPermission(actor, "admin:view_users"); }
  catch (error) { if (error instanceof AuthorizationError) return <AdminAccessNotice area="User account management" />; throw error; }
  const { id } = await params;
  let user;
  try { user = await getAdminUser(actor, id); }
  catch (error) { if (error instanceof AuthServiceError && error.code === "USER_NOT_FOUND") notFound(); throw error; }

  return (
    <AdminShell
      title={user.fullName}
      eyebrow="User Account Record"
      description="Inspect identity verification status, business review history, active sessions, and RBAC assignments."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/users">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Users</span>
          </Link>
        </Button>
      }
    >
      <AdminUserDetail
        user={user}
        canManageRoles={hasPermission(actor, "admin:manage_roles")}
        canManageStatus={hasPermission(actor, "admin:suspend_users")}
        isSelf={actor.userId === user.id}
      />
    </AdminShell>
  );
}
