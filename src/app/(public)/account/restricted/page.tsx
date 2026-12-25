import type { Metadata } from "next";
import {
  AccountStatusNotice,
  AuthPageLayout,
} from "@/components/auth/auth-layout";

export const metadata: Metadata = {
  title: "Account Access Restricted",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <AuthPageLayout
      variant="centered"
      backHref="/"
      backLabel="Return to Property25"
    >
      <AccountStatusNotice
        tone="error"
        badge="Account Restricted"
        title="Account access restricted"
        description="This account is currently restricted and cannot access protected workspaces or listing actions. Please contact the Property25 support desk about your account status."
        primaryAction={{ label: "Contact support", href: "/support" }}
        secondaryAction={{ label: "Return to Homepage", href: "/" }}
        footnote="No listing fees or renewals are charged automatically while an account is restricted."
      />
    </AuthPageLayout>
  );
}
