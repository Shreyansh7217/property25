import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
import { getAdminSocietyById } from "@/modules/societies/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Housing Society | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminEditSocietyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Edit Housing Society" />;
    }
    throw error;
  }

  if (!isSocietyEngineRolloutEnabled()) {
    return <AdminSocietyRolloutLockedScreen title="Edit Housing Society" />;
  }

  const { id } = await params;
  try {
    const society = await getAdminSocietyById(actor, id);
    return (
      <AdminShell
        title={`Edit Society: ${society.name}`}
        eyebrow="Community Management"
        description="Update verified society details, linked projects/developers, media, and publication eligibility."
      >
        <AdminSocietyEditor mode="edit" initialSociety={society} />
      </AdminShell>
    );
  } catch (error) {
    if (error instanceof PropertyNotFoundError) notFound();
    throw error;
  }
}
