import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Pencil } from "lucide-react";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminProjectRolloutLockedScreen } from "@/components/admin/admin-project-rollout-locked";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  assertAdminProjectManagementAccess,
  ProjectRolloutLockedError,
} from "@/lib/projects/rollout-gate";
import { getAdminProjectPreviewDetail } from "@/modules/projects/admin-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Project Preview | property25 Admin",
  robots: { index: false, follow: false },
};

export default async function AdminProjectPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertAdminProjectManagementAccess(actor);
  } catch (error) {
    if (error instanceof ProjectRolloutLockedError) {
      return <AdminProjectRolloutLockedScreen areaTitle="Project Private Preview" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Project Private Preview" />;
    }
    throw error;
  }

  const { id } = await params;
  let preview: Awaited<ReturnType<typeof getAdminProjectPreviewDetail>>;
  try {
    preview = await getAdminProjectPreviewDetail(actor, id);
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    throw error;
  }

  return (
    <div className="min-h-screen bg-section pb-16">
      <div
        data-testid="admin-project-private-preview-banner"
        className="sticky top-0 z-40 border-b border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-subtle"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning" className="gap-1">
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>Super Admin Project Preview Mode</span>
            </Badge>
            <Badge variant="outline">Status: {preview.status}</Badge>
            <span className="font-medium">
              Private draft preview — blocked from public search, sitemap, and search engine indexing.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline" className="h-8 gap-1 bg-surface text-xs">
              <Link href={`/admin/projects/${id}/edit`}>
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>Back to Editor</span>
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="h-8 gap-1 bg-surface text-xs">
              <Link href="/admin/projects">
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                <span>Projects List</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8">
        <ProjectDetailClient detail={preview.detail} />
      </div>
    </div>
  );
}
