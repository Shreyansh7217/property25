"use client";

import * as React from "react";

export interface AdminPageMeta {
  title: string;
  eyebrow: string;
}

export interface AdminFrameContextValue {
  setPageMeta: (meta: AdminPageMeta) => void;
  activeFeatureKeys: ReadonlySet<string>;
}

/** Present when a page is drawn inside the admin layout's sidebar and header. */
export const AdminFrameContext = React.createContext<AdminFrameContextValue | null>(null);

export function useAdminFrame(): AdminFrameContextValue | null {
  return React.useContext(AdminFrameContext);
}
