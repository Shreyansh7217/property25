import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SellerPropertiesManager } from "@/components/dashboard/seller-properties-manager";
import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listManagedProperties } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Builder Unit Listings | property25",
  robots: { index: false, follow: false },
};

export default async function BuilderPropertiesPage() {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuilder%2Fproperties");
  }

  const account = await getOwnAccount(actor);
  const hasBuilderAccess =
    actor.roles.includes("BUILDER") ||
    actor.roles.includes("BUILDER_STAFF") ||
    actor.roles.includes("SUPER_ADMIN");
  const isOnboardingBuilder = account.profile?.accountType === "BUILDER";

  if (!hasBuilderAccess && !isOnboardingBuilder) {
    redirect("/dashboard");
  }

  const initialData = await listManagedProperties(actor);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <span>
          Individual developer unit &amp; property listings synced with MongoDB Atlas inventory. Manage multi-phase Projects, Towers, Configurations, and RERA records in My Projects.
        </span>
        <Link
          href="/dashboard/builder/projects"
          className="font-semibold text-accent hover:underline"
        >
          Open My Projects →
        </Link>
      </div>
      <SellerPropertiesManager
        role="BUILDER"
        initialData={initialData}
        isVerificationPending={!hasBuilderAccess}
      />
    </div>
  );
}
