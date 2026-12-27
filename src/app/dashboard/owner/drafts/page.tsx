import type { Metadata } from "next";
import { OwnerDraftsView } from "@/components/owner/owner-drafts-view";
import { getOwnerListingSlot, listOwnerListingSummaries } from "@/modules/owner/workspace-state";
import { requireOwner } from "../access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Drafts | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

export default async function OwnerDraftsRoute() {
  const actor = await requireOwner("/dashboard/owner/drafts");
  const [listings, slot] = await Promise.all([listOwnerListingSummaries(actor), getOwnerListingSlot(actor)]);
  return (
    <OwnerDraftsView
      drafts={listings.filter((listing) => listing.status === "DRAFT")}
      slot={slot}
    />
  );
}
