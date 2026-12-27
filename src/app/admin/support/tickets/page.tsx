import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminSupportTicketsConsole } from "@/components/admin/admin-support-tickets-console";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";
import { listAdminSupportTickets } from "@/modules/support/service";

export const dynamic = "force-dynamic";

export default async function AdminSupportTicketsPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "support:access_tickets");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Customer Support Tickets" />;
    }
    throw error;
  }

  const data = await listAdminSupportTickets(actor);
  return (
    <AdminShell
      title="Support Tickets"
      eyebrow="Operations"
      description="Support tickets and listing reports from buyers, owners and brokers."
    >
      <AdminSupportTicketsConsole initialTickets={data.items} />
    </AdminShell>
  );
}
