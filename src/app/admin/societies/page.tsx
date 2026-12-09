import type { Metadata } from "next";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminSocietiesConsole } from "@/components/admin/admin-societies-console";
import { AdminSocietyRolloutLockedScreen } from "@/components/societies/society-rollout-locked";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isSocietyEngineRolloutEnabled } from "@/lib/societies/rollout-gate";
import { listAdminSocieties } from "@/modules/societies/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Housing Societies | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSocietiesPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Housing Society Management" />;
    }
    throw error;
  }

  if (!isSocietyEngineRolloutEnabled()) {
    return <AdminSocietyRolloutLockedScreen />;
  }

  const data = await listAdminSocieties(actor, { page: 1, pageSize: 50 });

  return (
    <AdminShell
      title="Housing Societies"
      eyebrow="Community Management"
      description="Create and verify residential communities, canonical locality associations, approved amenities, and safe property links."
    >
      <AdminSocietiesConsole
        initialItems={data.items}
        initialTotalCount={data.totalCount}
        statusCounts={data.statusCounts}
      />
    </AdminShell>
  );
}
