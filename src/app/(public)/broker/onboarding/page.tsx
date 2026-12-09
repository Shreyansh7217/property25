import {redirect} from "next/navigation";
import {getCurrentActor} from "@/lib/auth/session";
import {prisma} from "@/lib/db/client";
import {BrokerApplicationForm} from "@/components/auth/broker-application-form";
export const dynamic="force-dynamic";
export default async function Page(){const actor=await getCurrentActor();if(!actor.isAuthenticated||!actor.userId)redirect("/login?redirectTo=%2Fbroker%2Fonboarding");const verification=await prisma.businessVerification.findUnique({where:{userId_type:{userId:actor.userId,type:"BROKER"}},select:{status:true}});return <main className="min-h-screen bg-[#FAF6F0] px-4 py-12"><section className="mx-auto max-w-lg space-y-6 rounded-3xl border bg-white p-8"><h1 className="text-3xl font-bold">Set up broker access</h1><p className="text-sm text-muted-foreground">Use your existing property25 account. Add your business details to activate broker access automatically.</p><BrokerApplicationForm initialStatus={actor.roles.includes("BROKER")?"VERIFIED":verification?.status??"NOT_SUBMITTED"}/></section></main>;}
