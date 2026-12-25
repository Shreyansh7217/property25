import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminMonetizationLockedScreen } from "@/components/admin/admin-monetization-locked";
import {
  AdminPaymentsConsole,
  type AdminPaymentsTab,
} from "@/components/admin/admin-payments-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  listAdminPaymentsAndRefunds,
  runBillingReconciliationReport,
} from "@/modules/billing/checkout-and-subscription";
import { BillingRolloutLockedError } from "@/modules/billing/errors";
import { getAdminAccountingConfig } from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

const ALLOWED_TABS: AdminPaymentsTab[] = [
  "overview",
  "payments",
  "invoices",
  "refunds",
  "entitlements",
  "reconciliation",
  "accounting",
];

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getCurrentActor();
  const sp = (await searchParams) ?? {};
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const initialTab: AdminPaymentsTab =
    rawTab && ALLOWED_TABS.includes(rawTab as AdminPaymentsTab)
      ? (rawTab as AdminPaymentsTab)
      : "overview";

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
        initialEntitlements={JSON.parse(JSON.stringify(ledger.entitlements ?? []))}
        initialPromotions={JSON.parse(JSON.stringify(ledger.promotions ?? []))}
        initialWebhookEvents={JSON.parse(JSON.stringify(ledger.webhookEvents ?? []))}
        initialGatewayStatus={ledger.gatewayStatus}
        initialDiscrepancies={JSON.parse(JSON.stringify(reconciliation.discrepancies))}
        initialRevenue={reconciliation.revenue}
        initialAccountingConfig={JSON.parse(JSON.stringify(accountingConfig))}
        initialTab={initialTab}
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
