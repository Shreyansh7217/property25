import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { HomeLoanApplicationForm } from "@/components/home-loans/home-loan-discovery-and-apply";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { isHomeLoansModuleEnabled } from "@/modules/home-loans/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Request Home Loan Assistance | property25",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function HomeLoanApplyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isHomeLoansModuleEnabled()) {
    notFound();
  }

  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fhome-loans%2Fapply");
  }

  const sp = await searchParams;
  const partnerId =
    typeof sp.partnerId === "string" ? sp.partnerId : null;
  const productId =
    typeof sp.productId === "string" ? sp.productId : null;

  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: { fullName: true, email: true },
  });

  return (
    <HomeLoanApplicationForm
      defaultName={user?.fullName ?? ""}
      defaultEmail={user?.email ?? ""}
      defaultPartnerId={partnerId}
      defaultProductId={productId}
    />
  );
}
