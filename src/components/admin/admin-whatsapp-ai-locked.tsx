import { Bot } from "lucide-react";
import { AdminLockedModule } from "@/components/admin/admin-locked-module";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Default-Deny Server-Rendered Locked View for BE-13 WhatsApp Automation,
 * AI Chatbot & AI Property Matching Admin Routes.
 */
export function AdminWhatsappAiLockedScreen({
  areaTitle = "WhatsApp Automation & AI Property Assistant",
}: {
  areaTitle?: string;
}) {
  return (
    <AdminShell
      title={areaTitle}
      eyebrow="Communications"
      description="This module is not open in the current release."
    >
      <AdminLockedModule
        testId="whatsapp-ai-locked-screen"
        heading={`${areaTitle} is not open yet`}
        needs="It can be opened after Meta business verification, approved message templates and the AI provider are set up."
        note="No WhatsApp or AI messages are sent to customers while it is locked."
        action={{
          href: "/properties",
          label: "Browse Published Listings",
          icon: <Bot className="h-4 w-4" aria-hidden="true" />,
        }}
      />
    </AdminShell>
  );
}
