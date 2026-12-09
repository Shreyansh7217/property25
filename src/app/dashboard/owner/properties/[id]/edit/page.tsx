import { notFound, redirect } from "next/navigation";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function OwnerPropertyEditRedirectPage({ params }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const { id } = await params;
  redirect(`/dashboard/properties/${encodeURIComponent(id)}/edit`);
}
