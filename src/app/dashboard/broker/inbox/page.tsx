import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { SharedWhatsappInboxClient } from "@/components/whatsapp-ai/shared-inbox-client";
import { isWhatsappAiModuleEnabled } from "@/modules/whatsapp-ai/rollout-gate";
import { listAuthorizedInboxConversations } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "WhatsApp Shared Inbox | property25",
  robots: { index: false, follow: false },
};

export default async function BrokerSharedInboxPage() {
  if (!isWhatsappAiModuleEnabled()) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Finbox");
  }
  const conversations = await listAuthorizedInboxConversations(actor);
  return (
    <SharedWhatsappInboxClient
      initialConversations={JSON.parse(JSON.stringify(conversations))}
    />
  );
}
