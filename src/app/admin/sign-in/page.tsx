import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/auth-screen";
import { getCurrentActor } from "@/lib/auth/session";
import { getAccountDestination } from "@/modules/auth/destination";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Administrator Sign In",
  robots: { index: false, follow: false },
};

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getCurrentActor();
  if (actor.isAuthenticated) redirect(await getAccountDestination(actor));
  return <AuthScreen mode="login" searchParams={searchParams} />;
}
