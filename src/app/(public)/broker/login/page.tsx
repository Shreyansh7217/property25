import Link from "next/link";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import { BrandLogo } from "@/components/brand/brand-logo";
import { PageContainer } from "@/components/layout/primitives";
import { Card } from "@/components/ui/card";
import { getCurrentActor } from "@/lib/auth/session";
import { getAccountDestination } from "@/modules/auth/destination";
import { redirect } from "next/navigation";
import { isPublicWaitlistMode } from "@/lib/config/launch-mode";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Broker Login | property25",
  robots: { index: false, follow: false },
};
export default async function BrokerLoginPage() {
  if (isPublicWaitlistMode()) redirect("/?register=1");
  const actor = await getCurrentActor();
  if (actor.isAuthenticated) redirect(await getAccountDestination(actor));
  return (
    <PageContainer width="reading">
      <Card className="mx-auto max-w-lg space-y-6 p-6 sm:p-10">
        <BrandLogo variant="header" />
        <p className="type-label text-primary">
          Broker workspace
        </p>
        <AuthFlowForm
          audience="broker"
          mode="login"
          title="Broker Login"
          summary="Sign in to manage properties, pay listing fees, and track admin approvals. Broker accounts are approved automatically."
          redirectTo="/dashboard/broker"
          initialAccountType="BROKER"
        />
        <div className="space-y-3 border-t pt-5 text-sm">
          <p>
            New broker?{" "}
            <Link
              className="font-semibold text-primary underline"
              href="/register?accountType=BROKER"
            >
              Register as a broker
            </Link>
          </p>
          <p>
            Already registered as a buyer?{" "}
            <Link
              className="text-supporting underline"
              href="/broker/onboarding"
            >
              Set up broker access with your existing account
            </Link>
          </p>
          <Link className="block text-muted-foreground underline" href="/login">
            General account login
          </Link>
        </div>
      </Card>
    </PageContainer>
  );
}
