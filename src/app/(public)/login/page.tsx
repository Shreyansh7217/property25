import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/auth-screen";
import { getCurrentActor } from "@/lib/auth/session";
import { isAdminActor, isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { getAccountDestination } from "@/modules/auth/destination";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await getCurrentActor();
  if (actor.isAuthenticated) redirect(await getAccountDestination(actor));
  if (isPublicWaitlistMode() && !isAdminActor(actor)) redirect("/?register=1");
  return <AuthScreen mode="login" searchParams={searchParams} />;
}
