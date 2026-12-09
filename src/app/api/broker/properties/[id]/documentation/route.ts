import { listingRoute } from "@/modules/listing-payments/http";
import { listingDocumentation } from "@/modules/listing-payments/documentation";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) { const { id } = await context.params; return listingRoute(request, false, actor => listingDocumentation(actor, id)); }
export async function PATCH(request: Request, context: Context) { const { id } = await context.params; return listingRoute(request, true, (actor, body) => listingDocumentation(actor, id, body)); }
