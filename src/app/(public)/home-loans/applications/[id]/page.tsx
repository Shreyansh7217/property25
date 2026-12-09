import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { HomeLoanApplicationTracker } from "@/components/home-loans/home-loan-discovery-and-apply";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getAuthorizedLoanApplicationDetail } from "@/modules/home-loans/application-service";
import {
  HomeLoanNotFoundError,
  HomeLoanRolloutLockedError,
} from "@/modules/home-loans/errors";
import { isHomeLoansModuleEnabled } from "@/modules/home-loans/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Home Loan Application | property25",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function HomeLoanApplicationTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isHomeLoansModuleEnabled()) {
    notFound();
  }

  const { id } = await params;
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/home-loans/applications/${id}`)}`);
  }

  try {
    const detail = await getAuthorizedLoanApplicationDetail(actor, id);
    return (
      <HomeLoanApplicationTracker
        initialDetail={JSON.parse(JSON.stringify(detail))}
      />
    );
  } catch (error) {
    if (
      error instanceof HomeLoanRolloutLockedError ||
      error instanceof HomeLoanNotFoundError ||
      error instanceof AuthorizationError
    ) {
      notFound();
    }
    throw error;
  }
}
