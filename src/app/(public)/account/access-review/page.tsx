import type { Metadata } from "next";
import {
  AccountStatusNotice,
  AuthPageLayout,
} from "@/components/auth/auth-layout";

export const metadata: Metadata = {
  title: "Account Access Review",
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
        tone="warning"
        badge="Account Review Required"
        title="Account access review"
        description="Your existing account has conflicting listing roles (Self Owner and Broker). Your records and saved listings remain preserved. An administrator must resolve the listing account type before you can create or pay for listings."
        primaryAction={{ label: "Contact support", href: "/support" }}
        secondaryAction={{ label: "Browse Properties", href: "/properties" }}
        footnote="Reference your registered email address when contacting the Property25 support desk so our team can review your account type promptly."
      />
    </AuthPageLayout>
  );
}
