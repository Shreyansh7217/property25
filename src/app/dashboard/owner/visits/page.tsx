import type { Metadata } from "next";
import { OwnerVisitsPage } from "@/components/owner/owner-visits-page";
import { listOwnerEnquiriesWithVisits } from "@/modules/crm/enquiry-service";
import { listManagedProperties } from "@/modules/properties/posting-service";
import { requireOwner } from "../access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Site Visits | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

export default async function OwnerSiteVisitsRoute({ searchParams }: { searchParams: Promise<{ propertyId?: string }> }) {
  const actor = await requireOwner("/dashboard/owner/visits");
  const { propertyId } = await searchParams;
  const [enquiries, inventory] = await Promise.all([
    listOwnerEnquiriesWithVisits(actor),
    listManagedProperties(actor, { page: 1, pageSize: 30 }),
  ]);
  return (
    <OwnerVisitsPage
      enquiries={enquiries}
      initialPropertyId={inventory.items.some((item) => item.id === propertyId) ? propertyId! : "ALL"}
      properties={inventory.items.map((item) => ({
        id: item.id,
        title: item.title,
        referenceCode: item.referenceCode,
        slug: item.slug,
        status: item.status,
        purposeCode: item.purposeCode,
        city: item.city,
        locality: item.locality,
        price: item.price,
        priceFrequency: item.priceFrequency,
        coverImageUrl: item.coverImageUrl,
        enquiryCount: item.enquiryCount,
      }))}
    />
  );
}
