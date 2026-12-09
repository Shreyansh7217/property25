import { assertSameOrigin, trustedClientAddress } from "@/lib/auth/csrf";
import { consumeRateLimit } from "@/modules/auth/rate-limit";

export { assertSameOrigin };

export async function rateLimitRequest(request: Request, scope: string, limit: number, windowSeconds: number, identity?: string) {
  const address = trustedClientAddress(request);
  await consumeRateLimit(`${scope}:ip`, address, limit, windowSeconds, windowSeconds);
  if (identity) await consumeRateLimit(`${scope}:identity`, identity, limit, windowSeconds, windowSeconds);
}

export function requestOrigin(request: Request) {
  return new URL(request.url).origin;
}

