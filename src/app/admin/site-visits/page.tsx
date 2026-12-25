import { redirect } from "next/navigation";
import { AdminCrmWorkspace } from "@/components/admin/admin-crm-workspace";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminCrmOverview } from "@/modules/crm/admin-service";

export const dynamic = "force-dynamic";

export default async function AdminSiteVisitsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/admin/sign-in?redirectTo=%2Fadmin%2Fsite-visits");
  }

  try {
    const overview = await listAdminCrmOverview(actor, { page: 1, pageSize: 25 });
    return (
      <AdminCrmWorkspace
        initialData={overview}
        initialTab="visits"
        activeSubnav="visits"
        title="Site Visit Operations & Verification"
        description="Monitor requested, confirmed, rescheduled, and completed site visits across all live listings."
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
