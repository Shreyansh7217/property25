"use client";

import * as React from "react";
import { FEATURE_REGISTRY } from "@/modules/features/registry";

export interface AdminActorProfile {
  fullName: string;
  email: string | null;
  roleLabel: string;
}

const DEFAULT_ACTIVE_KEYS = FEATURE_REGISTRY.filter(
  (item) => item.isProtectedCore || item.defaultLaunchState === "ACTIVE"
).map((item) => item.featureKey);

const DEFAULT_ADMIN_PROFILE: AdminActorProfile = {
  fullName: "Super Admin",
  email: null,
  roleLabel: "SUPER ADMIN",
};

interface AdminContextValue {
  initialActiveFeatureKeys: readonly string[];
  adminProfile: AdminActorProfile;
}

const AdminFeatureContext = React.createContext<AdminContextValue | null>(null);

export function AdminFeatureProvider({
  initialActiveFeatureKeys,
  adminProfile = DEFAULT_ADMIN_PROFILE,
  children,
}: {
  initialActiveFeatureKeys: readonly string[];
  adminProfile?: AdminActorProfile;
  children: React.ReactNode;
}) {
  const value = React.useMemo(
    () => ({ initialActiveFeatureKeys, adminProfile }),
    [initialActiveFeatureKeys, adminProfile]
  );

  return (
    <AdminFeatureContext.Provider value={value}>
      {children}
    </AdminFeatureContext.Provider>
  );
}

export function useInitialActiveFeatureKeys(): readonly string[] {
  const fromContext = React.useContext(AdminFeatureContext);
  return fromContext?.initialActiveFeatureKeys ?? DEFAULT_ACTIVE_KEYS;
}

export function useAdminProfile(): AdminActorProfile {
  const fromContext = React.useContext(AdminFeatureContext);
  return fromContext?.adminProfile ?? DEFAULT_ADMIN_PROFILE;
}
