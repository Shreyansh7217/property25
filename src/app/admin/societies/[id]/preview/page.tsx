import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminSocietyRolloutLockedScreen } from "@/components/societies/society-rollout-locked";
import { SocietyDetailView } from "@/components/societies/society-public-views";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isSocietyEngineRolloutEnabled } from "@/lib/societies/rollout-gate";
import {
  getAdminSocietyById,
  getPublicSocietyBySlug,
} from "@/modules/societies/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Society Preview | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSocietyPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Private Society Preview" />;
    }
    throw error;
  }

  if (!isSocietyEngineRolloutEnabled()) {
    return <AdminSocietyRolloutLockedScreen title="Private Society Preview" />;
  }

  const { id } = await params;
  try {
    const adminSoc = await getAdminSocietyById(actor, id);
    const detail = await getPublicSocietyBySlug(adminSoc.slug, {
      allowDraftPreviewForAdmin: true,
    });
    if (!detail) notFound();
    return <SocietyDetailView society={detail} isPrivatePreview />;
  } catch (error) {
    if (error instanceof PropertyNotFoundError) notFound();
    throw error;
  }
}
