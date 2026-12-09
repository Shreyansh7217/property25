import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getUnifiedMediaStorageStatus,
  isProductionCloudRuntime,
} from "@/modules/media/providers";
import { buildOptimizedMediaUrl } from "@/lib/media/optimization";
import { trustedClientAddress } from "@/lib/auth/csrf";
import {
  buildTotpOtpAuthUri,
  computeTotpCode,
  decryptMfaSecret,
  encryptMfaSecret,
  generateMfaRecoveryCodes,
  generateTotpSecret,
  isAdminMfaOptInEnabled,
  verifyAndConsumeRecoveryCode,
  verifyTotpCode,
} from "@/lib/auth/mfa";
import { POST as postCspReport } from "@/app/api/security/csp-report/route";

const savedEnv: Record<string, string | undefined> = {};
const trackedEnvKeys = [
  "NODE_ENV",
  "VERCEL",
  "VERCEL_ENV",
  "NEXT_PUBLIC_APP_ENV",
  "APP_ENV",
  "AWS_LAMBDA_FUNCTION_NAME",
  "ALLOW_LOCAL_MEDIA_STORAGE",
  "MEDIA_PROVIDER",
  "MEDIA_STORAGE_PROVIDER",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "AWS_S3_BUCKET",
  "AWS_REGION",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AUTH_TRUST_PROXY_HEADERS",
  "AUTH_TRUSTED_PROXY_HOPS",
  "ADMIN_MFA_OPT_IN_ENABLED",
];

beforeEach(() => {
  for (const k of trackedEnvKeys) {
    savedEnv[k] = process.env[k];
    delete process.env[k];
  }
});

afterEach(() => {
  for (const k of trackedEnvKeys) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  vi.restoreAllMocks();
});

describe("BE-02: Production Cloud Media Fallback Hardening & Optimization", () => {
  it("strictly forbids local filesystem media fallback on Vercel/production even when ALLOW_LOCAL_MEDIA_STORAGE=true", () => {
    process.env.VERCEL = "1";
    process.env.ALLOW_LOCAL_MEDIA_STORAGE = "true";

    expect(isProductionCloudRuntime()).toBe(true);
    const status = getUnifiedMediaStorageStatus();
    expect(status.available).toBe(false);
    expect(status.provider).toBeNull();
    expect(status.reason).toContain("Local filesystem media fallback is disabled");
  });

  it("selects Cloudinary when credentials exist and S3 automatically when Cloudinary is absent", () => {
    process.env.VERCEL = "1";
    process.env.CLOUDINARY_CLOUD_NAME = "lsf-prod";
    process.env.CLOUDINARY_API_KEY = "key-123";
    process.env.CLOUDINARY_API_SECRET = "secret-456";

    const cloudStatus = getUnifiedMediaStorageStatus();
    expect(cloudStatus.available).toBe(true);
    expect(cloudStatus.provider).toBe("CLOUDINARY");

    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    process.env.AWS_S3_BUCKET = "lsf-media-prod";
    process.env.AWS_REGION = "ap-south-1";
    process.env.AWS_ACCESS_KEY_ID = "AKIAEXAMPLE";
    process.env.AWS_SECRET_ACCESS_KEY = "secret-s3-example";

    const s3Status = getUnifiedMediaStorageStatus();
    expect(s3Status.available).toBe(true);
    expect(s3Status.provider).toBe("S3");
  });

  it("preserves local development fallback when running locally outside production", () => {
    process.env.NEXT_PUBLIC_APP_ENV = "development";
    const devStatus = getUnifiedMediaStorageStatus();
    expect(devStatus.available).toBe(true);
    expect(devStatus.provider).toBe("LOCAL_DEV");
  });

  it("applies responsive Cloudinary CDN transforms without mutating non-Cloudinary URLs", () => {
    const cloudUrl = "https://res.cloudinary.com/demo/image/upload/v170000/properties/villa.jpg";
    expect(buildOptimizedMediaUrl(cloudUrl, "propertyCard")).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:good,w_720,c_limit/v170000/properties/villa.jpg"
    );
    expect(buildOptimizedMediaUrl("/images/hero.webp", "hero")).toBe("/images/hero.webp");
  });
});

