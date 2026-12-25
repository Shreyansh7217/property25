import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerEnquiriesConsole } from "@/components/owner/owner-enquiries-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getPublishedCrmPortalsCmsConfig,
  getPublishedOwnerDashboardCmsConfig,
} from "@/modules/cms/service";
import { listOwnerEnquiriesEnhanced } from "@/modules/crm/enquiry-service";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listManagedProperties } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buyer Enquiries & Site Visits | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

const VALID_STATUSES = new Set([
  "ALL",
  "NEW",
  "CONTACTED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
  "SPAM",
]);

type PageProps = {
  searchParams?: Promise<{
    propertyId?: string;
    status?: string;
    tab?: string;
    enquiryId?: string;
  }>;
};

export default async function OwnerEnquiriesPage({ searchParams }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fenquiries");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const initialPropertyId =
    typeof resolvedParams.propertyId === "string" && resolvedParams.propertyId.trim().length > 0
      ? resolvedParams.propertyId.trim()
      : "ALL";
  const initialStatus =
    typeof resolvedParams.status === "string" && VALID_STATUSES.has(resolvedParams.status)
      ? resolvedParams.status
      : "ALL";
  const initialTab = resolvedParams.tab === "visits" ? "visits" : "inbox";
  const initialEnquiryId =
    typeof resolvedParams.enquiryId === "string" && resolvedParams.enquiryId.trim().length > 0
      ? resolvedParams.enquiryId.trim()
      : null;

  try {
    const [
      enquiries,
      totalAll,
      newAll,
      contactedAll,
      visitScheduledAll,
      inventory,
      ownerCms,
      crmCms,
      crmSettings,
    ] = await Promise.all([
      listOwnerEnquiriesEnhanced(actor, {
        ...(initialPropertyId !== "ALL" ? { propertyId: initialPropertyId } : {}),
        status: initialStatus,
        page: 1,
        pageSize: 20,
      }),
      listOwnerEnquiriesEnhanced(actor, { status: "ALL", page: 1, pageSize: 1 }),
      listOwnerEnquiriesEnhanced(actor, { status: "NEW", page: 1, pageSize: 1 }),
      listOwnerEnquiriesEnhanced(actor, { status: "CONTACTED", page: 1, pageSize: 1 }),
      listOwnerEnquiriesEnhanced(actor, {
        status: "SITE_VISIT_SCHEDULED",
        page: 1,
        pageSize: 1,
      }),
      listManagedProperties(actor, { page: 1, pageSize: 30 }),
      getPublishedOwnerDashboardCmsConfig(),
      getPublishedCrmPortalsCmsConfig(),
      getCrmPlatformSettings(),
    ]);

    return (
      <OwnerEnquiriesConsole
        initialData={enquiries}
        properties={inventory.items.map((p) => ({
          id: p.id,
          title: p.title,
          referenceCode: p.referenceCode,
          slug: p.slug,
          status: p.status,
          purposeCode: p.purposeCode,
          city: p.city,
          locality: p.locality,
          price: p.price,
          priceFrequency: p.priceFrequency,
          coverImageUrl: p.coverImageUrl,
          enquiryCount: p.enquiryCount,
        }))}
        enquiryFeatureNotice={ownerCms.config.enquiryFeatureNotice}
        cms={crmCms.config}
        allowOwnerFollowUps={crmSettings.allowOwnerFollowUps}
        initialPropertyId={initialPropertyId}
        initialStatus={initialStatus}
        initialTab={initialTab}
        initialEnquiryId={initialEnquiryId}
        summaryCounts={{
          total: totalAll.totalCount,
          newCount: newAll.totalCount,
          contactedCount: contactedAll.totalCount,
          visitScheduledCount: visitScheduledAll.totalCount,
        }}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
