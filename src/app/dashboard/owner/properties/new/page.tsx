import { notFound, redirect } from "next/navigation";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export default async function OwnerNewPropertyRedirectPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  redirect("/post-property");
}