describe("BE-02: Proxy Header Anti-Spoofing & CSP Report Collector", () => {
  it("ignores forwarded headers when AUTH_TRUST_PROXY_HEADERS is false", () => {
    process.env.AUTH_TRUST_PROXY_HEADERS = "false";
    const req = new Request("https://landspacefinder.in/api/auth/login", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 198.51.100.7",
        "x-vercel-forwarded-for": "198.51.100.7",
      },
    });
    expect(trustedClientAddress(req)).toBe("untrusted-proxy");
  });

  it("resists leftmost X-Forwarded-For spoofing by trusting edge/rightmost proxy IP", () => {
    process.env.AUTH_TRUST_PROXY_HEADERS = "true";

    // Prefers Vercel edge header over spoofed X-Forwarded-For
    const reqVercel = new Request("https://landspacefinder.in/api/auth/login", {
      headers: {
        "x-forwarded-for": "1.1.1.1, 203.0.113.55",
        "x-vercel-forwarded-for": "203.0.113.55",
      },
    });
    expect(trustedClientAddress(reqVercel)).toBe("203.0.113.55");

    // When only X-Forwarded-For is present, picks rightmost proxy-appended IP (not attacker's leftmost spoof)
    const reqXff = new Request("https://landspacefinder.in/api/auth/login", {
      headers: {
        "x-forwarded-for": "9.9.9.9, 198.51.100.42",
      },
    });
    expect(trustedClientAddress(reqXff)).toBe("198.51.100.42");

    // Rejects malformed injection payloads in IP header
    const reqMalformed = new Request("https://landspacefinder.in/api/auth/login", {
      headers: {
        "x-forwarded-for": "not-an-ip; DROP TABLE",
      },
    });
    expect(trustedClientAddress(reqMalformed)).toBe("unavailable");
  });

  it("accepts CSP violation reports cleanly with 204 and rejects oversized payloads safely", async () => {
    const res = await postCspReport(
      new Request("http://localhost:3005/api/security/csp-report", {
        method: "POST",
        headers: { "content-type": "application/csp-report" },
        body: JSON.stringify({
          "csp-report": {
            "violated-directive": "img-src",
            "blocked-uri": "https://evil.example/tracker.png?token=secret123",
            "document-uri": "https://landspacefinder.in/search?q=whitefield",
          },
        }),
      })
    );
    expect(res.status).toBe(204);

    const oversized = await postCspReport(
      new Request("http://localhost:3005/api/security/csp-report", {
        method: "POST",
        body: "x".repeat(20_000),
      })
    );
    expect(oversized.status).toBe(204);
  });
});

describe("BE-02: Optional Super Admin TOTP MFA Readiness (Zero Forced Activation)", () => {
  it("is strictly disabled by default and never forcibly enabled", () => {
    expect(isAdminMfaOptInEnabled()).toBe(false);
    process.env.ADMIN_MFA_OPT_IN_ENABLED = "true";
    expect(isAdminMfaOptInEnabled()).toBe(true);
  });

  it("verifies RFC 6238 TOTP codes, enforces replay protection, encrypts secrets with AES-256-GCM, and consumes one-time recovery codes", () => {
    const secret = generateTotpSecret();
    expect(secret.length).toBeGreaterThanOrEqual(32);

    const uri = buildTotpOtpAuthUri({
      accountEmail: "admin@landspacefinder.in",
      secretBase32: secret,
    });
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain("property25");

    // Encrypt & decrypt secret round-trip
    const testAuthKey = "a-very-strong-32-byte-test-auth-secret-key-2026";
    const encrypted = encryptMfaSecret(secret, testAuthKey);
    expect(encrypted).not.toContain(secret);
    expect(decryptMfaSecret(encrypted, testAuthKey)).toBe(secret);

    // TOTP verification + replay protection
    const ts = 1_760_000_000_000;
    const code = computeTotpCode(secret, ts);
    expect(code).toMatch(/^\d{6}$/);

    const first = verifyTotpCode({ secretBase32: secret, code, timestampMs: ts });
    expect(first.valid).toBe(true);
    expect(first.matchedStep).not.toBeNull();

    // Replaying same step is rejected
    const replay = verifyTotpCode({
      secretBase32: secret,
      code,
      timestampMs: ts,
      lastAcceptedStep: first.matchedStep,
    });
    expect(replay.valid).toBe(false);

    // Recovery codes are one-time and stored hashed
    const { plainCodes, hashedCodes } = generateMfaRecoveryCodes(6, testAuthKey);
    expect(plainCodes).toHaveLength(6);
    expect(hashedCodes).toHaveLength(6);
    expect(hashedCodes[0]).not.toBe(plainCodes[0]);

    const used = verifyAndConsumeRecoveryCode(plainCodes[2]!, hashedCodes, testAuthKey);
    expect(used.valid).toBe(true);
    expect(used.remainingHashes).toHaveLength(5);

    // Second attempt with consumed code fails
    const reused = verifyAndConsumeRecoveryCode(
      plainCodes[2]!,
      used.remainingHashes,
      testAuthKey
    );
    expect(reused.valid).toBe(false);
  });
});
