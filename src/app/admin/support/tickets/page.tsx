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
      eyebrow="Support & Trust Operations"
      description="Review buyer, owner, and broker support tickets, listing reports, and resolution responses."
    >
      <AdminSupportTicketsConsole initialTickets={data.items} />
    </AdminShell>
  );
}
