import { redirect } from "next/navigation";
import {
  AdminCrmWorkspace,
  type AdminCrmWorkspaceTab,
} from "@/components/admin/admin-crm-workspace";
import { AuthorizationError, getCachedCurrentActor } from "@/lib/auth/session";
import { listAdminCrmOverview } from "@/modules/crm/admin-service";

export const dynamic = "force-dynamic";

const ALLOWED_TABS: AdminCrmWorkspaceTab[] = [
  "enquiries",
  "pipeline",
  "followups",
  "visits",
  "analytics",
  "outbox",
];

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/admin/sign-in?redirectTo=%2Fadmin%2Fleads");
  }

  const sp = (await searchParams) ?? {};
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const rawAssignment = Array.isArray(sp.assignment) ? sp.assignment[0] : sp.assignment;
  const rawDateRange = Array.isArray(sp.dateRange) ? sp.dateRange[0] : sp.dateRange;
  const rawQ = Array.isArray(sp.q) ? sp.q[0] : sp.q;

  const initialTab: AdminCrmWorkspaceTab =
    rawTab && ALLOWED_TABS.includes(rawTab as AdminCrmWorkspaceTab)
      ? (rawTab as AdminCrmWorkspaceTab)
      : "enquiries";

  const initialAssignment =
    rawAssignment === "ASSIGNED" || rawAssignment === "UNASSIGNED"
      ? rawAssignment
      : "ALL";

  const initialDateRange =
    rawDateRange === "7d" || rawDateRange === "30d" || rawDateRange === "90d"
      ? rawDateRange
      : "ALL";

  try {
    const overview = await listAdminCrmOverview(actor, {
      page: 1,
      pageSize: 25,
      status: rawStatus || "ALL",
      assignment: initialAssignment,
      dateRange: initialDateRange,
      q: rawQ || undefined,
    });
    return (
      <AdminCrmWorkspace
        initialData={overview}
        initialTab={initialTab}
        initialStatus={rawStatus || "ALL"}
        initialAssignment={initialAssignment}
        initialDateRange={initialDateRange}
        initialQ={rawQ || ""}
        activeSubnav="leads"
        title="Central CRM & Lead Management"
        description="Oversee all inbound leads, broker assignment queues, pipeline stages, follow-ups, conversion intelligence, and notification delivery across Property25."
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
