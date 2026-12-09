import { listingRoute } from "@/modules/listing-payments/http";
import { brokerInventory } from "@/modules/listing-payments/inventory";
export const dynamic = "force-dynamic";
export function GET(request: Request) { return listingRoute(request, false, actor => brokerInventory(actor, new URL(request.url).searchParams)); }
