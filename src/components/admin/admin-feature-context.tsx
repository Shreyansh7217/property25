"use client";

import * as React from "react";
import {
  buildAdminActorPermissionContext,
  type AdminActorPermissionContext,
} from "@/lib/admin/super-admin-feature-registry";
import type { PermissionCode } from "@/lib/auth/rbac";
import { FEATURE_REGISTRY } from "@/modules/features/registry";
import type { PlatformRoleType } from "@/types";

export interface AdminActorProfile {
  fullName: string;
  email: string | null;
  roleLabel: string;
  roles?: readonly PlatformRoleType[];
  permissions?: readonly PermissionCode[];
}

const DEFAULT_ACTIVE_KEYS = FEATURE_REGISTRY.filter(
  (item) => item.isProtectedCore || item.defaultLaunchState === "ACTIVE"
).map((item) => item.featureKey);

const DEFAULT_ADMIN_PROFILE: AdminActorProfile = {
  fullName: "Super Admin",
  email: null,
  roleLabel: "SUPER ADMIN",
  roles: ["SUPER_ADMIN"],
};

interface AdminContextValue {
  initialActiveFeatureKeys: readonly string[];
  adminProfile: AdminActorProfile;
  permissionContext: AdminActorPermissionContext;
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
  const permissionContext = React.useMemo(
    () =>
      buildAdminActorPermissionContext({
        roles: adminProfile.roles,
        permissions: adminProfile.permissions,
      }),
    [adminProfile.roles, adminProfile.permissions]
  );

  const value = React.useMemo(
    () => ({ initialActiveFeatureKeys, adminProfile, permissionContext }),
    [initialActiveFeatureKeys, adminProfile, permissionContext]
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

export function useAdminPermissionContext(): AdminActorPermissionContext {
  const fromContext = React.useContext(AdminFeatureContext);
  return fromContext?.permissionContext ?? buildAdminActorPermissionContext();
}
