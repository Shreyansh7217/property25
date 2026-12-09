import Link from "next/link";
import type { AuthorizationActor } from "@/lib/auth/session";
import { ownerEntitlementState } from "@/modules/listing-payments/owner-entitlement";
import { prisma } from "@/lib/db/client";
export async function OwnerEntitlementPanel({
  actor,
}: {
  actor: AuthorizationActor;
}) {
  const entitlement = await ownerEntitlementState(actor);
  const current = entitlement?.currentPropertyId
    ? await prisma.property.findUnique({
        where: { id: entitlement.currentPropertyId },
        select: { id:true, title: true, status: true, expiresAt:true },
      })
    : null;
  return (
    <section className="mb-6 space-y-4 rounded-2xl border bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#6B1D2F]">
        Self Owner · Sale & Rent
      </p>
      <h1 className="text-2xl font-bold">
        Your property, listed for 30 days.
      </h1>
      <p className="text-sm text-muted-foreground">
        ₹99 for a new property listing. Renew the same property for ₹149 per 30 days.
        The period starts when your listing goes live. You can edit it during the period.
      </p>
      <p className="font-medium">
        {entitlement?.status === "ALLOCATED"
          ? `${current?.title ?? "Current property"} · ${current?.status.replaceAll("_", " ") ?? "In progress"}`
          : entitlement?.status === "AVAILABLE"
            ? "Choose a saved property to view its listing payment"
            : entitlement?.status === "REVOKED"
              ? "Entitlement requires support review"
              : "Save a draft, then pay ₹99 for 30 days"}
      </p>
      {current?.expiresAt && <p className="text-sm">Visibility ends {current.expiresAt.toLocaleString("en-IN")} · <Link className="underline" href={`/dashboard/owner/listing-checkout?renew=${current.id}`}>Renew for ₹149</Link></p>}
      <div className="flex gap-4">
        <Link
          className="rounded-lg bg-[#6B1D2F] px-4 py-2 text-white"
          href={
            entitlement?.status === "ALLOCATED" && entitlement.currentPropertyId
              ? `/dashboard/owner/properties/${entitlement.currentPropertyId}`
              : "/post-property"
          }
        >
          {entitlement?.status === "ALLOCATED"
            ? "Manage my property"
            : "Add property"}
        </Link>
        <Link
          className="rounded-lg border px-4 py-2"
          href="/dashboard/owner/properties"
        >
          Property & history
        </Link>
        <Link
          className="rounded-lg border px-4 py-2"
          href="/dashboard/owner/payments"
        >
          Payment
        </Link>
      </div>
    </section>
  );
}
