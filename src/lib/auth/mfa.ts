import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getAuthSecret } from "@/lib/auth/crypto";
import { BRAND_NAME } from "@/lib/constants/brand";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_PERIOD_SECONDS = 30;
const TOTP_DIGITS = 6;
const DEFAULT_SKEW_WINDOWS = 1;

/**
 * Explicit opt-in rollout control for Super Admin TOTP MFA (BE-02 Phases 17–18).
 * Strictly disabled by default so existing Super Admin authentication is never disrupted
 * or forced into lockout.
 */
export function isAdminMfaOptInEnabled(): boolean {
  return process.env.ADMIN_MFA_OPT_IN_ENABLED?.trim().toLowerCase() === "true";
}

export function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]!;
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31]!;
  }
  return output;
}

export function decodeBase32(base32: string): Buffer {
  const cleaned = base32.toUpperCase().replace(/[\s=-]+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      throw new Error("Invalid Base32 character in TOTP secret.");
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** Generates a 160-bit cryptographically random Base32 TOTP secret (RFC 4226 / RFC 6238). */
export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(20));
}

export function buildTotpOtpAuthUri(params: {
  accountEmail: string;
  secretBase32: string;
  issuer?: string;
}): string {
  const issuer = params.issuer ?? BRAND_NAME;
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(params.accountEmail.trim().toLowerCase())}`;
  const query = new URLSearchParams({
    secret: params.secretBase32,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

/** Computes a standard RFC 6238 6-digit TOTP code for a given Base32 secret and Unix timestamp (ms). */
export function computeTotpCode(
  secretBase32: string,
  timestampMs = Date.now(),
  periodSeconds = TOTP_PERIOD_SECONDS,
  digits = TOTP_DIGITS
): string {
  const key = decodeBase32(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / periodSeconds);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);

  const hmac = createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const binary =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);

  const otp = binary % 10 ** digits;
  return String(otp).padStart(digits, "0");
}

/**
 * Verifies a 6-digit TOTP code across `[step - skew, step + skew]` using constant-time comparison
 * and optionally rejects replayed time-steps (`lastAcceptedStep`).
 */
export function verifyTotpCode(params: {
  secretBase32: string;
  code: string;
  timestampMs?: number;
  skewWindows?: number;
  lastAcceptedStep?: number | null;
}): { valid: boolean; matchedStep: number | null } {
  const normalizedCode = params.code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(normalizedCode)) {
    return { valid: false, matchedStep: null };
  }

  const nowMs = params.timestampMs ?? Date.now();
  const currentStep = Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
  const skew = params.skewWindows ?? DEFAULT_SKEW_WINDOWS;

  for (let delta = -skew; delta <= skew; delta += 1) {
    const candidateStep = currentStep + delta;
    if (
      typeof params.lastAcceptedStep === "number" &&
      candidateStep <= params.lastAcceptedStep
    ) {
      continue;
    }
    const expected = computeTotpCode(
      params.secretBase32,
      candidateStep * TOTP_PERIOD_SECONDS * 1000
    );
    const a = Buffer.from(normalizedCode, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length === b.length && timingSafeEqual(a, b)) {
      return { valid: true, matchedStep: candidateStep };
    }
  }

  return { valid: false, matchedStep: null };
}

function deriveMfaEncryptionKey(secret = getAuthSecret()): Buffer {
  return createHash("sha256")
    .update(`landspacefinder:mfa-aes256gcm:v1:${secret}`, "utf8")
    .digest();
}

/** Encrypts a Base32 TOTP secret using AES-256-GCM so plaintext secrets are never persisted. */
export function encryptMfaSecret(secretBase32: string, authSecret = getAuthSecret()): string {
  const key = deriveMfaEncryptionKey(authSecret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(secretBase32, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${ciphertext.toString("base64url")}`;
}

export function decryptMfaSecret(encrypted: string, authSecret = getAuthSecret()): string {
  const parts = encrypted.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted MFA secret envelope.");
  }
  const key = deriveMfaEncryptionKey(authSecret);
  const iv = Buffer.from(parts[1]!, "base64url");
  const tag = Buffer.from(parts[2]!, "base64url");
  const ciphertext = Buffer.from(parts[3]!, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

function hashRecoveryCode(code: string, authSecret = getAuthSecret()): string {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return createHmac("sha256", authSecret)
    .update(`landspacefinder:mfa-recovery:v1:${normalized}`, "utf8")
    .digest("hex");
}

/** Generates cryptographically random one-time recovery codes + one-way HMAC hashes for storage. */
export function generateMfaRecoveryCodes(
  count = 10,
  authSecret = getAuthSecret()
): { plainCodes: string[]; hashedCodes: string[] } {
  const plainCodes: string[] = [];
  const hashedCodes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const raw = randomBytes(5).toString("hex").toUpperCase();
    const formatted = `${raw.slice(0, 5)}-${raw.slice(5, 10)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashRecoveryCode(formatted, authSecret));
  }
  return { plainCodes, hashedCodes };
}

/** Verifies and consumes a single one-time recovery code using constant-time comparison. */
export function verifyAndConsumeRecoveryCode(
  candidateCode: string,
  storedHashes: readonly string[],
  authSecret = getAuthSecret()
): { valid: boolean; remainingHashes: string[] } {
  const candidateHash = hashRecoveryCode(candidateCode, authSecret);
  const candidateBuf = Buffer.from(candidateHash, "hex");
  let matchedIndex = -1;

  for (let i = 0; i < storedHashes.length; i += 1) {
    const stored = storedHashes[i]!;
    if (!/^[0-9a-f]{64}$/i.test(stored)) continue;
    const storedBuf = Buffer.from(stored, "hex");
    if (
      storedBuf.length === candidateBuf.length &&
      timingSafeEqual(storedBuf, candidateBuf)
    ) {
      matchedIndex = i;
    }
  }

  if (matchedIndex === -1) {
    return { valid: false, remainingHashes: [...storedHashes] };
  }

  return {
    valid: true,
    remainingHashes: storedHashes.filter((_, idx) => idx !== matchedIndex),
  };
}
