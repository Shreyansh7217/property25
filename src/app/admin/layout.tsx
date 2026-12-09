import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { getCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { listResolvedFeatures } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Super Admin Console",
    template: "%s | Super Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [resolved, actor] = await Promise.all([
    listResolvedFeatures(),
    getCurrentActor(),
  ]);

  const activeFeatureKeys = resolved.features
    .filter((f) => f.currentState === "ACTIVE")
    .map((f) => f.featureKey);

  let fullName = "Super Admin";
  let email: string | null = null;
  const roleLabel = (actor.activeRole ?? actor.roles[0] ?? "SUPER_ADMIN").replaceAll(
    "_",
    " "
  );

  if (actor.isAuthenticated && actor.userId && isDatabaseConfigured()) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: actor.userId },
        select: { fullName: true, email: true },
      });
      if (user?.fullName) fullName = user.fullName;
      if (user?.email) email = user.email;
    } catch {
      // Keep safe default profile label if DB lookup fails
    }
  }

  return (
    <AdminFeatureProvider
      initialActiveFeatureKeys={activeFeatureKeys}
      adminProfile={{ fullName, email, roleLabel }}
    >
      {children}
    </AdminFeatureProvider>
  );
}
