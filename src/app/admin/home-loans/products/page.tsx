import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminHomeLoansProductsConsole } from "@/components/admin/admin-home-loans-console";
import { AdminHomeLoansLockedScreen } from "@/components/admin/admin-home-loans-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  listAdminLendingPartners,
  listAdminLoanProducts,
} from "@/modules/home-loans/catalog-service";
import { HomeLoanRolloutLockedError } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export default async function AdminHomeLoansProductsPage() {
  const actor = await getCurrentActor();
  try {
    const [products, partners] = await Promise.all([
      listAdminLoanProducts(actor),
      listAdminLendingPartners(actor),
    ]);
    return (
      <AdminHomeLoansProductsConsole
        initialProducts={JSON.parse(JSON.stringify(products))}
        partners={JSON.parse(JSON.stringify(partners))}
      />
    );
  } catch (error) {
    if (error instanceof HomeLoanRolloutLockedError) {
      return <AdminHomeLoansLockedScreen areaTitle="Home Loan Products Catalog" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Home Loan Products Catalog" />;
    }
    throw error;
  }
}
