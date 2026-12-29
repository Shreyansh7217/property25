import * as React from "react";
import { after } from "next/server";
import { BuyerFrame } from "@/components/buyer/buyer-frame-loader";
import { browserHistoryKey } from "@/lib/account/browser-history-key";
import type { AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { capturePotentialLead } from "@/modules/accounts/leads";
import { canReadRestrictedProperty } from "@/modules/accounts/phone";
import { getCachedSavedPropertyIds } from "@/modules/properties/saved-property-service";

/** The frame around every buyer page. It stays mounted while the reader moves between them. */
export async function BuyerDashboard({ actor, children }: { actor: AuthorizationActor; children: React.ReactNode }) {
  const userId = actor.userId!;
  const [account, unread, savedIds, canSeePhotos] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { fullName: true, email: true, avatarUrl: true } }),
    prisma.notification.count({ where: { userId, readAt: null, archivedAt: null } }).catch(() => 0),
    getCachedSavedPropertyIds(actor),
    canReadRestrictedProperty(actor),
  ]);
  after(() =>
    capturePotentialLead(userId).catch(() => {
      console.error("[leads] The visit could not be recorded.");
    })
  );

  return (
    <BuyerFrame
      accountKey={browserHistoryKey(userId)}
      canSeePhotos={canSeePhotos}
      savedIds={savedIds}
      fullName={account?.fullName ?? "My account"}
      email={account?.email ?? ""}
      avatarUrl={account?.avatarUrl}
      roles={actor.roles}
      activeRole={actor.activeRole ?? null}
      unreadNotifications={unread}
    >
      {children}
    </BuyerFrame>
  );
}
