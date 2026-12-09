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
  title: "Property Enquiries | Owner Dashboard | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerEnquiriesPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fenquiries");
  }

  try {
    const [enquiries, inventory, ownerCms, crmCms, crmSettings] = await Promise.all([
      listOwnerEnquiriesEnhanced(actor, { page: 1, pageSize: 20 }),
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
        }))}
        enquiryFeatureNotice={ownerCms.config.enquiryFeatureNotice}
        cms={crmCms.config}
        allowOwnerFollowUps={crmSettings.allowOwnerFollowUps}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
