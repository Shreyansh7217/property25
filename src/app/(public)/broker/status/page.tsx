import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { BrokerStatusRefresh } from "@/components/auth/broker-status-refresh";
export const dynamic = "force-dynamic";
export default async function Page() {
  const actor = await getCurrentActor();
  if (!actor.userId) redirect("/login");
  if (actor.roles.includes("BROKER")) redirect("/dashboard/broker");
  const state = await prisma.businessVerification.findUnique({
    where: { userId_type: { userId: actor.userId, type: "BROKER" } },
    select: { status: true, decisionReason: true },
  });
  return (
    <section className="mx-auto my-12 max-w-xl space-y-5 rounded-3xl border bg-white p-8">
      {state?.status === "PENDING_REVIEW" && <BrokerStatusRefresh />}
      <h1 className="text-3xl font-bold">Broker application</h1>
      <p className="font-semibold">
        {state?.status === "PENDING_REVIEW"
          ? "Your application is under review"
          : (state?.status?.replaceAll("_", " ") ??
            "Complete your application")}
      </p>
      {state?.decisionReason && <p>{state.decisionReason}</p>}
      <p className="text-sm text-muted-foreground">
        Broker approval and property approval are separate. Your existing
        account and drafts are preserved.
      </p>
      {state?.status !== "PENDING_REVIEW" && (
        <Link href="/broker/onboarding" className="block underline">
          Complete or correct business details
        </Link>
      )}
      <Link href="/dashboard/support" className="block underline">
        Contact support
      </Link>
      <Link href="/dashboard" className="block underline">
        Refresh account status
      </Link>
    </section>
  );
}
