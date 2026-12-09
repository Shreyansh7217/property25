import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminProjectEditor } from "@/components/admin/admin-project-editor";
import { AdminProjectRolloutLockedScreen } from "@/components/admin/admin-project-rollout-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  assertAdminProjectManagementAccess,
  ProjectRolloutLockedError,
} from "@/lib/projects/rollout-gate";

export const dynamic = "force-dynamic";

export default async function AdminEditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  try {
    assertAdminProjectManagementAccess(await getCurrentActor());
  } catch (error) {
    if (error instanceof ProjectRolloutLockedError) {
      return <AdminProjectRolloutLockedScreen areaTitle="Edit Project" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Edit Project" />;
    }
    throw error;
  }

  const { id } = await params;
  return <AdminProjectEditor projectId={id} />;
}
