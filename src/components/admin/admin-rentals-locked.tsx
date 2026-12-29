import { KeyRound } from "lucide-react";
import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Default-Deny Server-Rendered Locked View for BE-12 Super Admin Rental Management
 * (`/admin/rentals*`).
 */
export function AdminRentalsLockedScreen({
  areaTitle = "Rental Property Management & Tenancy Operations",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Rentals"
      description="This module is not open in the current release."
    >
      <AdminLockedModule
        testId="rentals-locked-screen"
        heading={`${areaTitle} is not open yet`}
        needs="It can be opened after the legal review, KYC and e-sign providers, private document storage and payment approval are in place."
        note="Rent agreements, rent records and maintenance requests are off. Rental listings and enquiries keep working."
        action={{
          href: "/resources/rental-yield-calculator",
          label: "Public Rental Yield Tool",
          icon: <KeyRound className="h-4 w-4" aria-hidden="true" />,
        }}
      />
    </AdminShell>
  );
}
