import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import { AdminPaymentsConsole } from "@/components/admin/admin-payments-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  listAdminPaymentsAndRefunds,
  runBillingReconciliationReport,
} from "@/modules/billing/checkout-and-subscription";
import { BillingRolloutLockedError } from "@/modules/billing/errors";
import { getAdminAccountingConfig } from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const actor = await getCurrentActor();
  try {
    const [ledger, reconciliation, accountingConfig] = await Promise.all([
      listAdminPaymentsAndRefunds(actor),
      runBillingReconciliationReport(actor),
      getAdminAccountingConfig(actor),
    ]);

    return (
      <AdminPaymentsConsole
        initialPurchases={JSON.parse(JSON.stringify(ledger.purchases))}
        initialRefunds={JSON.parse(JSON.stringify(ledger.refunds))}
        initialInvoices={JSON.parse(JSON.stringify(ledger.invoices))}
        initialGatewayStatus={ledger.gatewayStatus}
        initialDiscrepancies={JSON.parse(JSON.stringify(reconciliation.discrepancies))}
        initialRevenue={reconciliation.revenue}
        initialAccountingConfig={JSON.parse(JSON.stringify(accountingConfig))}
      />
    );
  } catch (error) {
    if (error instanceof BillingRolloutLockedError) {
      return (
        <AdminMonetizationLockedScreen
          areaTitle="Payments & Financial Reconciliation"
          featureKey="payments_and_checkout"
        />
      );
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Payments & Financial Reconciliation" />;
    }
    throw error;
  }
}
