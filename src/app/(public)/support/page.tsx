import type { Metadata } from "next";
import { PublicContactSupportView } from "@/components/website/contact-support-views";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { SupportTicketCategoryValue } from "@/validations/website-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Support Desk | Submit & Track Support Tickets",
  description:
    "Open a structured support ticket with the property25 Support & Trust Desk for buyer, owner, or broker assistance.",
  alternates: { canonical: "/support" },
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; property?: string }>;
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

  const validCategories: SupportTicketCategoryValue[] = [
    "GENERAL_ENQUIRY",
    "TECHNICAL_SUPPORT",
    "PROPERTY_LISTING_HELP",
    "ACCOUNT_SUPPORT",
    "BROKER_AGENCY_SUPPORT",
    "BUILDER_SUPPORT",
    "BUSINESS_PARTNERSHIP",
    "REPORT_LISTING",
  ];
  const initialCategory = validCategories.includes(sp?.category as SupportTicketCategoryValue)
    ? (sp.category as SupportTicketCategoryValue)
    : "TECHNICAL_SUPPORT";

  return (
    <PublicContactSupportView
      initialCategory={initialCategory}
      initialPropertyRef={sp?.property ?? ""}
      defaultName={defaultName}
      defaultEmail={defaultEmail}
      isAuthenticated={actor.isAuthenticated}
      publicLaunchMode={isPublicLaunchMode()}
      contactEmail={process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? null}
      contactPhone={process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? null}
      breadcrumbs={[{ label: "Help Center", href: "/help" }, { label: "Support Desk" }]}
      eyebrow="Support & Moderation Desk"
      heading="property25 Customer Support Desk"
      subheading="Submit a technical, listing, or moderation request with a trackable reference code."
    />
  );
}
