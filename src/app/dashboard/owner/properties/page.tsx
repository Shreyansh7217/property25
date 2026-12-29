import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerPropertiesWorkspace } from "@/components/owner/owner-properties-workspace";
import { OwnerSlotNotice } from "@/components/owner/owner-overview-sections";
import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerListingSlot } from "@/modules/owner/workspace-state";
import { listManagedProperties } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Properties | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

const STATUSES = ["ACTIVE", "PENDING_MODERATION", "CHANGES_REQUESTED", "DRAFT", "PAUSED", "EXPIRED", "REJECTED", "UNDER_OFFER", "SOLD", "RENTED", "ARCHIVED"];
const SORTS = ["price_asc", "price_desc", "views_desc"];
const CATEGORIES = ["residential", "commercial", "plots-land"];

const oneOf = (value: string | undefined, allowed: string[]) => (value && allowed.includes(value) ? value : undefined);

export default async function OwnerPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; category?: string; sort?: string }>;
}) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fproperties");
  }

  const account = await getOwnAccount(actor);
  if (
    !actor.roles.includes("OWNER") &&
    !actor.roles.includes("SUPER_ADMIN") &&
    account.profile?.accountType !== "OWNER"
  ) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const filters = {
    status: oneOf(params.status, STATUSES),
    category: oneOf(params.category, CATEGORIES),
    sort: oneOf(params.sort, SORTS),
    q: params.q?.trim().slice(0, 80) || undefined,
  };
  const [initialData, slot] = await Promise.all([listManagedProperties(actor, filters), getOwnerListingSlot(actor)]);

  return (
    <OwnerPropertiesWorkspace
      initialData={initialData}
      initialFilters={filters}
      notice={slot ? <OwnerSlotNotice slot={slot} /> : null}
      isVerificationPending={
        !actor.roles.includes("OWNER") && !actor.roles.includes("SUPER_ADMIN")
      }
    />
  );
}
