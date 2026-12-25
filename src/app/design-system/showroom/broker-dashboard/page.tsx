import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BrokerDashboardPreviewClient } from "./broker-dashboard-preview-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker Dashboard Preview (Dev Only) | property25",
  robots: { index: false, follow: false },
};

export default async function BrokerDashboardShowroomPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const sp = await searchParams;
  const rawMode = Array.isArray(sp.mode) ? sp.mode[0] : sp.mode;
  const mode =
    rawMode === "empty" || rawMode === "pending" ? rawMode : "populated";
  const rawCollapsed = Array.isArray(sp.collapsed) ? sp.collapsed[0] : sp.collapsed;
  const initialCollapsed = rawCollapsed === "1";
  const rawPath = Array.isArray(sp.path) ? sp.path[0] : sp.path;
  const initialPathname =
    typeof rawPath === "string" && rawPath.startsWith("/dashboard/broker")
      ? rawPath
      : "/dashboard/broker";

  return (
    <BrokerDashboardPreviewClient
      mode={mode}
      initialCollapsed={initialCollapsed}
      initialPathname={initialPathname}
    />
  );
}
