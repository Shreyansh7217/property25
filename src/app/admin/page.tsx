import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminExecutiveDashboard } from "@/components/admin/admin-executive-dashboard";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { getAdminExecutiveOverview } from "@/modules/admin/executive-overview-service";

export const dynamic = "force-dynamic";

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams?: Promise<{ range?: string }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="The Super Admin Executive Dashboard" />;
    }
    throw error;
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const overview = await getAdminExecutiveOverview(
    actor,
    resolvedSearchParams?.range
  );

  return (
    <AdminShell
      title="Executive Dashboard"
      eyebrow="Platform Overview"
      description="Monitor marketplace activity, moderation queues, verified commercial performance, and platform operations across Property25."
      hidePageHeader
    >
      <AdminExecutiveDashboard overview={overview} />
    </AdminShell>
  );
}
