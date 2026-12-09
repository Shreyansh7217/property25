import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

export class AuthConfigurationError extends Error {
  constructor(message = "Authentication is not configured on this server.") {
    super(message);
    this.name = "AuthConfigurationError";
  }
}

export class AuthCapacityError extends Error {
  constructor() {
    super("Authentication is busy. Please try again shortly.");
    this.name = "AuthCapacityError";
  }
}

const SCRYPT_N = 2 ** 15;
const SCRYPT_R = 8;
const SCRYPT_P = 3;
const SCRYPT_KEY_BYTES = 64;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
let activePasswordJobs = 0;
const MAX_PASSWORD_JOBS = 2;

const DEV_FALLBACK_AUTH_SECRET =
  "bhumisetu-local-dev-auth-secret-key-99acres-replica-2026-secure";

export function getAuthSecret() {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret === "undefined" || Buffer.byteLength(secret) < 32) {
    if (process.env.NODE_ENV !== "production") {
      return DEV_FALLBACK_AUTH_SECRET;
    }
    throw new AuthConfigurationError("Set AUTH_SECRET to a random value of at least 32 bytes before enabling authentication.");
  }
  return secret;
}

export function createOpaqueToken() {
  return randomBytes(32).toString("base64url");
}

/** HMAC is used for random bearer tokens so a database-only leak is not enough to use them. */
export function hashOpaqueToken(token: string, secret = getAuthSecret()) {
  return createHmac("sha256", secret).update(token, "utf8").digest("hex");
}

/** Stable but pseudonymous bucket identifiers for persistent rate limiting. */
export function hashRateLimitKey(scope: string, identifier: string, secret = getAuthSecret()) {
  return createHmac("sha256", secret).update(`${scope}\u0000${identifier.trim().toLowerCase()}`, "utf8").digest("hex");
}

function derivePassword(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, SCRYPT_KEY_BYTES, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAXMEM,
    }, (error, derived) => {
      if (error) reject(error);
      else resolve(derived as Buffer);
    });
  });
}

async function withPasswordCapacity<T>(work: () => Promise<T>): Promise<T> {
  if (activePasswordJobs >= MAX_PASSWORD_JOBS) throw new AuthCapacityError();
  activePasswordJobs += 1;
  try { return await work(); }
  finally { activePasswordJobs -= 1; }
}

export async function hashPassword(password: string) {
  return withPasswordCapacity(async () => {
    const salt = randomBytes(16);
    const derived = await derivePassword(password, salt);
    return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
  });
}

export async function verifyPassword(password: string, encoded: string | null | undefined) {
  if (!encoded) return false;
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (N !== SCRYPT_N || r !== SCRYPT_R || p !== SCRYPT_P || !parts[4] || !parts[5]) return false;
  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[4], "base64url");
    expected = Buffer.from(parts[5], "base64url");
  } catch { return false; }
  if (salt.length !== 16 || expected.length !== SCRYPT_KEY_BYTES) return false;
  return withPasswordCapacity(async () => {
    const actual = await derivePassword(password, salt);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}

export function fingerprint(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
