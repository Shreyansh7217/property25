import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { BusinessVerificationConsole } from "@/components/admin/business-verification-console";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";
import { listBusinessVerifications } from "@/modules/admin/users-service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export default async function AdminVerificationsPage() {
  const actor = await getCurrentActor();
  try { assertPermission(actor, "admin:review_business_verifications"); }
  catch (error) { if (error instanceof AuthorizationError) return <AdminAccessNotice area="Business verification review" />; throw error; }
  if (!(await isFeatureEnabledServer("broker_agency_dashboard"))) {
    return (
      <AdminShell
        title="Business Verification"
        eyebrow="Admin Review Queue"
        description="Review submitted broker and builder details. Approval grants the matching professional role."
      >
        <FeatureLockedScreen featureKey="broker_agency_dashboard" />
      </AdminShell>
    );
  }
  const items = await listBusinessVerifications(actor);
  return (
    <AdminShell
      title="Business Verification"
      eyebrow="Admin Review Queue"
      description="Review submitted broker and builder details. Approval grants the matching professional role."
    >
      <BusinessVerificationConsole initialItems={items} />
    </AdminShell>
  );
}
