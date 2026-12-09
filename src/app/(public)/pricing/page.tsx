import type { Metadata } from "next";
import Link from "next/link";
import { PricingCatalogView } from "@/components/billing/pricing-and-checkout-ui";
import { getCurrentActor } from "@/lib/auth/session";
import { listPublicApprovedPlans } from "@/modules/billing/plan-service";
import { isMonetizationFeatureEnabled } from "@/modules/billing/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listing Pricing | property25",
  description:
    "Broker: ₹25 per property, minimum five. Self Owner: ₹99. All listings last 30 days; renewals are ₹49 for Brokers and ₹149 for Owners.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PricingPage() {
  const actor = await getCurrentActor();
  const legacyAccess = actor.isAuthenticated && actor.roles.some(role=>["BUILDER","ADMIN","SUPER_ADMIN"].includes(role));
  const enabled = legacyAccess && await isMonetizationFeatureEnabled("payments_and_checkout");
  const plans = enabled ? await listPublicApprovedPlans() : [];

  const defaultOrgId =
    actor.organizations.find((o) => o.isActive)?.organizationId ?? null;

  return (
    <><section className="mx-auto max-w-5xl space-y-7 px-4 py-12"><h1 className="text-3xl font-bold">Simple property listing pricing</h1><p className="text-muted-foreground">Choose the account that fits how you list properties. Payments and property approval are separate steps.</p><div className="grid gap-6 md:grid-cols-2"><article className="space-y-4 rounded-2xl border bg-white p-7"><h2 className="text-2xl font-semibold">Broker</h2><p className="text-3xl font-bold">₹25 <span className="text-sm font-normal">per property</span></p><p>List properties for your clients. Pay for at least five new properties per transaction. Each property is visible for 30 days from publication. Renew for ₹49 per property for another 30 days. Broker access is approved automatically.</p><Link className="inline-block rounded-lg bg-accent px-4 py-3 font-semibold text-white" href={actor.isAuthenticated?"/dashboard":"/register?accountType=BROKER"}>Get started</Link></article><article className="space-y-4 rounded-2xl border bg-white p-7"><h2 className="text-2xl font-semibold">Self Owner</h2><p className="text-3xl font-bold">₹99 <span className="text-sm font-normal">for 30 days</span></p><p>List one of your own properties for sale or rent. Each property is visible for 30 days from publication. Renewal costs ₹149 per property for another 30 days. Edits are allowed during the paid period.</p><Link className="inline-block rounded-lg bg-accent px-4 py-3 font-semibold text-white" href={actor.isAuthenticated?"/dashboard":"/register?accountType=OWNER"}>Get started</Link></article></div><p className="text-sm text-muted-foreground">INR pricing. Any configured tax is disclosed in the server-generated checkout before payment. Saving drafts is free.</p></section>{enabled && <PricingCatalogView
      plans={JSON.parse(JSON.stringify(plans))}
      isAuthenticated={actor.isAuthenticated}
      defaultOrganizationId={defaultOrgId}
    />}</>
  );
}
