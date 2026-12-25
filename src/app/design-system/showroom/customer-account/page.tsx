import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property25 Customer Account Dev Preview",
  robots: { index: false, follow: false },
};

export default async function CustomerAccountDevPreviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string; empty?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = (await searchParams) ?? {};
  const { CustomerAccountPreviewClient } = await import(
    "./customer-account-preview-client"
  );

  return (
    <CustomerAccountPreviewClient
      initialTab={
        params.tab === "saved" ||
        params.tab === "enquiries" ||
        params.tab === "notifications"
          ? params.tab
          : "overview"
      }
      emptyMode={params.empty === "1"}
    />
  );
}
