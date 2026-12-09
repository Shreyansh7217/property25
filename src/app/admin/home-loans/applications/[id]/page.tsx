import { notFound } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminHomeLoanApplicationDetailConsole } from "@/components/admin/admin-home-loans-console";
import { AdminHomeLoansLockedScreen } from "@/components/admin/admin-home-loans-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getAuthorizedLoanApplicationDetail } from "@/modules/home-loans/application-service";
import { listAdminLendingPartners } from "@/modules/home-loans/catalog-service";
import {
  HomeLoanNotFoundError,
  HomeLoanRolloutLockedError,
} from "@/modules/home-loans/errors";
import { assertHomeLoansAdminAccess } from "@/modules/home-loans/rollout-gate";

export const dynamic = "force-dynamic";

export default async function AdminHomeLoanApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const actor = await getCurrentActor();

  try {
    assertHomeLoansAdminAccess(actor, "Home Loan Application Detail");
    const [detail, partners] = await Promise.all([
      getAuthorizedLoanApplicationDetail(actor, id),
      listAdminLendingPartners(actor),
    ]);
    return (
      <AdminHomeLoanApplicationDetailConsole
        initialDetail={JSON.parse(JSON.stringify(detail))}
        partners={JSON.parse(JSON.stringify(partners))}
      />
    );
  } catch (error) {
    if (error instanceof HomeLoanRolloutLockedError) {
      return <AdminHomeLoansLockedScreen areaTitle="Home Loan Application Detail" />;
    }
    if (error instanceof HomeLoanNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Home Loan Application Detail" />;
    }
    throw error;
  }
}
