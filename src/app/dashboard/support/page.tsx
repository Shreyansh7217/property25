import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserSupportTicketsView } from "@/components/website/contact-support-views";
import { getCurrentActor } from "@/lib/auth/session";
import { listUserSupportTickets } from "@/modules/support/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Support Tickets | property25 Workspace",
  robots: { index: false, follow: false },
};

export default async function DashboardSupportPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated) {
    redirect("/login?redirectTo=%2Fdashboard%2Fsupport");
  }

  const data = await listUserSupportTickets(actor);
  return <UserSupportTicketsView initialTickets={data.items} />;
}
