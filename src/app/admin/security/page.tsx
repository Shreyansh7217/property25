import type { Metadata } from "next";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import {
  AdminSecurityCenterConsole,
  type AdminSecurityCenterData,
  type SecurityCenterTab,
} from "@/components/admin/admin-security-center-console";
import { AdminShell } from "@/components/admin/admin-shell";
import { isAdminMfaOptInEnabled } from "@/lib/auth/mfa";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { PlatformRoleType } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Security Center & RBAC Governance | Property25 Super Admin",
  robots: { index: false, follow: false },
};

const INTERNAL_ADMIN_ROLES: Array<Exclude<PlatformRoleType, "GUEST">> = [
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
  "SUPPORT_STAFF",
];

async function loadSecurityCenterData(
  canViewUsers: boolean,
  canViewAuditLogs: boolean
): Promise<Omit<AdminSecurityCenterData, "actorRoles" | "canManageRoles" | "canViewAuditLogs" | "canManageSystemSettings">> {
  const mfaOptInEnabled = isAdminMfaOptInEnabled();
  if (!isDatabaseConfigured()) {
    return {
      mfaOptInEnabled,
      databaseConnected: false,
      staffAccounts: [],
      activeAdminSessions: [],
      recentSecurityEvents: [],
    };
  }

  try {
    const now = new Date();
    const [staffUsers, activeSessions, auditLogs] = await Promise.all([
      canViewUsers
        ? prisma.user.findMany({
            where: {
              deletedAt: null,
              roleAssignments: {
                some: {
                  role: { in: INTERNAL_ADMIN_ROLES },
                  status: "ACTIVE",
                },
              },
            },
            orderBy: [{ createdAt: "asc" }],
            take: 100,
            select: {
              id: true,
              fullName: true,
              email: true,
              status: true,
              emailVerifiedAt: true,
              lastLoginAt: true,
              createdAt: true,
              roleAssignments: {
                where: { status: "ACTIVE" },
                select: { role: true },
              },
              authSessions: {
                where: { revokedAt: null, expiresAt: { gt: now } },
                select: { id: true },
              },
            },
          })
        : Promise.resolve([]),
      canViewUsers
        ? prisma.authenticationSession.findMany({
            where: {
              revokedAt: null,
              expiresAt: { gt: now },
              user: {
                deletedAt: null,
                roleAssignments: {
                  some: {
                    role: { in: INTERNAL_ADMIN_ROLES },
                    status: "ACTIVE",
                  },
                },
              },
            },
            orderBy: [{ lastSeenAt: "desc" }],
            take: 50,
            select: {
              id: true,
              userId: true,
              activeRole: true,
              userAgent: true,
              createdAt: true,
              lastSeenAt: true,
              expiresAt: true,
              user: {
                select: { fullName: true, email: true },
              },
            },
          })
        : Promise.resolve([]),
      canViewAuditLogs
        ? prisma.auditLog.findMany({
            where: {
              entityType: {
                in: ["User", "FeatureFlag", "BusinessVerification", "CmsSiteSettings"],
              },
            },
            orderBy: [{ createdAt: "desc" }],
            take: 10,
            select: {
              id: true,
              action: true,
              entityType: true,
              entityId: true,
              createdAt: true,
              actor: { select: { fullName: true } },
            },
          })
        : Promise.resolve([]),
    ]);

    return {
      mfaOptInEnabled,
      databaseConnected: true,
      staffAccounts: staffUsers.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        status: u.status,
        roles: u.roleAssignments.map((r) => r.role as PlatformRoleType),
        emailVerified: Boolean(u.emailVerifiedAt),
        activeSessionCount: u.authSessions.length,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        createdAt: u.createdAt.toISOString(),
      })),
      activeAdminSessions: activeSessions.map((s) => ({
        id: s.id,
        userId: s.userId,
        userName: s.user.fullName,
        userEmail: s.user.email,
        activeRole: s.activeRole ?? null,
        userAgent: s.userAgent ?? null,
        createdAt: s.createdAt.toISOString(),
        lastSeenAt: s.lastSeenAt.toISOString(),
        expiresAt: s.expiresAt.toISOString(),
      })),
      recentSecurityEvents: auditLogs.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        actorName: a.actor?.fullName ?? "System",
        createdAt: a.createdAt.toISOString(),
      })),
    };
  } catch {
    return {
      mfaOptInEnabled,
      databaseConnected: false,
      staffAccounts: [],
      activeAdminSessions: [],
      recentSecurityEvents: [],
    };
  }
}

export default async function AdminSecurityCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Security Center & RBAC Governance" />;
    }
    throw error;
  }

  const params = await searchParams;
  const rawTab = (params.tab ?? "OVERVIEW").toUpperCase();
  const initialTab: SecurityCenterTab = [
    "OVERVIEW",
    "STAFF",
    "ROLES_MATRIX",
    "SESSIONS",
    "AUTH_POSTURE",
  ].includes(rawTab)
    ? (rawTab as SecurityCenterTab)
    : "OVERVIEW";

  const canViewUsers = hasPermission(actor, "admin:view_users");
  const canManageRoles = hasPermission(actor, "admin:manage_roles");
  const canViewAuditLogs = hasPermission(actor, "admin:view_audit_logs");
  const canManageSystemSettings = hasPermission(actor, "admin:manage_system_settings");

  const loaded = await loadSecurityCenterData(canViewUsers, canViewAuditLogs);

  const payload: AdminSecurityCenterData = {
    ...loaded,
    actorRoles: [...actor.roles],
    canManageRoles,
    canViewAuditLogs,
    canManageSystemSettings,
  };

  return (
    <AdminShell
      title="Security Center & Access Governance"
      eyebrow="Platform Security & RBAC"
      description="Inspect internal administrative staff accounts, authoritative server RBAC permissions, active opaque sessions, and authentication security posture."
    >
      <AdminSecurityCenterConsole data={payload} initialTab={initialTab} />
    </AdminShell>
  );
}
