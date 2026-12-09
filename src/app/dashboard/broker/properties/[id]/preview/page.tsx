import PreviewPage from "@/app/dashboard/properties/[id]/preview/page";
import { getCurrentActor } from "@/lib/auth/session";
import { requireListingBroker } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
export default async function Page(props: { params: Promise<{ id: string }> }) {
  await requireListingBroker(await getCurrentActor());
  return <PreviewPage {...props} />;
}
