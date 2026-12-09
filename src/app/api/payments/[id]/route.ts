import { listingRoute } from "@/modules/listing-payments/http";
export const dynamic = "force-dynamic";
import {
  getListingPayment,
  reconcileListingOrder,
} from "@/modules/listing-payments/service";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return listingRoute(request, false, (actor) => getListingPayment(actor, id));
}
export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return listingRoute(request, true, async (actor) => {
    await getListingPayment(actor, id);
    await reconcileListingOrder(id);
    return getListingPayment(actor, id);
  });
}
