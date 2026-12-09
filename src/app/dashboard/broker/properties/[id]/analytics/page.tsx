import { notFound, redirect } from "next/navigation";
import { OwnerPropertyAnalyticsView } from "@/components/owner/owner-property-analytics-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getOwnerPropertyAnalytics } from "@/modules/properties/analytics-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function BrokerPropertyAnalyticsPage({
  params,
}: PageProps) {
  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/dashboard/broker/properties/${id}/analytics`)}`,
    );
  }

  try {
    const analytics = await getOwnerPropertyAnalytics(actor, id, {
      rangeDays: 30,
    });
    return (
      <OwnerPropertyAnalyticsView
        initialAnalytics={analytics}
        backHref={`/dashboard/broker/properties/${id}`}
      />
    );
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/broker");
    }
    throw error;
  }
}
