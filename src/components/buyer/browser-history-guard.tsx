"use client";

import * as React from "react";
import { claimBrowserHistory } from "@/lib/account/browser-history-owner";

/** Render inside CompareProvider: a child's effect runs before the provider reads its storage. */
export function BrowserHistoryGuard({ accountKey }: { accountKey: string }) {
  React.useEffect(() => {
    claimBrowserHistory(accountKey);
  }, [accountKey]);
  return null;
}
