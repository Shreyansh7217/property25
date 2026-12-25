import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BrokerLeadCrmPreviewClient } from "./broker-lead-crm-preview-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Broker Lead CRM Preview (Dev Only) | property25",
  robots: { index: false, follow: false },
};

export default async function BrokerLeadCrmShowroomPage({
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
    rawMode === "staff" ||
    rawMode === "empty" ||
    rawMode === "detail" ||
    rawMode === "loading"
      ? rawMode
      : "populated";
  const rawCollapsed = Array.isArray(sp.collapsed) ? sp.collapsed[0] : sp.collapsed;

  return (
    <BrokerLeadCrmPreviewClient
      mode={mode}
      initialCollapsed={rawCollapsed === "1"}
    />
  );
}
