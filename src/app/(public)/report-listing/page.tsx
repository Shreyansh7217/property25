import type { Metadata } from "next";
import { PublicContactSupportView } from "@/components/website/contact-support-views";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Report a Suspicious or Inaccurate Listing | property25 Trust & Safety" },
  description:
    "Flag inaccurate property pricing, duplicate listings, unauthorized photographs, or policy violations on property25.",
  alternates: { canonical: "/report-listing" },
};

export default async function ReportListingPage({
  searchParams,
}: {
  searchParams: Promise<{ property?: string }>;
}) {
  const sp = await searchParams;
  const actor = await getCurrentActor();
  let defaultName = "";
  let defaultEmail = "";

  if (actor.isAuthenticated && actor.userId && isDatabaseConfigured()) {
    const user = await prisma.user.findUnique({
      where: { id: actor.userId },
      select: { fullName: true, email: true },
    });
    defaultName = user?.fullName ?? "";
    defaultEmail = user?.email ?? "";
  }

  return (
    <PublicContactSupportView
      initialCategory="REPORT_LISTING"
      initialPropertyRef={sp?.property ?? ""}
      defaultName={defaultName}
      defaultEmail={defaultEmail}
      isAuthenticated={actor.isAuthenticated}
      publicLaunchMode={isPublicLaunchMode()}
      contactEmail={process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? null}
      contactPhone={process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? null}
      breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Report a Listing" }]}
      eyebrow="Trust & Listing Moderation"
      heading="Report a Suspicious or Inaccurate Listing"
      subheading="Help keep property25 accurate. Listing reports are routed as HIGH priority to our Moderation & Trust Desk."
    />
  );
}
