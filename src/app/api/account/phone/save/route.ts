import {NextResponse} from "next/server";
import {getCurrentActor} from "@/lib/auth/session";
import {assertSameOrigin} from "@/lib/auth/csrf";
import {authErrorResponse,readJsonBody} from "@/lib/auth/http";
import {saveViewerPhone} from "@/modules/accounts/phone";
export async function POST(request:Request){
  try{
    assertSameOrigin(request);
    return NextResponse.json(await saveViewerPhone(await getCurrentActor(),await readJsonBody(request)),{headers:{"Cache-Control":"no-store"}});
  }catch(error){return authErrorResponse(error);}
}
