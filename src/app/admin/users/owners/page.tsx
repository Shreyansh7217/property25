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
        title="Property Owners & Landlords"
        eyebrow="User Operations"
        description="Inspect verified owner accounts, live vs pending vs draft property counts, public advertiser handles, and suspension controls."
      >
        <FeatureLockedScreen featureKey="owner_dashboard" />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Property Owners & Landlords"
      eyebrow="User Operations"
      description="Inspect verified owner accounts, live vs pending vs draft property counts, public advertiser handles, and suspension controls."
    >
      <AdminOwnersConsole />
    </AdminShell>
  );
}
