import { listingRoute } from "@/modules/listing-payments/http";
export const dynamic = "force-dynamic";
import { listingPaymentHistory } from "@/modules/listing-payments/service";
export function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  return listingRoute(request, false, (actor) =>
    listingPaymentHistory(
      actor,
      query.get("status") ?? undefined,
      Number(query.get("page") ?? 1),
    ),
  );
}
