import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";
import { applyForBrokerAccess } from "@/modules/auth/broker-onboarding";
export async function POST(request:Request){try{assertSameOrigin(request);const actor=await getCurrentActor();await rateLimitRequest(request,"broker-application",5,3600,actor.userId??undefined);return NextResponse.json(await applyForBrokerAccess(actor,await readJsonBody(request)));}catch(error){return authErrorResponse(error);}}
