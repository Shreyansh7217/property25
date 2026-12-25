import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import {
  AuthBrandPanel,
  AuthPageLayout,
} from "@/components/auth/auth-layout";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { getAccountDestination } from "@/modules/auth/destination";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker Login",
  robots: { index: false, follow: false },
};

const BROKER_BRAND_POINTS = [
  { text: "Publish client inventory at ₹25 per listing (minimum 5 per batch)" },
  { text: "Manage agency team members, assignments, and lead pipelines" },
  { text: "Broker access activates automatically with structured moderation" },
] as const;

export default async function BrokerLoginPage() {
  if (isPublicWaitlistMode()) redirect("/?register=1");
  const actor = await getCurrentActor();
  if (actor.isAuthenticated) redirect(await getAccountDestination(actor));

  return (
    <AuthPageLayout
      variant="split"
      brandPanel={
        <AuthBrandPanel
          eyebrow="Broker & Agency Workspace"
          headline="Manage client listings and enquiries in one place."
          description="Sign in to publish residential, commercial, and plotted inventory, coordinate site visits, and manage agency assignments on property25."
          points={BROKER_BRAND_POINTS}
          footnote="Broker accounts are approved automatically. Property listings still go through standard moderation review before publication."
        />
      }
    >
      <AuthFlowForm
        audience="broker"
        mode="login"
        title="Broker Login"
        summary="Sign in to manage properties, pay listing fees, and track admin approvals. Broker accounts are approved automatically."
        redirectTo="/dashboard/broker"
        initialAccountType="BROKER"
      />

      <div className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm text-ink-slate">
        <p>
          New broker?{" "}
          <Link
            className="font-semibold text-primary underline-offset-4 hover:underline"
            href="/register?accountType=BROKER"
          >
            Register as a broker
          </Link>
        </p>
        <p className="text-xs leading-5 text-muted-foreground">
          Already registered as a buyer?{" "}
          <Link
            className="font-semibold text-slate-blue-700 underline underline-offset-4 hover:text-primary"
            href="/broker/onboarding"
          >
            Set up broker access with your existing account
          </Link>
        </p>
        <Link
          className="inline-block text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          href="/login"
        >
          Switch to general account login
        </Link>
      </div>
    </AuthPageLayout>
  );
}
