import { listingRoute } from "@/modules/listing-payments/http";
export const dynamic = "force-dynamic";
import { submitPaidListings } from "@/modules/listing-payments/service";
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return listingRoute(request, true, (actor) => submitPaidListings(actor, id));
}
