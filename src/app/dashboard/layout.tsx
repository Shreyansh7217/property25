import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { BuyerDashboard } from "@/components/buyer/buyer-dashboard";
import { DashboardFrame } from "@/components/dashboard/dashboard-frame";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isAdminActor, isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { getOwnAccount } from "@/modules/auth/account-service";
import {capturePotentialLead} from "@/modules/accounts/leads";
import {getAccountDestination, isBuyerDashboardEnabled, listingAccountConflict} from "@/modules/auth/destination";
import { isWhatsappAiModuleEnabled } from "@/modules/whatsapp-ai/rollout-gate";

export const dynamic = "force-dynamic";

const BUYER_PAGES: Record<string, string> = {
  "/dashboard/buyer/saved-properties": "/saved",
  "/dashboard/buyer/enquiries": "/my-enquiries",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await getCachedCurrentActor();
  if (isPublicLaunchMode()) {
    if (isAdminActor(actor)) {
      redirect("/admin");
    }
    notFound();
  }
  if (!actor.isAuthenticated) {
    const asked = (await headers()).get("x-property25-path") ?? "/dashboard";
    redirect(`/login?redirectTo=${encodeURIComponent(asked)}`);
  }
  if (["BUYER","TENANT"].includes(actor.activeRole ?? "")) {
    const path = (await headers()).get("x-property25-path") ?? "/dashboard/buyer";
    if (!(await isBuyerDashboardEnabled())) {
      // Switched off by Super Admin: the saved list and enquiries stay available on the public site.
      redirect(await getAccountDestination(actor, BUYER_PAGES[path] ?? "/properties"));
    }
    // Adds a missing phone number first, and keeps buyers out of the lister workspaces.
    const destination = await getAccountDestination(actor, path);
    if (destination !== path) redirect(destination);
    return <BuyerDashboard actor={actor}>{children}</BuyerDashboard>;
  }
  if(actor.userId)await capturePotentialLead(actor.userId);
  const dbReady = isDatabaseConfigured() && Boolean(actor.userId);
  const [account, unreadNotifications, agencyMembership, builderMembership] = await Promise.all([
    getOwnAccount(actor),
    dbReady && actor.userId
      ? prisma.notification.count({
          where: { userId: actor.userId, readAt: null },
        })
      : Promise.resolve(0),
    dbReady && actor.userId
      ? prisma.organizationMembership.findFirst({
          where: {
            userId: actor.userId,
            status: "ACTIVE",
            organization: { type: "BROKER_AGENCY", deletedAt: null },
          },
          select: {
            role: true,
            organization: { select: { id: true, name: true, status: true } },
          },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve(null),
    dbReady && actor.userId
      ? prisma.organizationMembership.findFirst({
          where: {
            userId: actor.userId,
            status: "ACTIVE",
            organization: { type: "BUILDER_DEVELOPER", deletedAt: null },
          },
          select: {
            role: true,
            organization: { select: { id: true, name: true, status: true } },
          },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve(null),
  ]);
  const canPost = hasPermission(actor, "property:create_draft");
  if(!actor.roles.some(r=>["ADMIN","SUPER_ADMIN","MODERATOR"].includes(r))&&listingAccountConflict(actor.roles,account.profile?.accountType))redirect("/account/access-review");
  const propertiesHref = actor.roles.includes("BUILDER")
    ? "/dashboard/builder/properties"
    : actor.roles.includes("BROKER") || actor.roles.includes("AGENCY_ADMIN")
      ? "/dashboard/broker/properties"
      : "/dashboard/owner/properties";

  const isOwnerEligible =
    actor.roles.includes("OWNER") ||
    actor.roles.includes("SUPER_ADMIN") ||
    account.profile?.accountType === "OWNER";

  const isAdmin = actor.roles.includes("ADMIN") || actor.roles.includes("SUPER_ADMIN");

  const isBrokerEligible =
    actor.roles.includes("BROKER") ||
    actor.roles.includes("AGENCY_ADMIN") ||
    actor.roles.includes("SUPER_ADMIN") ||
    account.profile?.accountType === "BROKER" ||
    Boolean(agencyMembership);

  const isBuilderEligible =
    actor.roles.includes("BUILDER") ||
    actor.roles.includes("BUILDER_STAFF") ||
    actor.roles.includes("SUPER_ADMIN") ||
    account.profile?.accountType === "BUILDER" ||
    Boolean(builderMembership);

  return (
    <DashboardFrame
      fullName={account.fullName}
      email={account.email}
      emailVerified={Boolean(account.emailVerifiedAt)}
      roles={actor.roles}
      activeRole={actor.activeRole ?? null}
      canPost={canPost}
      isOwnerEligible={isOwnerEligible}
      isBrokerEligible={isBrokerEligible}
      isBuilderEligible={isBuilderEligible}
      brokerAgency={
        agencyMembership
          ? {
              id: agencyMembership.organization.id,
              name: agencyMembership.organization.name,
              status: agencyMembership.organization.status,
              role: agencyMembership.role,
            }
          : null
      }
      builderOrg={
        builderMembership
          ? {
              id: builderMembership.organization.id,
              name: builderMembership.organization.name,
              status: builderMembership.organization.status,
              role: builderMembership.role,
            }
          : null
      }
      isAdmin={isAdmin}
      unreadNotifications={unreadNotifications}
      propertiesHref={propertiesHref}
      whatsappInboxEnabled={isWhatsappAiModuleEnabled()}
    >
      {children}
    </DashboardFrame>
  );
}
