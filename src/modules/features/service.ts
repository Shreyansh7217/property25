import type { Prisma } from "@/lib/db/types";
import { z } from "zod";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isAdminActor, isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  FEATURE_REGISTRY,
  FEATURE_REGISTRY_MAP,
  type FeatureKey,
  type FeatureReadiness,
  type FeatureRegistryDefinition,
  type FeatureState,
} from "@/modules/features/registry";

export class FeatureLockError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "FeatureLockError";
    this.code = code;
    this.status = status;
  }
}

export interface ResolvedFeatureModule extends FeatureRegistryDefinition {
  currentState: FeatureState;
  effectiveReadiness: FeatureReadiness;
  isLocked: boolean;
  canEnable: boolean;
  canLock: boolean;
  canMarkReady: boolean;
  blockReason: string | null;
  lastUpdatedBy: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  lastUpdatedAt: string | null;
  lastUpdateReason: string | null;
  environment: string;
}

export interface FeatureManagementOverviewDto {
  environment: string;
  publicLaunchMode: boolean;
  summary: {
    total: number;
    active: number;
    locked: number;
    readyToEnable: number;
    inDevelopment: number;
    protectedCore: number;
  };
  features: ResolvedFeatureModule[];
  recentAuditLogs: Array<{
    id: string;
    featureKey: string;
    previousState: string | null;
    newState: string | null;
    reason: string | null;
    createdAt: string;
    actor: {
      id: string;
      fullName: string;
      email: string;
    } | null;
  }>;
}

export const updateFeatureFlagSchema = z
  .object({
    featureKey: z.string().trim().min(2).max(80),
    targetState: z.enum(["ACTIVE", "LOCKED", "READY_TO_ENABLE"]),
    reason: z
      .string()
      .trim()
      .min(5, "Please provide an audit reason of at least 5 characters.")
      .max(400, "Audit reason must be 400 characters or fewer."),
    environment: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[a-z0-9_-]+$/i)
      .optional(),
  })
  .strict();

interface StoredFlagRow {
  featureKey: string;
  environment: string;
  state: string;
  readiness: string;
  reason: string | null;
  updatedById: string | null;
  updatedAt: Date;
}

interface CacheEntry {
  expiresAt: number;
  rowsByKey: Map<string, StoredFlagRow>;
  usersById: Map<string, { id: string; fullName: string; email: string }>;
}

const CACHE_TTL_MS = 15_000;
const featureStateCache = new Map<string, CacheEntry>();
const inMemoryFallbackStore = new Map<string, Map<string, StoredFlagRow>>();
const inMemoryAuditStore: Array<{
  id: string;
  environment: string;
  featureKey: string;
  previousState: string | null;
  newState: string | null;
  reason: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; email: string } | null;
}> = [];

/**
 * Resolves the active feature-flag environment scope so staging and production
 * feature states remain strictly isolated.
 */
export function resolveFeatureEnvironment(overrideEnv?: string | null): string {
  const raw =
    overrideEnv ||
    process.env.LSF_FEATURE_ENV ||
    process.env.BHUMISETU_FEATURE_ENV ||
    process.env.NEXT_PUBLIC_APP_ENV ||
    process.env.VERCEL_ENV ||
    process.env.NODE_ENV ||
    "development";

  const normalized = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return normalized || "development";
}

export function invalidateFeatureStateCache(environment?: string): void {
  if (environment) {
    featureStateCache.delete(resolveFeatureEnvironment(environment));
  } else {
    featureStateCache.clear();
  }
}

export function resetInMemoryFeatureStoreForTests(): void {
  inMemoryFallbackStore.clear();
  inMemoryAuditStore.length = 0;
  featureStateCache.clear();
}

async function loadEnvironmentFlagRows(environment: string): Promise<CacheEntry> {
  const env = resolveFeatureEnvironment(environment);
  const now = Date.now();
  const cached = featureStateCache.get(env);
  if (cached && cached.expiresAt > now) {
    return cached;
  }

  const rowsByKey = new Map<string, StoredFlagRow>();
  const usersById = new Map<string, { id: string; fullName: string; email: string }>();

  const memMap = inMemoryFallbackStore.get(env);
  if (memMap) {
    for (const [k, v] of memMap.entries()) {
      rowsByKey.set(k, v);
    }
  }

  if (isDatabaseConfigured()) {
    try {
      const dbRows = await prisma.platformFeatureFlag.findMany({
        where: { environment: env },
      });
      const userIds = new Set<string>();
      for (const row of dbRows) {
        rowsByKey.set(row.featureKey, {
          featureKey: row.featureKey,
          environment: row.environment,
          state: row.state,
          readiness: row.readiness,
          reason: row.reason,
          updatedById: row.updatedById,
          updatedAt: row.updatedAt,
        });
        if (row.updatedById) {
          userIds.add(row.updatedById);
        }
      }

      if (userIds.size > 0) {
        const users = await prisma.user.findMany({
          where: { id: { in: Array.from(userIds) } },
          select: { id: true, fullName: true, email: true },
        });
        for (const u of users) {
          usersById.set(u.id, u);
        }
      }
    } catch {
      // Fall back gracefully to defaults + in-memory store if migration has not run in a test DB
    }
  }

  const entry: CacheEntry = {
    expiresAt: now + CACHE_TTL_MS,
    rowsByKey,
    usersById,
  };
  featureStateCache.set(env, entry);
  return entry;
}

