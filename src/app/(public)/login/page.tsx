import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/auth-screen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };
export default function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <AuthScreen mode="login" searchParams={searchParams} />;
}
