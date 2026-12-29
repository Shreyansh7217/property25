"use client";

import * as React from "react";
import { resolveBuyerNotificationHref } from "@/components/buyer/buyer-navigation";
import { isSafeNotificationDestination } from "@/components/customer-account/customer-account-utils";
import type { NotificationItemDto } from "@/modules/notifications/service";

const BuyerShellContext = React.createContext(false);

export function BuyerShellProvider({ children }: { children: React.ReactNode }) {
  return <BuyerShellContext.Provider value={true}>{children}</BuyerShellContext.Provider>;
}

/** True inside the buyer dashboard, where the sidebar already lists what page headers would repeat. */
export function useInBuyerShell(): boolean {
  return React.useContext(BuyerShellContext);
}

/** Notification links for the current workspace. Outside the buyer dashboard they are unchanged. */
export function useNotificationHref() {
  const buyer = useInBuyerShell();
  return React.useCallback(
    (item: Pick<NotificationItemDto, "actionUrl" | "metadata">): string | null => {
      if (!isSafeNotificationDestination(item.actionUrl)) return null;
      return buyer ? resolveBuyerNotificationHref(item) : item.actionUrl;
    },
    [buyer]
  );
}
