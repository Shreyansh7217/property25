import type { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { getNotificationProvidersHealth } from "@/modules/notifications/providers";
import {
  webVitalReportSchema,
} from "@/validations/seo";

/**
 * Masks tokens, secrets, passwords, emails, and phone numbers before persisting
 * any diagnostic or error message in SystemTelemetryEvent.
 */
export function maskSensitiveTelemetryString(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(
      /(password|token|secret|authorization|api_key|apikey|cookie)\s*[:=]\s*["']?[^\s"',;]+["']?/gi,
      "$1=[REDACTED]"
    )
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[MASKED_EMAIL]")
    .replace(/\+?91[-\s]?[6-9]\d{9}\b/g, "+91******[MASKED]")
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, "[REDACTED_TOKEN]")
    .slice(0, 500);
}

function assertAdminMonitoringAccess(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (
    !actor.roles.includes("SUPER_ADMIN") &&
    !hasPermission(actor, "admin:access_dashboard") &&
    !hasPermission(actor, "admin:manage_system_settings")
  ) {
    throw new AuthorizationError(
      "Admin privileges required to inspect system performance telemetry.",
      403,
      "FORBIDDEN"
    );
  }
  return actor;
}

export async function recordTelemetryEvent(input: {
  kind:
    | "ROUTE_LATENCY"
    | "API_LATENCY"
    | "DB_QUERY"
    | "SERVER_ERROR"
    | "WEB_VITAL"
    | "WORKER_RUN";
  routeOrOperation: string;
  method?: string | null;
  statusCode?: number | null;
  durationMs?: number | null;
  metricName?: string | null;
  metricValue?: number | null;
  metricRating?: "good" | "needs-improvement" | "poor" | null;
  errorCode?: string | null;
  sanitizedMessage?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  if (
    !isDatabaseConfigured() ||
    typeof prisma.systemTelemetryEvent?.create !== "function"
  ) {
    return;
  }

  try {
    await prisma.systemTelemetryEvent.create({
      data: {
        kind: input.kind,
        routeOrOperation: input.routeOrOperation.slice(0, 180),
        method: input.method ?? null,
        statusCode: input.statusCode ?? null,
        durationMs:
          typeof input.durationMs === "number" && Number.isFinite(input.durationMs)
            ? Number(input.durationMs.toFixed(2))
            : null,
        metricName: input.metricName ?? null,
        metricValue:
          typeof input.metricValue === "number" && Number.isFinite(input.metricValue)
            ? Number(input.metricValue.toFixed(3))
            : null,
        metricRating: input.metricRating ?? null,
        errorCode: input.errorCode ?? null,
        sanitizedMessage: input.sanitizedMessage
          ? maskSensitiveTelemetryString(input.sanitizedMessage)
          : null,
        metadata: input.metadata
          ? (JSON.parse(JSON.stringify(input.metadata)) as Prisma.InputJsonValue)
          : undefined,
      },
    });
  } catch {
    // Telemetry recording must never break or block application flows
  }
}

export async function recordWebVitalMetric(rawInput: unknown): Promise<{ recorded: boolean }> {
  const parsed = webVitalReportSchema.parse(rawInput);
  await recordTelemetryEvent({
    kind: "WEB_VITAL",
    routeOrOperation: parsed.pathname,
    metricName: parsed.name,
    metricValue: parsed.value,
    metricRating: parsed.rating,
    durationMs: parsed.name === "CLS" ? null : parsed.value,
    metadata: {
      navigationType: parsed.navigationType ?? "navigate",
    },
  });
  return { recorded: true };
}

function computePercentiles(values: number[]): {
  count: number;
  p50: number;
  p95: number;
  avg: number;
  max: number;
} {
  if (values.length === 0) {
    return { count: 0, p50: 0, p95: 0, avg: 0, max: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const p50Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.5));
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const sum = sorted.reduce((acc, v) => acc + v, 0);

  return {
    count: sorted.length,
    p50: Number(sorted[p50Idx]!.toFixed(2)),
    p95: Number(sorted[p95Idx]!.toFixed(2)),
    avg: Number((sum / sorted.length).toFixed(2)),
    max: Number(sorted[sorted.length - 1]!.toFixed(2)),
  };
}

export async function runSystemHealthDiagnostics() {
  const t0 = performance.now();
  let dbConnected = false;
  let dbPingMs = 0;

  if (isDatabaseConfigured()) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
      dbPingMs = Number((performance.now() - t0).toFixed(2));
    } catch {
      dbConnected = false;
    }
  }

  const providersHealth = getNotificationProvidersHealth();
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  return {
    status: dbConnected ? "HEALTHY" : "DEGRADED",
    timestamp: new Date().toISOString(),
    database: {
      connected: dbConnected,
      pingMs: dbPingMs,
    },
    mediaStorage: {
      mode: cloudinaryConfigured ? "CLOUDINARY_CDN" : "LOCAL_PUBLIC_STORAGE",
      cloudinaryConfigured,
    },
    notificationProviders: providersHealth,
  };
}

