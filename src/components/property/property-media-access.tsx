"use client";

import * as React from "react";
import type { PropertyMediaAccess } from "@/lib/property/listing-media";

const PropertyMediaAccessContext = React.createContext<PropertyMediaAccess>("login");

/** Tells listing cards whether this visitor may load listing photographs. The photo route decides again. */
export function PropertyMediaAccessProvider({
  access,
  children,
}: {
  access: PropertyMediaAccess;
  children: React.ReactNode;
}) {
  return (
    <PropertyMediaAccessContext.Provider value={access}>{children}</PropertyMediaAccessContext.Provider>
  );
}

export function usePropertyMediaAccess(): PropertyMediaAccess {
  return React.useContext(PropertyMediaAccessContext);
}
