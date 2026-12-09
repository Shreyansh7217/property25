import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function BuilderDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  return <>{children}</>;
}
