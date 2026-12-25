import type { Metadata } from "next";
import { canReadRestrictedProperty } from "@/modules/accounts/phone";
import { isPropertyViewerContext } from "@/lib/auth/viewer-context";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { safeRedirectPath } from "@/validations/auth";
import { PhoneCompletion } from "@/components/auth/phone-completion";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Complete Profile & Mobile Verification",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeRedirectPath((await searchParams).next, "/properties");
  const actor = await getCurrentActor();
  if (!actor.userId) redirect(`/login?redirectTo=${encodeURIComponent(next)}`);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: actor.userId },
    select: { fullName: true, email: true, phone: true, phoneVerifiedAt: true },
  });
  if (await canReadRestrictedProperty(actor)) redirect(next);
  return (
    <PhoneCompletion
      name={user.fullName}
      email={user.email}
      initialPhone={user.phone ?? ""}
      next={next}
      requireOtp={!isPropertyViewerContext(actor)}
    />
  );
}
