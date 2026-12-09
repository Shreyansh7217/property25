import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminWhatsappAiConsole } from "@/components/admin/admin-whatsapp-ai-console";
import { AdminWhatsappAiLockedScreen } from "@/components/admin/admin-whatsapp-ai-locked";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { WhatsappAiRolloutLockedError } from "@/modules/whatsapp-ai/errors";
import { getSuperAdminCommunicationOverview } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export default async function AdminWhatsappAutomationPage() {
  try {
    const overview = await getSuperAdminCommunicationOverview(
      await getCurrentActor()
    );
    return (
      <AdminWhatsappAiConsole
        overview={JSON.parse(JSON.stringify(overview))}
        initialTab="overview"
      />
    );
  } catch (error) {
    if (error instanceof WhatsappAiRolloutLockedError) {
      return <AdminWhatsappAiLockedScreen areaTitle="WhatsApp Automation" />;
    }
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="WhatsApp Automation" />;
    }
    throw error;
  }
}
