import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerSettingsConsole } from "@/components/owner/owner-settings-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerProfileAndSettings } from "@/modules/owner/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Settings | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerSettingsPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fsettings");
  }

  try {
    const data = await getOwnerProfileAndSettings(actor);
    const latestVerification = Array.isArray(data.verification)
      ? (data.verification[0] ?? null)
      : (data.verification ?? null);
    return (
      <OwnerSettingsConsole
        initialSettings={{
          ...data.notificationPreferences,
          publicContactPreference: data.publicContactPreference,
          showPublicProfile: data.showPublicProfile,
        }}
        accountContext={{
          fullName: data.fullName,
          email: data.email,
          emailVerifiedAt: data.emailVerifiedAt,
          phone: data.phone,
          phoneVerifiedAt: data.phoneVerifiedAt,
          status: data.status,
          publicIdentifier: data.publicIdentifier,
          verification: latestVerification
            ? {
                type: latestVerification.type,
                status: latestVerification.status,
                submittedAt: latestVerification.submittedAt?.toISOString() ?? null,
                reviewedAt: latestVerification.reviewedAt?.toISOString() ?? null,
                decisionReason: latestVerification.decisionReason ?? null,
              }
            : null,
        }}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
