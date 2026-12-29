import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminOwnersConsole } from "@/components/admin/admin-owners-console";
import { AdminShell } from "@/components/admin/admin-shell";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export default async function AdminOwnersPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:view_users");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property Owners Directory" />;
    }
    throw error;
  }

  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    return (
      <AdminShell
        title="Owners"
        eyebrow="User Management"
        description="Owner accounts with their live, pending and draft listings."
      >
        <FeatureLockedScreen featureKey="owner_dashboard" />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Owners"
      eyebrow="User Management"
      description="Owner accounts with their live, pending and draft listings."
    >
      <AdminOwnersConsole />
    </AdminShell>
  );
}
