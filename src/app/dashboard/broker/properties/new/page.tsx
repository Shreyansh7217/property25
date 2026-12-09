import PostPropertyPage from "@/app/(public)/post-property/page";
import { getCurrentActor } from "@/lib/auth/session";
import { requireListingBroker } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
export default async function Page() {
  await requireListingBroker(await getCurrentActor());
  return <PostPropertyPage />;
}
