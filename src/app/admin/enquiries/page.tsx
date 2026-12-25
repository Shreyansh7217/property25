import { redirect } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminCrmWorkspace } from "@/components/admin/admin-crm-workspace";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminCrmOverview } from "@/modules/crm/admin-service";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/admin/sign-in?redirectTo=%2Fadmin%2Fenquiries");
  }

  const sp = await searchParams;
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const rawCategory = Array.isArray(sp.category) ? sp.category[0] : sp.category;
  const rawAssignment = Array.isArray(sp.assignment) ? sp.assignment[0] : sp.assignment;
  const rawQ = Array.isArray(sp.q) ? sp.q[0] : sp.q;

  const initialAssignment =
    rawAssignment === "ASSIGNED" || rawAssignment === "UNASSIGNED"
      ? rawAssignment
      : "ALL";

  try {
    const overview = await listAdminCrmOverview(actor, {
      page: 1,
      pageSize: 25,
      status: rawStatus || "ALL",
      category: rawCategory || "ALL",
      assignment: initialAssignment,
      q: rawQ || undefined,
    });
    return (
      <AdminCrmWorkspace
        initialData={overview}
        initialTab="enquiries"
        initialStatus={rawStatus || "ALL"}
        initialCategory={
          rawCategory === "PROPERTY_ENQUIRIES" ||
          rawCategory === "CALLBACKS" ||
          rawCategory === "LISTING_REQUESTS"
            ? rawCategory
            : "ALL"
        }
        initialAssignment={initialAssignment}
        initialQ={rawQ || ""}
        activeSubnav="enquiries"
        title="Platform Enquiries & Listing Requests"
        description="Inspect inbound buyer enquiries, callbacks, and public property listing requests with masked contact protection and audit logging."
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Enquiries & Listing Requests" />;
    }
    throw error;
  }
}
