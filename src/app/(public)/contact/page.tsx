import type { Metadata } from "next";
import { PublicContactSupportView } from "@/components/website/contact-support-views";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us | Customer Support & Operations Desk",
  description:
    "Contact property25 for buyer, tenant, owner, and broker support, listing moderation, or privacy inquiries.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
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
      initialCategory="GENERAL_ENQUIRY"
      defaultName={defaultName}
      defaultEmail={defaultEmail}
      isAuthenticated={actor.isAuthenticated}
      publicLaunchMode={isPublicLaunchMode()}
      contactEmail={process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? null}
      contactPhone={process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? null}
      breadcrumbs={[{ label: "Contact Us" }]}
      eyebrow="Contact property25"
      heading="Let's Find the Right Way Forward."
      subheading="Reach our Support, Listing Moderation, or Grievance Operations team. Every inquiry receives a persisted reference number."
    />
  );
}
