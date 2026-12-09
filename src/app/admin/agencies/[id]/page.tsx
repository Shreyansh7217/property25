import { notFound } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminAgencyDetailInspector } from "@/components/admin/admin-agency-detail-inspector";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { getAdminAgencyDetail } from "@/modules/broker/admin-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminAgencyDetailPage({ params }: PageProps) {
  const { id } = await params;
  const actor = await getCurrentActor();

  try {
    assertPermission(actor, "admin:view_users");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Agency Detail Governance" />;
    }
    throw error;
  }

  try {
    const detail = await getAdminAgencyDetail(actor, id);
    return (
      <AdminShell
        title={detail.agency.name}
        eyebrow="Agency Governance"
        description="Inspect corporate RERA credentials, team memberships, assigned property inventory, verification controls, and audit trail."
      >
        <AdminAgencyDetailInspector initialDetail={detail} />
      </AdminShell>
    );
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    throw error;
  }
}
