import { prisma } from "@/lib/db/client";
import type { Prisma } from "@/lib/db/types";

export const DEFAULT_BROKER_APPROVAL_REASON =
  "Broker access approved automatically under the default account policy.";
export function defaultBrokerVerification(
  details: Record<string, unknown> = {},
) {
  const now = new Date();
  return {
    type: "BROKER" as const,
    status: "VERIFIED" as const,
    submittedAt: now,
    reviewedAt: now,
    reviewedById: null,
    decisionReason: DEFAULT_BROKER_APPROVAL_REASON,
    details: JSON.parse(
      JSON.stringify({ ...details, approvalPolicy: "DEFAULT_BROKER_ACCESS" }),
    ) as Prisma.InputJsonValue,
  };
}

/** Brokers get access automatically, stored as VERIFIED. Only a record that did not come from that policy may be shown to the public as verified. */
export function isReviewedVerification(record: {
  status: string;
  decisionReason?: string | null;
}) {
  return record.status === "VERIFIED" && record.decisionReason !== DEFAULT_BROKER_APPROVAL_REASON;
}

/** Internal policy grant. Email verification and property moderation remain separate. */
export async function approveDefaultBrokerAccess(
  tx: Prisma.TransactionClient,
  userId: string,
  source: string,
) {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: {
      status: true,
      deletedAt: true,
      roles: true,
      profile: { select: { accountType: true } },
    },
  });
  if (
    !user ||
    user.deletedAt ||
    !["ACTIVE", "PENDING_VERIFICATION"].includes(user.status)
  )
    return { approved: false, changed: false, reason: "ACCOUNT_RESTRICTED" };
  const ownerRole = await tx.roleAssignment.findUnique({
    where: { userId_role: { userId, role: "OWNER" } },
    select: { status: true },
  });
  if (
    user.profile?.accountType === "OWNER" ||
    user.roles.includes("OWNER") ||
    ownerRole?.status === "ACTIVE"
  )
    return { approved: false, changed: false, reason: "ACCOUNT_TYPE_CONFLICT" };
  const existing = await tx.businessVerification.findUnique({
    where: { userId_type: { userId, type: "BROKER" } },
  });
  const assignment = await tx.roleAssignment.findUnique({
    where: { userId_role: { userId, role: "BROKER" } },
  });
  if (existing && ["REJECTED", "SUSPENDED"].includes(existing.status))
    return { approved: false, changed: false, reason: "ADMINISTRATOR_HOLD" };
  if (assignment?.status === "REVOKED" && existing?.status === "VERIFIED")
    return { approved: false, changed: false, reason: "ACCESS_REVOKED" };
  if (
    assignment?.status === "ACTIVE" &&
    existing?.status === "VERIFIED" &&
    user.roles.includes("BROKER")
  )
    return { approved: true, changed: false };
  const now = new Date();
  const oldDetails =
    existing?.details &&
    typeof existing.details === "object" &&
    !Array.isArray(existing.details)
      ? existing.details
      : {};
  const verification = await tx.businessVerification.upsert({
    where: { userId_type: { userId, type: "BROKER" } },
    create: { userId, ...defaultBrokerVerification(oldDetails) },
    update: {
      status: "VERIFIED",
      submittedAt: existing?.submittedAt ?? now,
      reviewedAt: now,
      reviewedById: null,
      decisionReason: DEFAULT_BROKER_APPROVAL_REASON,
      details: { ...oldDetails, approvalPolicy: "DEFAULT_BROKER_ACCESS" },
    },
  });
  await tx.roleAssignment.upsert({
    where: { userId_role: { userId, role: "BROKER" } },
    create: { userId, role: "BROKER", status: "ACTIVE", assignedAt: now },
    update: { status: "ACTIVE", assignedAt: now, revokedAt: null },
  });
  await tx.user.update({
    where: { id: userId },
    data: { roles: [...new Set([...user.roles, "BROKER"])] },
  });
  if (
    !user.profile ||
    ["BUYER", "TENANT", "BROKER"].includes(user.profile.accountType)
  )
    await tx.userProfile.upsert({
      where: { userId },
      create: { userId, accountType: "BROKER" },
      update: { accountType: "BROKER" },
    });
  await tx.authenticationSession.updateMany({
    where: { userId, revokedAt: null, activeRole: "BUYER" },
    data: { activeRole: "BROKER" },
  });
  await tx.auditLog.create({
    data: {
      actorId: null,
      action: "broker.access.automatically_approved",
      entityType: "BusinessVerification",
      entityId: verification.id,
      previousState: {
        status: existing?.status ?? null,
        assignmentStatus: assignment?.status ?? null,
      },
      nextState: {
        status: "VERIFIED",
        source,
        approvalPolicy: "DEFAULT_BROKER_ACCESS",
      },
    },
  });
  return { approved: true, changed: true };
}
export async function approveExistingBrokerAccounts(apply = false) {
  const [profiles, assignments, brokers, legacyUsers] = await Promise.all([
    prisma.userProfile.findMany({
      where: { accountType: "BROKER" },
      select: { userId: true },
    }),
    prisma.roleAssignment.findMany({
      where: { role: "BROKER" },
      select: { userId: true },
    }),
    prisma.brokerProfile.findMany({ select: { userId: true } }),
    prisma.user.findMany({
      where: { roles: { has: "BROKER" } },
      select: { id: true },
    }),
  ]);
  const userIds = [
    ...new Set(
      [...profiles, ...assignments, ...brokers]
        .map((row) => row.userId)
        .concat(legacyUsers.map((user) => user.id)),
    ),
  ];
  const results: {
    approved: number;
    unchanged: number;
    skipped: Record<string, number>;
    candidates: number;
    applied: boolean;
  } = {
    approved: 0,
    unchanged: 0,
    skipped: {},
    candidates: userIds.length,
    applied: apply,
  };
  if (!apply) return results;
  for (const userId of userIds) {
    const result = await prisma.$transaction((tx) =>
      approveDefaultBrokerAccess(tx, userId, "existing_account_migration"),
    );
    if (result.approved) {
      if (result.changed) results.approved++;
      else results.unchanged++;
    } else {
      const reason = result.reason ?? "INELIGIBLE";
      results.skipped[reason] = (results.skipped[reason] ?? 0) + 1;
    }
  }
  return results;
}
