import { redirect } from "next/navigation";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isBuyerDashboardEnabled } from "@/modules/auth/destination";

/**
 * The signed-in buyer for a dashboard page. The layout is not run again when the reader moves between
 * pages, so every page checks for itself.
 */
export async function requireBuyer(path: string) {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) redirect(`/login?redirectTo=${encodeURIComponent(path)}`);
  if (!["BUYER", "TENANT"].includes(actor.activeRole ?? "") || !(await isBuyerDashboardEnabled())) redirect("/dashboard");
  return actor;
}
