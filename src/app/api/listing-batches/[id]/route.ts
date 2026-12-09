import { listingRoute } from "@/modules/listing-payments/http";
export const dynamic = "force-dynamic";
import {
  getListingBatch,
  saveListingBatch,
} from "@/modules/listing-payments/service";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return listingRoute(request, false, (actor) => getListingBatch(actor, id));
}
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return listingRoute(request, true, (actor, body) =>
    saveListingBatch(actor, body, id),
  );
}
