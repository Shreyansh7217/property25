import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerEnquiriesConsole } from "@/components/owner/owner-enquiries-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getPublishedCrmPortalsCmsConfig,
  getPublishedOwnerDashboardCmsConfig,
} from "@/modules/cms/service";
import { countOwnerEnquiriesByStatus, listOwnerEnquiriesEnhanced } from "@/modules/crm/enquiry-service";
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

const VALID_INTENTS = new Set([
  "BUY_ENQUIRY",
  "RENT_ENQUIRY",
  "SITE_VISIT_REQUEST",
  "CALLBACK_REQUEST",
  "BROCHURE_REQUEST",
]);

type PageProps = {
  searchParams?: Promise<{
    propertyId?: string;
    status?: string;
    tab?: string;
    enquiryId?: string;
    intent?: string;
    sort?: string;
    q?: string;
    receivedWithinDays?: string;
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
  if (resolvedParams.tab === "visits") {
    redirect(`/dashboard/owner/visits${initialPropertyId === "ALL" ? "" : `?propertyId=${encodeURIComponent(initialPropertyId)}`}`);
  }
  const initialIntent = VALID_INTENTS.has(String(resolvedParams.intent)) ? String(resolvedParams.intent) : "ALL";
  const initialSort = resolvedParams.sort === "oldest" ? ("oldest" as const) : ("newest" as const);
  const initialSearch = typeof resolvedParams.q === "string" ? resolvedParams.q.trim().slice(0, 80) : "";
  const initialPeriod = ["7", "30", "90"].includes(String(resolvedParams.receivedWithinDays))
    ? String(resolvedParams.receivedWithinDays)
    : "ALL";
  const initialEnquiryId =
    typeof resolvedParams.enquiryId === "string" && resolvedParams.enquiryId.trim().length > 0
      ? resolvedParams.enquiryId.trim()
      : null;

  try {
    const [enquiries, linked, counts, inventory, ownerCms, crmCms, crmSettings] = await Promise.all([
      listOwnerEnquiriesEnhanced(actor, {
        ...(initialPropertyId !== "ALL" ? { propertyId: initialPropertyId } : {}),
        status: initialStatus,
        intent: initialIntent,
        sort: initialSort,
        ...(initialSearch ? { q: initialSearch } : {}),
        ...(initialPeriod !== "ALL" ? { receivedWithinDays: initialPeriod } : {}),
        page: 1,
        pageSize: 20,
      }),
      initialEnquiryId
        ? listOwnerEnquiriesEnhanced(actor, { enquiryId: initialEnquiryId.slice(0, 80), page: 1, pageSize: 1 })
        : null,
      countOwnerEnquiriesByStatus(actor),
      listManagedProperties(actor, { page: 1, pageSize: 30 }),
      getPublishedOwnerDashboardCmsConfig(),
      getPublishedCrmPortalsCmsConfig(),
      getCrmPlatformSettings(),
    ]);

    // An enquiry opened from a link may sit on a later page. It is shown first, whatever page it is on.
    const linkedItem = linked?.items[0] ?? null;
    const items =
      linkedItem && !enquiries.items.some((item) => item.id === linkedItem.id)
        ? [linkedItem, ...enquiries.items]
        : enquiries.items;

    return (
      <OwnerEnquiriesConsole
        initialData={{ ...enquiries, items }}
        linkedEnquiryMissing={Boolean(initialEnquiryId) && !linkedItem}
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
        initialIntent={initialIntent}
        initialSort={initialSort}
        initialSearch={initialSearch}
        initialPeriod={initialPeriod}
        visitsHref="/dashboard/owner/visits"
        initialEnquiryId={initialEnquiryId}
        summaryCounts={{
          total: counts.total,
          newCount: counts.byStatus.NEW ?? 0,
          contactedCount: counts.byStatus.CONTACTED ?? 0,
          visitScheduledCount: counts.byStatus.SITE_VISIT_SCHEDULED ?? 0,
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
