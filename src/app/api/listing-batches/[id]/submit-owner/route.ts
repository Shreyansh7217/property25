import { listingRoute } from "@/modules/listing-payments/http";
import { submitOwnerBatch } from "@/modules/listing-payments/owner-entitlement";
export async function POST(request:Request,context:{params:Promise<{id:string}>}){const {id}=await context.params;return listingRoute(request,true,actor=>submitOwnerBatch(actor,id));}
