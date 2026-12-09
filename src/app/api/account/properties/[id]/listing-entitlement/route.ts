import { listingRoute } from "@/modules/listing-payments/http";
import { getListingEntitlement } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return listingRoute(request, false, (actor) =>
    getListingEntitlement(actor, id),
  );
}
