import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerPropertyAnalyticsView } from "@/components/owner/owner-property-analytics-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerPropertyAnalytics } from "@/modules/properties/analytics-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listing Performance | Owner Workspace | Property25",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ id: string }> };

export default async function OwnerPropertyAnalyticsPage({ params }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/dashboard/owner/properties/${id}/analytics`)}`);
  }

  try {
    const analytics = await getOwnerPropertyAnalytics(actor, id, { rangeDays: 30 });
    return <OwnerPropertyAnalyticsView initialAnalytics={analytics} />;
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
