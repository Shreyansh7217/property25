import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { getAccountDestination } from "@/modules/auth/destination";
export const dynamic = "force-dynamic";
export default async function Page() { redirect(await getAccountDestination(await getCurrentActor())); }
