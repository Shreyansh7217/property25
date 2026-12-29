import { isPropertyViewerContext } from "@/lib/auth/viewer-context";
import { verifiedPhoneSchema } from "@/modules/accounts/phone";
import type { AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { safeRedirectPath } from "@/validations/auth";
export type AccountDestinationState = {
  roles: readonly string[];
  activeRole?: string | null;
  accountType?: string | null;
  verificationStatus?: string | null;
  phoneVerified?: boolean;
  phoneProvided?: boolean;
  suspended?: boolean;
  /** The buyer dashboard is switched on for this account. */
  buyerDashboard?: boolean;
};

/** Dashboard pages a buyer or tenant may open. Everything else under /dashboard is for listers. */
const BUYER_DASHBOARD_PATH =
  /^\/dashboard\/(?:buyer(?:\/|\?|$)|tenant(?:\/|\?|$)|(?:notifications|profile|sessions|settings|support)(?:\/|\?|$))/;

export function isBuyerDashboardPath(path: string) {
  return BUYER_DASHBOARD_PATH.test(path);
}
export function resolveAccountDestination(
  state: AccountDestinationState,
  returnTo?: string,
) {
  if (state.suspended) return "/account/restricted";
  if (
    state.roles.some((r) =>
      ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT_STAFF"].includes(r),
    )
  )
    return "/admin";
  const broker =
    state.roles.includes("BROKER") || state.roles.includes("AGENCY_ADMIN");
  if (
    (broker || state.accountType === "BROKER") &&
    (state.roles.includes("OWNER") || state.accountType === "OWNER")
  )
    return "/account/access-review";
  const next = safeRedirectPath(returnTo, "");
  const canBrowse = isPropertyViewerContext(state) ? Boolean(state.phoneProvided ?? state.phoneVerified) : Boolean(state.phoneVerified);
  if (/^\/(property\/|properties(?:\?|$)|search(?:\?|$)|saved(?:\?|$)|my-enquiries(?:\?|$))/.test(next))
    return canBrowse
      ? next
      : `/complete-profile?next=${encodeURIComponent(next)}`;
  const seeker = state.activeRole === "BUYER" || state.activeRole === "TENANT";
  if (state.buyerDashboard && seeker) {
    const target = isBuyerDashboardPath(next) ? next : "/dashboard/buyer";
    return canBrowse ? target : `/complete-profile?next=${encodeURIComponent(target)}`;
  }
  if (seeker || next === "/dashboard/buyer") return canBrowse ? "/properties" : "/complete-profile?next=%2Fproperties";
  if (broker) return "/dashboard/broker";
  if (state.accountType === "BROKER")
    return !state.verificationStatus ||
      state.verificationStatus === "NOT_SUBMITTED"
      ? "/broker/onboarding"
      : "/broker/status";
  if (state.accountType === "OWNER" || state.roles.includes("OWNER"))
    return "/dashboard/owner";
  if (state.roles.includes("BUILDER")) return "/dashboard/builder";
  if (state.accountType === "BUILDER") return "/dashboard/profile";
  return canBrowse ? "/properties" : "/complete-profile?next=%2Fproperties";
}
/** Super Admin's two buyer switches are the kill switch for the whole buyer dashboard. */
export async function isBuyerDashboardEnabled() {
  const [buyer, tenant] = await Promise.all([
    isFeatureEnabledServer("buyer_dashboard"),
    isFeatureEnabledServer("tenant_dashboard"),
  ]);
  return buyer || tenant;
}
export async function getAccountDestination(
  actor: AuthorizationActor,
  returnTo?: string,
) {
  if (!actor.isAuthenticated || !actor.userId)
    return `/login${returnTo ? `?redirectTo=${encodeURIComponent(safeRedirectPath(returnTo))}` : ""}`;
  const seeker = actor.activeRole === "BUYER" || actor.activeRole === "TENANT";
  const [buyerDashboard, user] = await Promise.all([
    seeker ? isBuyerDashboardEnabled() : false,
    prisma.user.findUnique({
    where: { id: actor.userId },
    select: {
      status: true,
      phoneVerifiedAt: true,
      phone: true,
      profile: { select: { accountType: true } },
      businessVerification: {
        where: { type: "BROKER" },
        select: { status: true },
        take: 1,
      },
    },
    }),
  ]);
  return resolveAccountDestination(
    {
      roles: actor.roles,
      activeRole: actor.activeRole,
      accountType: user?.profile?.accountType,
      phoneVerified: Boolean(user?.phoneVerifiedAt && user?.phone),
      phoneProvided: Boolean(user?.phone && verifiedPhoneSchema.safeParse(user.phone).success),
      suspended: Boolean(user && user.status !== "ACTIVE"),
      verificationStatus: user?.businessVerification?.[0]?.status,
      buyerDashboard,
    },
    returnTo,
  );
}
export function listingAccountConflict(
  roles: readonly string[],
  accountType?: string | null,
) {
  return (
    (roles.includes("OWNER") || accountType === "OWNER") &&
    (roles.includes("BROKER") ||
      roles.includes("AGENCY_ADMIN") ||
      accountType === "BROKER")
  );
}
