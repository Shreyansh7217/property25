import Link from "next/link";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import { BrandLogo } from "@/components/brand/brand-logo";
import { getCurrentActor } from "@/lib/auth/session";
import { getAccountDestination } from "@/modules/auth/destination";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Broker Login | property25",
  robots: { index: false, follow: false },
};
export default async function BrokerLoginPage() {
  const actor = await getCurrentActor();
  if (actor.isAuthenticated) redirect(await getAccountDestination(actor));
  return (
    <main className="min-h-screen bg-[#FAF6F0] px-4 py-12">
      <section className="mx-auto max-w-lg space-y-6 rounded-3xl border bg-white p-6 shadow-sm sm:p-10">
        <BrandLogo variant="header" />
        <p className="text-xs font-semibold uppercase tracking-widest text-[#6B1D2F]">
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
              className="font-semibold text-[#6B1D2F] underline"
              href="/register?accountType=BROKER"
            >
              Register as a broker
            </Link>
          </p>
          <p>
            Already registered as a buyer?{" "}
            <Link
              className="text-[#6B1D2F] underline"
              href="/broker/onboarding"
            >
              Set up broker access with your existing account
            </Link>
          </p>
          <Link className="block text-muted-foreground underline" href="/login">
            General account login
          </Link>
        </div>
      </section>
    </main>
  );
}
