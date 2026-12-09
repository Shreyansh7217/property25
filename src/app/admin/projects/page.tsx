import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminProjectRolloutLockedScreen } from "@/components/admin/admin-project-rollout-locked";
import { AdminProjectsConsole } from "@/components/admin/admin-projects-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  assertAdminProjectManagementAccess,
  ProjectRolloutLockedError,
} from "@/lib/projects/rollout-gate";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  try {
    assertAdminProjectManagementAccess(await getCurrentActor());
  } catch (error) {
    if (error instanceof ProjectRolloutLockedError) {
      return <AdminProjectRolloutLockedScreen areaTitle="Project Management" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Project Management" />;
    }
    throw error;
  }

  return <AdminProjectsConsole />;
}
