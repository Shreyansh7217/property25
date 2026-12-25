import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property25 Account Settings Dev Preview",
  robots: { index: false, follow: false },
};

export default async function AccountSettingsDevPreviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string; role?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = (await searchParams) ?? {};
  const { AccountSettingsPreviewClient } = await import(
    "./account-preview-client"
  );

  return (
    <AccountSettingsPreviewClient
      initialTab={
        params.tab === "security" ||
        params.tab === "sessions" ||
        params.tab === "notifications"
          ? params.tab
          : "profile"
      }
      roleVariant={
        params.role === "broker" || params.role === "builder"
          ? params.role
          : "buyer"
      }
    />
  );
}
