import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/auth-screen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false } };
export default function ForgotPasswordPage() { return <AuthScreen mode="forgot-password" />; }