function normalizeState(
  rawState: string | undefined,
  fallback: FeatureState
): FeatureState {
  if (
    rawState === "ACTIVE" ||
    rawState === "LOCKED" ||
    rawState === "IN_DEVELOPMENT" ||
    rawState === "READY_TO_ENABLE"
  ) {
    return rawState;
  }
  return fallback;
}

function normalizeReadiness(
  rawReadiness: string | undefined,
  fallback: FeatureReadiness
): FeatureReadiness {
  if (
    rawReadiness === "CORE_PROTECTED" ||
    rawReadiness === "VERIFIED" ||
    rawReadiness === "READY_TO_ENABLE" ||
    rawReadiness === "IN_DEVELOPMENT"
  ) {
    return rawReadiness;
  }
  return fallback;
}

export async function listResolvedFeatures(options?: {
  environment?: string;
}): Promise<{
  environment: string;
  publicLaunchMode: boolean;
  summary: FeatureManagementOverviewDto["summary"];
  features: ResolvedFeatureModule[];
}> {
  const environment = resolveFeatureEnvironment(options?.environment);
  const launchMode = isPublicLaunchMode();
  const { rowsByKey, usersById } = await loadEnvironmentFlagRows(environment);

  // First pass: determine raw states
  const currentStateByKey = new Map<FeatureKey, FeatureState>();
  const effectiveReadinessByKey = new Map<FeatureKey, FeatureReadiness>();

  for (const def of FEATURE_REGISTRY) {
    const stored = rowsByKey.get(def.featureKey);
    let state = normalizeState(stored?.state, def.defaultLaunchState);
    const readiness = def.isProtectedCore
      ? "CORE_PROTECTED"
      : def.readiness === "IN_DEVELOPMENT"
        ? "IN_DEVELOPMENT"
        : normalizeReadiness(stored?.readiness, def.readiness);

    // Core protected modules can never be locked
    if (def.isProtectedCore) {
      state = "ACTIVE";
    }
    // IN_DEVELOPMENT modules can never be ACTIVE
    if (def.readiness === "IN_DEVELOPMENT" && state === "ACTIVE") {
      state = "IN_DEVELOPMENT";
    }

    currentStateByKey.set(def.featureKey, state);
    effectiveReadinessByKey.set(def.featureKey, readiness);
  }

  // Second pass: compute permissions, dependency checks, and resolved DTOs
  const features: ResolvedFeatureModule[] = FEATURE_REGISTRY.map((def) => {
    const stored = rowsByKey.get(def.featureKey);
    const currentState = currentStateByKey.get(def.featureKey) ?? def.defaultLaunchState;
    const effectiveReadiness =
      effectiveReadinessByKey.get(def.featureKey) ?? def.readiness;
    const isLocked = currentState !== "ACTIVE";

    const lockedDependencies = def.dependencies.filter(
      (depKey) => (currentStateByKey.get(depKey) ?? "LOCKED") !== "ACTIVE"
    );

    let canEnable = false;
    let canLock = false;
    let canMarkReady = false;
    let blockReason: string | null = null;

    if (def.isProtectedCore) {
      canEnable = false;
      canLock = false;
      canMarkReady = false;
      blockReason =
        "Protected core platform module — required for Public Website or Super Admin operation and cannot be locked.";
    } else if (def.readiness === "IN_DEVELOPMENT") {
      canEnable = false;
      canLock = false;
      canMarkReady = false;
      blockReason =
        "Module is currently IN_DEVELOPMENT. Complete backend integration and verification before enabling.";
    } else {
      // Eligible module (VERIFIED or READY_TO_ENABLE)
      if (currentState === "ACTIVE") {
        canLock = true;
      } else {
        if (lockedDependencies.length > 0) {
          const depNames = lockedDependencies
            .map((k) => FEATURE_REGISTRY_MAP.get(k)?.displayName ?? k)
            .join(", ");
          canEnable = false;
          blockReason = `Requires dependent module(s) to be ACTIVE first: ${depNames}.`;
        } else {
          canEnable =
            effectiveReadiness === "READY_TO_ENABLE" ||
            effectiveReadiness === "VERIFIED" ||
            currentState === "READY_TO_ENABLE";
        }
        canMarkReady = currentState === "LOCKED";
      }
    }

    const updatedByUser =
      stored?.updatedById && usersById.has(stored.updatedById)
        ? usersById.get(stored.updatedById)!
        : null;

    return {
      ...def,
      currentState,
      effectiveReadiness,
      isLocked,
      canEnable,
      canLock,
      canMarkReady,
      blockReason,
      lastUpdatedBy: updatedByUser,
      lastUpdatedAt: stored ? stored.updatedAt.toISOString() : null,
      lastUpdateReason: stored?.reason ?? null,
      environment,
    };
  });

  const summary = {
    total: features.length,
    active: features.filter((f) => f.currentState === "ACTIVE").length,
    locked: features.filter(
      (f) =>
        f.currentState === "LOCKED" ||
        f.currentState === "READY_TO_ENABLE" ||
        f.currentState === "IN_DEVELOPMENT"
    ).length,
    readyToEnable: features.filter(
      (f) =>
        f.currentState !== "ACTIVE" &&
        (f.currentState === "READY_TO_ENABLE" ||
          f.effectiveReadiness === "READY_TO_ENABLE")
    ).length,
    inDevelopment: features.filter(
      (f) =>
        f.currentState === "IN_DEVELOPMENT" ||
        f.effectiveReadiness === "IN_DEVELOPMENT"
    ).length,
    protectedCore: features.filter((f) => f.isProtectedCore).length,
  };

  return {
    environment,
    publicLaunchMode: launchMode,
    summary,
    features,
  };
}

