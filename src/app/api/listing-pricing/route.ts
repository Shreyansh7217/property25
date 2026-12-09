import { listingRoute } from "@/modules/listing-payments/http";
export const dynamic = "force-dynamic";
import { getListingPricing } from "@/modules/listing-payments/service";
export function GET(request: Request) {
  return listingRoute(request, false, actor => getListingPricing(actor.roles.includes("OWNER") ? "OWNER" : "BROKER"));
}
