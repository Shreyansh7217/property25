import { createPublicKey, verify, type JsonWebKey } from "node:crypto";
import { AuthServiceError } from "@/modules/auth/auth-errors";

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

interface CachedJwks {
  expiresAt: number;
  keysByKid: Map<string, JsonWebKey>;
}

let jwksCache: CachedJwks | null = null;

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as T;
}

async function getFirebasePublicKeys(): Promise<Map<string, JsonWebKey>> {
  if (jwksCache && jwksCache.expiresAt > Date.now()) {
    return jwksCache.keysByKid;
  }

  const response = await fetch(FIREBASE_JWKS_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new AuthServiceError(
      "FIREBASE_VERIFY_UNAVAILABLE",
      "Unable to fetch Google public keys for Firebase token verification.",
      503
    );
  }

  const cacheControl = response.headers.get("cache-control") ?? "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  const body = (await response.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
  const keysByKid = new Map<string, JsonWebKey>();
  for (const key of body.keys ?? []) {
    if (key.kid) {
      keysByKid.set(key.kid, key);
    }
  }

  jwksCache = {
    expiresAt: Date.now() + Math.max(60_000, ttlMs),
    keysByKid,
  };
  return keysByKid;
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
}

/**
 * Verifies a Firebase ID token RS256 signature and claims against Google's official JWKS.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    throw new AuthServiceError(
      "FIREBASE_NOT_CONFIGURED",
      "Firebase project ID is not configured on the server.",
      503
    );
  }

  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new AuthServiceError("INVALID_FIREBASE_TOKEN", "Invalid Firebase authentication token.", 401);
  }

  const [headerSeg, payloadSeg, sigSeg] = parts as [string, string, string];
  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  try {
    header = decodeBase64UrlJson(headerSeg);
    payload = decodeBase64UrlJson(payloadSeg);
  } catch {
    throw new AuthServiceError("INVALID_FIREBASE_TOKEN", "Malformed Firebase authentication token.", 401);
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw new AuthServiceError("INVALID_FIREBASE_TOKEN", "Unsupported Firebase token signature algorithm.", 401);
  }

  const keys = await getFirebasePublicKeys();
  const jwk = keys.get(header.kid);
  if (!jwk) {
    throw new AuthServiceError("INVALID_FIREBASE_TOKEN", "Firebase signing key not recognized.", 401);
  }

  const publicKey = createPublicKey({ key: jwk, format: "jwk" });
  const signature = Buffer.from(
    sigSeg.replace(/-/g, "+").replace(/_/g, "/"),
    "base64"
  );
  const validSignature = verify(
    "RSA-SHA256",
    Buffer.from(`${headerSeg}.${payloadSeg}`),
    publicKey,
    signature
  );

  if (!validSignature) {
    throw new AuthServiceError("INVALID_FIREBASE_TOKEN", "Firebase token signature verification failed.", 401);
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    payload.aud !== projectId ||
    !payload.sub ||
    typeof payload.exp !== "number" ||
    payload.exp <= nowSeconds ||
    typeof payload.iat !== "number" ||
    payload.iat > nowSeconds + 300
  ) {
    throw new AuthServiceError("INVALID_FIREBASE_TOKEN", "Firebase token claims are invalid or expired.", 401);
  }

  if (!payload.email || payload.email_verified !== true) {
    throw new AuthServiceError(
      "EMAIL_NOT_VERIFIED",
      "Your Google account must have a verified email address to sign in.",
      403
    );
  }

  return {
    uid: payload.sub,
    email: payload.email.trim().toLowerCase(),
    emailVerified: true,
    name: payload.name?.trim() || null,
    picture: payload.picture?.trim() || null,
  };
}