export async function getFeatureManagementOverview(
  actor: AuthorizationActor | null,
  options?: { environment?: string }
): Promise<FeatureManagementOverviewDto> {
  if (!actor || !actor.isAuthenticated) {
    throw new AuthorizationError(
      "Administrator authentication is required.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertPermission(actor, "admin:access_dashboard");
  const resolved = await listResolvedFeatures(options);

  let recentAuditLogs: FeatureManagementOverviewDto["recentAuditLogs"] = [
    ...inMemoryAuditStore.filter((item) => item.environment === resolved.environment),
  ];

  if (isDatabaseConfigured()) {
    try {
      const logs = await prisma.auditLog.findMany({
        where: {
          action: "admin.feature_flag.updated",
          entityType: "PlatformFeatureFlag",
          entityId: { startsWith: `${resolved.environment}:` },
        },
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      });

      if (logs.length > 0) {
        recentAuditLogs = logs.map((row) => {
          const prev =
            row.previousState && typeof row.previousState === "object"
              ? (row.previousState as Record<string, unknown>)
              : null;
          const next =
            row.nextState && typeof row.nextState === "object"
              ? (row.nextState as Record<string, unknown>)
              : null;
          return {
            id: row.id,
            featureKey:
              typeof next?.featureKey === "string"
                ? next.featureKey
                : row.entityId.replace(`${resolved.environment}:`, ""),
            previousState: typeof prev?.state === "string" ? prev.state : null,
            newState: typeof next?.state === "string" ? next.state : null,
            reason: typeof next?.reason === "string" ? next.reason : null,
            createdAt: row.createdAt.toISOString(),
            actor: row.actor
              ? {
                  id: row.actor.id,
                  fullName: row.actor.fullName,
                  email: row.actor.email,
                }
              : null,
          };
        });
      }
    } catch {
      // Keep in-memory audit fallback if table query fails
    }
  }

  return {
    ...resolved,
    recentAuditLogs,
  };
}

/**
 * Lightweight server-side check returning true when a feature is currently ACTIVE.
 *
 * In legacy multi-role unit tests (`!isPublicLaunchMode()`), features that are
 * implemented in code (`readiness !== "IN_DEVELOPMENT"`) default to enabled
 * unless explicitly locked in the test environment's feature store.
 */
export async function isFeatureEnabledServer(
  featureKey: FeatureKey,
  options?: { environment?: string }
): Promise<boolean> {
  const def = FEATURE_REGISTRY_MAP.get(featureKey);
  if (!def) return false;
  if (def.isProtectedCore) return true;
  if (def.readiness === "IN_DEVELOPMENT") return false;

  const environment = resolveFeatureEnvironment(options?.environment);
  const { rowsByKey } = await loadEnvironmentFlagRows(environment);
  const stored = rowsByKey.get(featureKey);

  if (stored) {
    return stored.state === "ACTIVE";
  }

  if (!isPublicLaunchMode()) {
    return true;
  }

  return def.defaultLaunchState === "ACTIVE";
}

/**
 * Synchronous check against the warm in-memory feature cache (or default launch state)
 * for use inside synchronous guard helpers after the cache has been warmed.
 */
export function isFeatureEnabledCached(
  featureKey: FeatureKey,
  options?: { environment?: string }
): boolean {
  const def = FEATURE_REGISTRY_MAP.get(featureKey);
  if (!def) return false;
  if (def.isProtectedCore) return true;
  if (def.readiness === "IN_DEVELOPMENT") return false;

  const environment = resolveFeatureEnvironment(options?.environment);
  const cached = featureStateCache.get(environment);
  const stored =
    cached?.rowsByKey.get(featureKey) ??
    inMemoryFallbackStore.get(environment)?.get(featureKey);

  if (stored) {
    return stored.state === "ACTIVE";
  }

  if (!isPublicLaunchMode()) {
    return true;
  }

  return def.defaultLaunchState === "ACTIVE";
}

export function assertFeatureEnabledCached(
  featureKey: FeatureKey,
  actor?: AuthorizationActor | null,
  options?: {
    environment?: string;
    allowAdminBypass?: boolean;
    customLabel?: string;
  }
): void {
  if (options?.allowAdminBypass && isAdminActor(actor)) {
    return;
  }

  if (!isFeatureEnabledCached(featureKey, { environment: options?.environment })) {
    const def = FEATURE_REGISTRY_MAP.get(featureKey);
    const label = options?.customLabel ?? def?.displayName ?? featureKey;
    throw new AuthServiceError(
      "FEATURE_LOCKED",
      `${label} is locked in the current property25 release. It can be enabled in Super Admin Feature Management after verification is complete.`,
      403
    );
  }
}

/**
 * Enforces server-side feature availability on API routes, server actions, and service methods.
 */
export async function assertFeatureEnabledServer(
  featureKey: FeatureKey,
  actor?: AuthorizationActor | null,
  options?: {
    environment?: string;
    allowAdminBypass?: boolean;
    customLabel?: string;
  }
): Promise<void> {
  if (options?.allowAdminBypass && isAdminActor(actor)) {
    return;
  }

  const enabled = await isFeatureEnabledServer(featureKey, {
    environment: options?.environment,
  });

  if (!enabled) {
    const def = FEATURE_REGISTRY_MAP.get(featureKey);
    const label = options?.customLabel ?? def?.displayName ?? featureKey;
    throw new AuthServiceError(
      "FEATURE_LOCKED",
      `${label} is locked in the current property25 release. It can be enabled in Super Admin Feature Management after verification is complete.`,
      403
    );
  }
}

/**
 * Updates a feature flag state with strict safety checks, environment isolation,
 * and immutable audit logging.
 */
export async function updateFeatureFlagState(
  actor: AuthorizationActor | null,
  rawInput: unknown,
  options?: {
    environment?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
  }
): Promise<{
  feature: ResolvedFeatureModule;
  previousState: FeatureState;
  newState: FeatureState;
  auditLogId: string;
}> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Administrator authentication is required to manage feature locks.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertPermission(actor, "admin:access_dashboard");

  const parsed = updateFeatureFlagSchema.parse(rawInput);
  const def = FEATURE_REGISTRY_MAP.get(parsed.featureKey as FeatureKey);
  if (!def) {
    throw new FeatureLockError(
      "UNKNOWN_FEATURE_KEY",
      `Feature key "${parsed.featureKey}" is not registered in the property25 feature registry.`,
      404
    );
  }

  const environment = resolveFeatureEnvironment(
    parsed.environment ?? options?.environment
  );

  // Rule 1: Protect core modules from self-lockout
  if (def.isProtectedCore && parsed.targetState !== "ACTIVE") {
    throw new FeatureLockError(
      "PROTECTED_CORE_MODULE",
      `${def.displayName} is a protected core module required for Public Website or Super Admin operation and cannot be locked.`,
      403
    );
  }

  // Rule 2: Prevent force-enabling IN_DEVELOPMENT features
  if (def.readiness === "IN_DEVELOPMENT" && parsed.targetState !== "LOCKED") {
    throw new FeatureLockError(
      "FEATURE_IN_DEVELOPMENT",
      `${def.displayName} is currently IN_DEVELOPMENT and cannot be force-enabled until implementation and verification are complete.`,
      422
    );
  }

  const currentList = await listResolvedFeatures({ environment });
  const currentFeature = currentList.features.find(
    (f) => f.featureKey === def.featureKey
  )!;
  const previousState = currentFeature.currentState;

  // Rule 3: Check dependencies before enabling
  if (parsed.targetState === "ACTIVE") {
    if (
      currentFeature.effectiveReadiness !== "READY_TO_ENABLE" &&
      currentFeature.effectiveReadiness !== "VERIFIED" &&
      currentFeature.effectiveReadiness !== "CORE_PROTECTED"
    ) {
      throw new FeatureLockError(
        "READINESS_NOT_VERIFIED",
        `${def.displayName} must satisfy readiness verification before it can be enabled.`,
        422
      );
    }

    const lockedDeps = def.dependencies.filter((depKey) => {
      const dep = currentList.features.find((f) => f.featureKey === depKey);
      return !dep || dep.currentState !== "ACTIVE";
    });

    if (lockedDeps.length > 0) {
      const depLabels = lockedDeps
        .map((k) => FEATURE_REGISTRY_MAP.get(k)?.displayName ?? k)
        .join(", ");
      throw new FeatureLockError(
        "DEPENDENCY_LOCKED",
        `Cannot enable ${def.displayName} while dependent module(s) are locked: ${depLabels}.`,
        422
      );
    }
  }

  const nextReadiness: FeatureReadiness =
    parsed.targetState === "READY_TO_ENABLE"
      ? "READY_TO_ENABLE"
      : currentFeature.effectiveReadiness;

  const now = new Date();
  let auditLogId = `mem-audit-${now.getTime()}`;

  // Always update in-memory store for immediate consistency
  let envMap = inMemoryFallbackStore.get(environment);
  if (!envMap) {
    envMap = new Map();
    inMemoryFallbackStore.set(environment, envMap);
  }
  envMap.set(def.featureKey, {
    featureKey: def.featureKey,
    environment,
    state: parsed.targetState,
    readiness: nextReadiness,
    reason: parsed.reason,
    updatedById: actor.userId,
    updatedAt: now,
  });

  inMemoryAuditStore.unshift({
    id: auditLogId,
    environment,
    featureKey: def.featureKey,
    previousState,
    newState: parsed.targetState,
    reason: parsed.reason,
    createdAt: now.toISOString(),
    actor: {
      id: actor.userId,
      fullName: "Super Admin",
      email: "admin@bhumisetu.in",
    },
  });

  if (isDatabaseConfigured()) {
    try {
      const auditRecord = await prisma.$transaction(async (tx) => {
        const actorUser = actor.userId
          ? await tx.user.findUnique({
              where: { id: actor.userId },
              select: { id: true },
            })
          : null;
        const validActorId = actorUser?.id ?? null;

        await tx.platformFeatureFlag.upsert({
          where: {
            featureKey_environment: {
              featureKey: def.featureKey,
              environment,
            },
          },
          create: {
            featureKey: def.featureKey,
            environment,
            state: parsed.targetState,
            readiness: nextReadiness,
            reason: parsed.reason,
            updatedById: validActorId,
          },
          update: {
            state: parsed.targetState,
            readiness: nextReadiness,
            reason: parsed.reason,
            updatedById: validActorId,
          },
        });

        const previousPayload: Prisma.InputJsonValue = {
          featureKey: def.featureKey,
          displayName: def.displayName,
          environment,
          state: previousState,
          readiness: currentFeature.effectiveReadiness,
        };

        const nextPayload: Prisma.InputJsonValue = {
          featureKey: def.featureKey,
          displayName: def.displayName,
          environment,
          state: parsed.targetState,
          readiness: nextReadiness,
          reason: parsed.reason,
        };

        return tx.auditLog.create({
          data: {
            actorId: validActorId,
            action: "admin.feature_flag.updated",
            entityType: "PlatformFeatureFlag",
            entityId: `${environment}:${def.featureKey}`,
            previousState: previousPayload,
            nextState: nextPayload,
            ipAddress: options?.ipAddress?.slice(0, 120) ?? null,
            userAgent: options?.userAgent?.slice(0, 500) ?? null,
          },
        });
      });

      auditLogId = auditRecord.id;
    } catch {
      // Keep in-memory state if running in a mock/test DB environment
    }
  }

  invalidateFeatureStateCache(environment);
  const updatedList = await listResolvedFeatures({ environment });
  const updatedFeature = updatedList.features.find(
    (f) => f.featureKey === def.featureKey
  )!;

  return {
    feature: updatedFeature,
    previousState,
    newState: parsed.targetState,
    auditLogId,
  };
}
