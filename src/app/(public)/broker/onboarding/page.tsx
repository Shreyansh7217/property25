import { redirect } from "next/navigation";
import { BrokerApplicationForm } from "@/components/auth/broker-application-form";
import { PageContainer, PageHeader } from "@/components/layout/primitives";
import { Card } from "@/components/ui/card";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { isPublicWaitlistMode } from "@/lib/config/launch-mode";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (isPublicWaitlistMode()) redirect("/?register=1");
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) redirect("/login?redirectTo=%2Fbroker%2Fonboarding");

  const verification = await prisma.businessVerification.findUnique({
    where: { userId_type: { userId: actor.userId, type: "BROKER" } },
    select: { status: true },
  });
  const status = actor.roles.includes("BROKER") ? "VERIFIED" : verification?.status ?? "NOT_SUBMITTED";

  return (
    <PageContainer width="reading">
      <Card className="mx-auto max-w-lg space-y-6 p-6 sm:p-8">
        <PageHeader
          title="Set up broker access"
          description="Use your existing property25 account. Add your business details to activate broker access automatically."
        />
        <BrokerApplicationForm initialStatus={status} />
      </Card>
    </PageContainer>
  );
}
