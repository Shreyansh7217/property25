import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/auth-screen";
import { isPublicWaitlistMode } from "@/lib/config/launch-mode";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };
export default function RegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (isPublicWaitlistMode()) redirect("/?register=1");
  return <AuthScreen mode="register" searchParams={searchParams} />;
}
