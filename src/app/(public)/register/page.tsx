import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/auth-screen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };
export default function RegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <AuthScreen mode="register" searchParams={searchParams} />;
}
