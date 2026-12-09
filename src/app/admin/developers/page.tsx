import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminDevelopersConsole } from "@/components/admin/admin-developers-console";
import { AdminProjectRolloutLockedScreen } from "@/components/admin/admin-project-rollout-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  assertAdminProjectManagementAccess,
  ProjectRolloutLockedError,
} from "@/lib/projects/rollout-gate";

export const dynamic = "force-dynamic";

export default async function AdminDevelopersPage() {
  try {
    assertAdminProjectManagementAccess(await getCurrentActor());
  } catch (error) {
    if (error instanceof ProjectRolloutLockedError) {
      return <AdminProjectRolloutLockedScreen areaTitle="Developer & Builder Management" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Developer & Builder Management" />;
    }
    throw error;
  }

  return <AdminDevelopersConsole />;
}
