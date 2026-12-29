import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { assertOwnerAccountAccess } from "@/modules/owner/service";

/** Every owner page checks for itself: the dashboard layout stays mounted and does not run again between pages. */
export async function requireOwner(path: string) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) notFound();
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) redirect(`/login?redirectTo=${encodeURIComponent(path)}`);
  let allowed = true;
  try {
    assertOwnerAccountAccess(actor);
  } catch {
    allowed = false;
  }
  if (!allowed) redirect("/dashboard");
  return actor;
}
