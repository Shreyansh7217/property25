import { ListingDocumentationPanel } from "@/components/admin/listing-documentation-panel";
import { PropertyListingPaymentPanel } from "@/components/admin/property-listing-payment-panel";
import { notFound } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminPropertyDetailInspector } from "@/components/admin/admin-property-detail-inspector";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { getAdminPropertyInspectorDetail } from "@/modules/properties/admin-detail-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminPropertyDetailPage({ params }: PageProps) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "property:moderate");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property Detail Inspector" />;
    }
    throw error;
  }

  const { id } = await params;

  let detail;
  try {
    detail = await getAdminPropertyInspectorDetail(actor, id);
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    throw error;
  }

  return (
    <AdminShell
      title="Property Detail Inspector"
      eyebrow="Property Taxonomy & Inventory"
      description="Inspect listing specifications, taxonomy schema attributes, categorized media, owner/agency attribution, status moderation, and audit history."
    >
      <AdminPropertyDetailInspector initialDetail={detail} />
      <ListingDocumentationPanel propertyId={id} />
      <PropertyListingPaymentPanel propertyId={id} />
    </AdminShell>
  );
}
