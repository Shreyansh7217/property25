import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { BusinessVerificationConsole } from "@/components/admin/business-verification-console";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { listBusinessVerifications } from "@/modules/admin/users-service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export default async function AdminVerificationsPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:review_business_verifications");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Business verification review" />;
    }
    throw error;
  }

  if (!(await isFeatureEnabledServer("broker_agency_dashboard"))) {
    return (
      <AdminShell
        title="Centralized Verification Center"
        eyebrow="Verification Operations"
        description="Review submitted broker and builder registration applications, inspect structured business details, and record auditable compliance decisions."
      >
        <FeatureLockedScreen featureKey="broker_agency_dashboard" />
      </AdminShell>
    );
  }

  const items = await listBusinessVerifications(actor, "ALL");

  return (
    <AdminShell
      title="Centralized Verification Center"
      eyebrow="Verification Operations"
      description="Review submitted broker and builder registration applications, inspect structured business details, and record auditable compliance decisions."
    >
      <BusinessVerificationConsole initialItems={items} />
    </AdminShell>
  );
}
