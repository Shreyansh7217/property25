import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Default-Deny Server-Rendered Locked View for BE-10 Home Loans & Banking Admin Routes
 * (Phases 01, 33, 46).
 */
export function AdminHomeLoansLockedScreen({
  areaTitle = "Home Loans & Banking Management",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Home Loans"
      description="This module is not open in the current release."
    >
      <AdminLockedModule
        testId="home-loans-rollout-locked-screen"
        heading={`${areaTitle} is not open yet`}
        needs="It can be opened after bank or NBFC partner agreements and the lending compliance review are complete."
        note="Loan applications and lender referrals are off. The public EMI, affordability and down payment calculators keep working."
        action={{
          href: "/resources/emi-calculator",
          label: "Open Public EMI Calculator",
        }}
      />
    </AdminShell>
  );
}
