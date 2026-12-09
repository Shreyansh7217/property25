import { listingRoute } from "@/modules/listing-payments/http";
export const dynamic = "force-dynamic";
import { createListingOrder } from "@/modules/listing-payments/service";
export function POST(request: Request) {
  return listingRoute(request, true, (actor, body) =>
    createListingOrder(actor, body),
  );
}
