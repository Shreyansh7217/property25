import { redirect } from "next/navigation";
import { BrokerProfileEditor } from "@/components/broker/broker-profile-editor";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBrokerProfileAndSettings } from "@/modules/broker/service";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

export default async function BrokerProfilePage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fprofile");
  }

  try {
    const [profile, cms] = await Promise.all([
      getBrokerProfileAndSettings(actor),
      getPublishedBrokerDashboardCmsConfig(),
    ]);

    return (
      <BrokerProfileEditor
        initialProfile={{
          fullName: profile.fullName,
          email: profile.email,
          displayName: profile.displayName,
          agencyName: profile.agencyName,
          businessEmail: profile.businessEmail,
          businessPhone: profile.businessPhone,
          city: profile.city,
          reraRegistrationNo: profile.reraRegistrationNo,
          bio: profile.bio,
          operatingAreas: profile.operatingAreas,
          publicIdentifier: profile.publicIdentifier,
          publicContactPreference: profile.publicContactPreference,
          showPublicProfile: profile.showPublicProfile,
          verification: profile.verification
            ? {
                status: profile.verification.status,
                decisionReason: profile.verification.decisionReason,
              }
            : null,
        }}
        profileGuidance={cms.config.profileGuidance}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
