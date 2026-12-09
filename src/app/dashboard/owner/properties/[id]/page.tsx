import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerPropertyCockpit } from "@/components/owner/owner-property-cockpit";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerPropertyDetail } from "@/modules/owner/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listing Cockpit | Owner Dashboard | property25",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ id: string }> };

export default async function OwnerPropertyDetailPage({ params }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/dashboard/owner/properties/${id}`)}`);
  }

  try {
    const detail = await getOwnerPropertyDetail(actor, id);
    return <OwnerPropertyCockpit initialDetail={detail} />;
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
