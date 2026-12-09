import { prisma } from "@/lib/db/client";
import { getAuthSecret, hashRateLimitKey } from "@/lib/auth/crypto";

export class AuthRateLimitError extends Error {
  readonly retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    super("Too many attempts. Please wait and try again.");
    this.name = "AuthRateLimitError";
    this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
  }
}

/**
 * MongoDB / Mongoose-backed fixed-window rate limiter.
 * Caller identifiers are HMACed and never stored in clear text.
 */
export async function consumeRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
  cooldownSeconds = windowSeconds
) {
  const secret = getAuthSecret();
  const key = hashRateLimitKey(scope, identifier, secret);
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowSeconds * 1000);

  if (Math.random() < 0.01) {
    const expiredCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    await prisma.authRateLimitBucket.deleteMany({
      where: {
        updatedAt: { lt: expiredCutoff },
      },
    });
  }

  const existing = await prisma.authRateLimitBucket.findUnique({
    where: { key },
  });

  if (!existing) {
    await prisma.authRateLimitBucket.create({
      data: {
        key,
        windowStartedAt: now,
        attempts: 1,
        blockedUntil: null,
        updatedAt: now,
      },
    });
    return;
  }

  const blockedUntil = existing.blockedUntil
    ? new Date(existing.blockedUntil)
    : null;

  if (blockedUntil && blockedUntil.getTime() > now.getTime()) {
    throw new AuthRateLimitError(
      Math.ceil((blockedUntil.getTime() - now.getTime()) / 1000)
    );
  }

  const windowStartedAt = existing.windowStartedAt
    ? new Date(existing.windowStartedAt)
    : new Date(0);
  const windowExpired =
    windowStartedAt.getTime() <= cutoff.getTime() || blockedUntil !== null;

  const nextAttempts = windowExpired ? 1 : Number(existing.attempts ?? 0) + 1;
  const nextWindowStartedAt = windowExpired ? now : windowStartedAt;
  const nextBlockedUntil =
    !windowExpired && nextAttempts > limit
      ? new Date(now.getTime() + cooldownSeconds * 1000)
      : null;

  await prisma.authRateLimitBucket.update({
    where: { key },
    data: {
      attempts: nextAttempts,
      windowStartedAt: nextWindowStartedAt,
      blockedUntil: nextBlockedUntil,
      updatedAt: now,
    },
  });

  if (nextBlockedUntil && nextBlockedUntil.getTime() > now.getTime()) {
    throw new AuthRateLimitError(
      Math.ceil((nextBlockedUntil.getTime() - now.getTime()) / 1000)
    );
  }
}
