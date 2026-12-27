import { BuyerEnquiriesView } from "@/components/buyer/buyer-enquiries-view";
import type { getCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { getPublishedCrmPortalsCmsConfig } from "@/modules/cms/service";
import { listBuyerEnquiriesAndVisits } from "@/modules/crm/enquiry-service";

/** The enquiries a person has sent. The dashboard and the public `/my-enquiries` page both show it. */
export async function BuyerEnquiriesPageContent({
  actor,
  purpose,
  focusEnquiryId,
}: {
  actor: Awaited<ReturnType<typeof getCurrentActor>>;
  purpose?: string;
  focusEnquiryId?: string;
}) {
  const dbReady = isDatabaseConfigured() && Boolean(actor.userId);
  const [data, cmsBundle, unreadNotifications] = await Promise.all([
    listBuyerEnquiriesAndVisits(actor, { take: 200 }),
    getPublishedCrmPortalsCmsConfig(),
    dbReady
      ? prisma.notification.count({
          where: { userId: actor.userId!, readAt: null, archivedAt: null },
        })
      : Promise.resolve(0),
  ]);

  return (
    <BuyerEnquiriesView
      initialItems={data.items}
      cms={cmsBundle.config}
      initialPurposeFilter={purpose === "rent" || purpose === "buy" ? purpose : "all"}
      focusEnquiryId={focusEnquiryId}
      unreadNotifications={unreadNotifications}
    />
  );
}
