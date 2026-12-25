import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AccountStatusNotice,
  AuthPageLayout,
} from "@/components/auth/auth-layout";
import { BrokerStatusRefresh } from "@/components/auth/broker-status-refresh";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker Application Status",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const actor = await getCurrentActor();
  if (!actor.userId) redirect("/login?redirectTo=%2Fbroker%2Fstatus");
  if (actor.roles.includes("BROKER")) redirect("/dashboard/broker");

  const state = await prisma.businessVerification.findUnique({
    where: { userId_type: { userId: actor.userId, type: "BROKER" } },
    select: { status: true, decisionReason: true },
  });

  const isPending = state?.status === "PENDING_REVIEW";
  const isRejected =
    state?.status === "REJECTED" || state?.status === "SUSPENDED";
  const badgeText = isPending
    ? "Pending Review"
    : state?.status
      ? state.status.replaceAll("_", " ")
      : "Action Required";

  return (
    <AuthPageLayout
      variant="centered"
      backHref="/dashboard"
      backLabel="Back to account"
    >
      {isPending ? <BrokerStatusRefresh /> : null}
      <AccountStatusNotice
        tone={isRejected ? "error" : isPending ? "info" : "warning"}
        badge={badgeText}
        title={
          isPending
            ? "Your broker application is under review"
            : "Broker application status"
        }
        description="Broker approval and property approval are separate. Your existing account and saved property drafts remain preserved."
        detail={state?.decisionReason ?? null}
        primaryAction={
          !isPending
            ? {
                label: "Complete or update business details",
                href: "/broker/onboarding",
              }
            : { label: "Refresh account status", href: "/dashboard" }
        }
        secondaryAction={{
          label: "Contact Support",
          href: "/dashboard/support",
        }}
      >
        {!isPending ? (
          <p className="text-xs text-muted-foreground">
            Already updated?{" "}
            <Link
              href="/dashboard"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Refresh account status
            </Link>
          </p>
        ) : null}
      </AccountStatusNotice>
    </AuthPageLayout>
  );
}
