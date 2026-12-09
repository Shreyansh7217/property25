import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuilderProjectWorkspace } from "@/components/builder/builder-project-workspace";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBuilderProjectDetail } from "@/modules/builder/service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Project Workspace — Builder Portal | property25",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function BuilderProjectDetailPage({ params }: PageProps) {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/dashboard/builder/projects/${id}`)}`);
  }

  try {
    const detail = await getBuilderProjectDetail(actor, id);
    return <BuilderProjectWorkspace initialDetail={detail} />;
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/builder/projects");
    }
    throw error;
  }
}
