import type { Metadata } from "next";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminSocietyEditor } from "@/components/admin/admin-society-editor";
import { AdminSocietyRolloutLockedScreen } from "@/components/societies/society-rollout-locked";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isSocietyEngineRolloutEnabled } from "@/lib/societies/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Housing Society | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminNewSocietyPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Create Housing Society" />;
    }
    throw error;
  }

  if (!isSocietyEngineRolloutEnabled()) {
    return <AdminSocietyRolloutLockedScreen title="Create Housing Society" />;
  }

  return (
    <AdminShell
      title="Create Housing Society"
      eyebrow="Societies"
      description="Create a private draft with its city, locality and information source."
    >
      <AdminSocietyEditor mode="create" />
    </AdminShell>
  );
}