export async function getSystemPerformanceDashboardData(
  actor: AuthorizationActor | null
) {
  assertAdminMonitoringAccess(actor);
  const health = await runSystemHealthDiagnostics();

  if (
    !isDatabaseConfigured() ||
    typeof prisma.systemTelemetryEvent?.findMany !== "function"
  ) {
    return {
      health,
      telemetryConnected: false,
      summary: {
        totalTelemetryEvents: 0,
        routeLatencySamples: 0,
        webVitalSamples: 0,
        serverErrorCount: 0,
        pendingOutboxJobs: 0,
        failedOutboxJobs: 0,
        scheduledRemindersCount: 0,
      },
      webVitals: [],
      routeLatencies: [],
      recentErrors: [],
      databaseStats: {
        activeProperties: 0,
        totalUsers: 0,
        totalLeads: 0,
        totalNotifications: 0,
        cmsPages: 0,
        mediaAssets: 0,
      },
    };
  }

  const [
    recentEvents,
    pendingOutboxJobs,
    failedOutboxJobs,
    scheduledRemindersCount,
    activeProperties,
    totalUsers,
    totalLeads,
    totalNotifications,
    cmsPages,
    mediaAssets,
  ] = await Promise.all([
    prisma.systemTelemetryEvent.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 400,
    }),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["PENDING", "QUEUED", "RETRY_SCHEDULED"] } },
    }),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["FAILED", "DEAD_LETTER"] } },
    }),
    prisma.scheduledReminder.count({
      where: { status: "SCHEDULED" },
    }),
    prisma.property.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.lead.count(),
    prisma.notification.count(),
    prisma.cmsPage.count({ where: { status: "PUBLISHED" } }),
    prisma.cmsAsset.count(),
  ]);

  const byRoute = new Map<string, number[]>();
  const byVital = new Map<
    string,
    { values: number[]; good: number; needsImprovement: number; poor: number }
  >();
  const recentErrors: Array<{
    id: string;
    routeOrOperation: string;
    errorCode: string | null;
    message: string | null;
    createdAt: string;
  }> = [];

  for (const ev of recentEvents) {
    if (
      (ev.kind === "ROUTE_LATENCY" ||
        ev.kind === "API_LATENCY" ||
        ev.kind === "DB_QUERY") &&
      typeof ev.durationMs === "number"
    ) {
      const key = `${ev.kind}:${ev.routeOrOperation}`;
      const list = byRoute.get(key) ?? [];
      list.push(ev.durationMs);
      byRoute.set(key, list);
    }

    if (ev.kind === "WEB_VITAL" && ev.metricName && typeof ev.metricValue === "number") {
      const bucket = byVital.get(ev.metricName) ?? {
        values: [],
        good: 0,
        needsImprovement: 0,
        poor: 0,
      };
      bucket.values.push(ev.metricValue);
      if (ev.metricRating === "good") bucket.good += 1;
      else if (ev.metricRating === "needs-improvement") bucket.needsImprovement += 1;
      else if (ev.metricRating === "poor") bucket.poor += 1;
      byVital.set(ev.metricName, bucket);
    }

    if (ev.kind === "SERVER_ERROR" && recentErrors.length < 25) {
      recentErrors.push({
        id: ev.id,
        routeOrOperation: ev.routeOrOperation,
        errorCode: ev.errorCode,
        message: ev.sanitizedMessage,
        createdAt: ev.createdAt.toISOString(),
      });
    }
  }

  const routeLatencies = Array.from(byRoute.entries())
    .map(([compositeKey, values]) => {
      const [kind, ...rest] = compositeKey.split(":");
      const routeOrOperation = rest.join(":");
      return {
        kind: kind ?? "ROUTE_LATENCY",
        routeOrOperation,
        ...computePercentiles(values),
      };
    })
    .sort((a, b) => b.p95 - a.p95);

  const webVitals = Array.from(byVital.entries()).map(([metricName, bucket]) => {
    const stats = computePercentiles(bucket.values);
    return {
      metricName,
      unit: metricName === "CLS" ? "score" : "ms",
      targetThreshold:
        metricName === "LCP"
          ? "≤ 2500ms"
          : metricName === "INP"
            ? "≤ 200ms"
            : metricName === "CLS"
              ? "≤ 0.10"
              : metricName === "TTFB"
                ? "≤ 800ms"
                : "≤ 1800ms",
      ...stats,
      goodCount: bucket.good,
      needsImprovementCount: bucket.needsImprovement,
      poorCount: bucket.poor,
    };
  });

  return {
    health,
    telemetryConnected: recentEvents.length > 0,
    summary: {
      totalTelemetryEvents: recentEvents.length,
      routeLatencySamples: routeLatencies.reduce((acc, r) => acc + r.count, 0),
      webVitalSamples: webVitals.reduce((acc, v) => acc + v.count, 0),
      serverErrorCount: recentErrors.length,
      pendingOutboxJobs,
      failedOutboxJobs,
      scheduledRemindersCount,
    },
    webVitals,
    routeLatencies,
    recentErrors,
    databaseStats: {
      activeProperties,
      totalUsers,
      totalLeads,
      totalNotifications,
      cmsPages,
      mediaAssets,
    },
  };
}
