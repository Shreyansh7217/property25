import { notFound, redirect } from "next/navigation";
import { BrokerLeadDetailWorkspace } from "@/components/broker/broker-lead-detail-workspace";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getPublishedCrmPortalsCmsConfig } from "@/modules/cms/service";
import { getBrokerLeadDetail } from "@/modules/crm/lead-crm-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export default async function BrokerLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isFeatureEnabledServer("advanced_crm_modules"))) {
    notFound();
  }
  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/dashboard/broker/leads/${id}`)}`,
    );
  }

  try {
    const [detail, crmCms] = await Promise.all([
      getBrokerLeadDetail(actor, id),
      getPublishedCrmPortalsCmsConfig(),
    ]);
    return (
      <BrokerLeadDetailWorkspace initialDetail={detail} cms={crmCms.config} />
    );
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
