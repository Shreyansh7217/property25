import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Briefcase } from "lucide-react";
import { AuthPageLayout } from "@/components/auth/auth-layout";
import { BrokerApplicationForm } from "@/components/auth/broker-application-form";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Set Up Broker Access",
  robots: { index: false, follow: false },
};

export default async function Page() {
  if (isPublicWaitlistMode()) redirect("/?register=1");
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fbroker%2Fonboarding");
  }

  const verification = await prisma.businessVerification.findUnique({
    where: { userId_type: { userId: actor.userId, type: "BROKER" } },
    select: { status: true },
  });
  const status = actor.roles.includes("BROKER")
    ? "VERIFIED"
    : (verification?.status ?? "NOT_SUBMITTED");

  return (
    <AuthPageLayout
      variant="centered"
      backHref="/dashboard"
      backLabel="Back to account"
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Broker Onboarding</span>
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Set up broker access
          </h1>
          <p className="text-sm leading-6 text-ink-slate">
            Use your existing property25 account. Add your business details to
            activate broker access automatically.
          </p>
        </div>

        <BrokerApplicationForm initialStatus={status} />
      </div>
    </AuthPageLayout>
  );
}
