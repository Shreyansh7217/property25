#!/usr/bin/env node
/**
 * Land Space Finder — Production Deployment Preflight & Infrastructure Validator (BE-02 Phase 25)
 *
 * Usage:
 *   node scripts/verify-deployment-env.mjs --target=local
 *   node scripts/verify-deployment-env.mjs --target=ci
 *   node scripts/verify-deployment-env.mjs --target=staging
 *   node scripts/verify-deployment-env.mjs --target=production [--check-db]
 *
 * Output statuses:
 *   PASS | WARN | FAIL | BLOCKED — REQUIRES CREDENTIALS
 *
 * Security Rule: NEVER prints raw secrets, connection strings, or API tokens.
 */

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const targetArg = args.find((a) => a.startsWith("--target="))?.split("=")[1] ?? "local";
const envFileArg = args.find((a) => a.startsWith("--env-file="))?.split("=")[1];
const checkDb = args.includes("--check-db");

if (!["local", "ci", "staging", "production"].includes(targetArg)) {
  console.error(`Invalid --target="${targetArg}". Expected: local | ci | staging | production`);
  process.exit(1);
}

// Load .env if present without overriding already-exported env vars
const envPath = path.resolve(process.cwd(), envFileArg || ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function maskValue(key, val) {
  if (!val) return "[UNSET]";
  const isSensitive =
    /SECRET|PASSWORD|TOKEN|KEY|URI/i.test(key) && !key.startsWith("NEXT_PUBLIC_");
  if (isSensitive) {
    return `[CONFIGURED • len=${val.length}]`;
  }
  return val;
}

const checks = [];
let errors = 0;
let warnings = 0;
let blocked = 0;

function record(status, key, detail, overrideDisplayVal) {
  checks.push({
    status,
    key,
    value: overrideDisplayVal ?? maskValue(key, process.env[key]),
    detail,
  });
  if (status === "FAIL") errors++;
  if (status === "WARN") warnings++;
  if (status === "BLOCKED — REQUIRES CREDENTIALS") blocked++;
}

const isRemote = targetArg === "staging" || targetArg === "production";

// 1. Two-Surface Public Launch Mode
const pubLaunch = process.env.PUBLIC_LAUNCH_MODE;
const nextPubLaunch = process.env.NEXT_PUBLIC_PUBLIC_LAUNCH_MODE;
if (pubLaunch === "true" && nextPubLaunch === "true") {
  record("PASS", "PUBLIC_LAUNCH_MODE", "Two-Surface Public Website + Super Admin mode is active.");
} else {
  record(
    "FAIL",
    "PUBLIC_LAUNCH_MODE",
    `Expected PUBLIC_LAUNCH_MODE="true" and NEXT_PUBLIC_PUBLIC_LAUNCH_MODE="true" for Public Launch release.`
  );
}

// 2. MongoDB Atlas Connection URI & Database Name
const mongoUri = process.env.MONGODB_URI ?? "";
const mongoDbName = process.env.MONGODB_DB_NAME ?? "";
if (!mongoUri.startsWith("mongodb://") && !mongoUri.startsWith("mongodb+srv://")) {
  record(
    "BLOCKED — REQUIRES CREDENTIALS",
    "MONGODB_URI",
    "Must be a valid mongodb:// or mongodb+srv:// connection string."
  );
} else if (isRemote && (mongoUri.includes("localhost") || mongoUri.includes("127.0.0.1"))) {
  record("FAIL", "MONGODB_URI", `Remote ${targetArg} deployment cannot point to localhost MongoDB.`);
} else {
  record("PASS", "MONGODB_URI", "Valid MongoDB Atlas / Mongoose connection URI format.");
}

if (!mongoDbName.trim()) {
  record("FAIL", "MONGODB_DB_NAME", "MONGODB_DB_NAME is required (e.g. landspacefinder).");
} else {
  record("PASS", "MONGODB_DB_NAME", `Target MongoDB database: ${mongoDbName}`);
}

// 3. Session Signing Secret
const authSecret = process.env.AUTH_SECRET ?? "";
const isDefaultDevSecret = authSecret.includes("bhumisetu-local-dev-auth-secret-key");
if (authSecret.length < 32) {
  record(
    "BLOCKED — REQUIRES CREDENTIALS",
    "AUTH_SECRET",
    "Must be at least 32 random bytes (`openssl rand -base64 32`)."
  );
} else if (isRemote && isDefaultDevSecret) {
  record("FAIL", "AUTH_SECRET", `Cannot use default local dev AUTH_SECRET in ${targetArg}.`);
} else {
  record("PASS", "AUTH_SECRET", "Strong session signing secret configured.");
}

// 4. Canonical Public App URL & Reverse Proxy Trust
const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
if (!appUrl.startsWith("http://") && !appUrl.startsWith("https://")) {
  record("FAIL", "NEXT_PUBLIC_APP_URL", "Must be a valid origin URL.");
} else if (isRemote && !appUrl.startsWith("https://")) {
  record("FAIL", "NEXT_PUBLIC_APP_URL", `${targetArg} deployment must use HTTPS origin.`);
} else {
  record("PASS", "NEXT_PUBLIC_APP_URL", `Canonical origin: ${appUrl}`);
}

const trustProxy = process.env.AUTH_TRUST_PROXY_HEADERS;
if (isRemote && trustProxy !== "true") {
  record(
    "FAIL",
    "AUTH_TRUST_PROXY_HEADERS",
    `Set AUTH_TRUST_PROXY_HEADERS="true" behind Vercel/Cloudflare trusted reverse proxy.`
  );
} else {
  record("PASS", "AUTH_TRUST_PROXY_HEADERS", `Reverse-proxy header trust: ${trustProxy ?? "false"}`);
}

// 5. Dangerous Development Flags Guard
const allowDevSeed = process.env.ALLOW_DEV_SEED ?? "false";
if (targetArg === "production" && allowDevSeed === "true") {
  record("FAIL", "ALLOW_DEV_SEED", "CRITICAL: ALLOW_DEV_SEED must be 'false' in production.");
} else {
  record("PASS", "ALLOW_DEV_SEED", `Demo seed guard safely set to "${allowDevSeed}".`);
}

const devMailCapture = process.env.AUTH_DEV_MAIL_CAPTURE ?? "false";
if (isRemote && devMailCapture === "true") {
  record("FAIL", "AUTH_DEV_MAIL_CAPTURE", "Disable local filesystem mail capture on remote deployments.");
} else {
  record("PASS", "AUTH_DEV_MAIL_CAPTURE", `Local mail capture: ${devMailCapture}`);
}

const appEnv = process.env.NEXT_PUBLIC_APP_ENV ?? "development";
const forceNoindex = process.env.SEO_FORCE_NOINDEX;
if (targetArg === "staging" && appEnv !== "staging" && forceNoindex !== "true") {
  record(
    "FAIL",
    "NEXT_PUBLIC_APP_ENV",
    `Staging must set NEXT_PUBLIC_APP_ENV="staging" or SEO_FORCE_NOINDEX="true".`
  );
} else if (targetArg === "production" && (appEnv === "staging" || forceNoindex === "true")) {
  record(
    "WARN",
    "NEXT_PUBLIC_APP_ENV",
    "Production has noindex enabled; switch to NEXT_PUBLIC_APP_ENV='production' when ready."
  );
} else {
  record("PASS", "NEXT_PUBLIC_APP_ENV", `Environment tier: ${appEnv}`);
}

// 6. Durable Cloud Media Storage (Cloudinary or S3)
const hasCloudinary = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
);
const hasS3 = Boolean(
  process.env.AWS_S3_BUCKET?.trim() &&
    process.env.AWS_REGION?.trim() &&
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
    process.env.AWS_SECRET_ACCESS_KEY?.trim()
);
const allowLocalMedia = process.env.ALLOW_LOCAL_MEDIA_STORAGE === "true";

if (isRemote && allowLocalMedia) {
  record(
    "FAIL",
    "ALLOW_LOCAL_MEDIA_STORAGE",
    "Local filesystem media fallback is forbidden in Vercel/production deployments."
  );
}

if (hasCloudinary) {
  record(
    "PASS",
    "MEDIA_PROVIDER",
    "Cloudinary CDN credentials configured (server-side secret protected).",
    `CLOUDINARY (${process.env.CLOUDINARY_CLOUD_NAME})`
  );
} else if (hasS3) {
  record(
    "PASS",
    "MEDIA_PROVIDER",
    "AWS S3 durable object storage credentials configured.",
    `S3 (${process.env.AWS_S3_BUCKET})`
  );
} else if (isRemote) {
  record(
    "BLOCKED — REQUIRES CREDENTIALS",
    "MEDIA_PROVIDER",
    "Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or AWS S3) for durable production uploads.",
    "[UNSET]"
  );
} else {
  record(
    "WARN",
    "MEDIA_PROVIDER",
    "Unset locally (using Local Development Storage fallback; BLOCKED for Vercel production until CLOUDINARY_* is set).",
    "[LOCAL_DEV]"
  );
}

// 7. Transactional Email Provider (Brevo or Resend)
const hasBrevo = Boolean(
  process.env.EMAIL_PROVIDER?.trim().toLowerCase() === "brevo" &&
    process.env.BREVO_API_KEY?.trim() &&
    process.env.EMAIL_FROM?.trim()
);
const hasResend = Boolean(
  process.env.EMAIL_PROVIDER?.trim() === "resend" &&
    process.env.RESEND_API_KEY?.trim() &&
    process.env.EMAIL_FROM?.trim()
);
const hasSmtp = Boolean(
  process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASSWORD?.trim()
);
if (hasBrevo) {
  record("PASS", "EMAIL_PROVIDER", "Brevo API key and sender configured (provider access and sender verification must be checked separately).", "brevo");
} else if (hasResend) {
  record("PASS", "EMAIL_PROVIDER", "Resend API key and verified sender configured.", "resend");
} else if (hasSmtp) {
  record("PASS", "EMAIL_PROVIDER", "SMTP credentials configured.", "smtp");
} else if (isRemote) {
  record(
    "BLOCKED — REQUIRES CREDENTIALS",
    "EMAIL_PROVIDER",
    "Set EMAIL_PROVIDER=brevo, BREVO_API_KEY, and verified EMAIL_FROM before live email delivery.",
    "[UNSET]"
  );
} else {
  record(
    "WARN",
    "EMAIL_PROVIDER",
    "Unset locally (enquiries persist in MongoDB Atlas; live email BLOCKED until BREVO_API_KEY + EMAIL_FROM are configured).",
    "[UNSET]"
  );
}

// 8. Scheduled Cron Secret (Vercel Cron Bearer Auth)
const hasCronSecret = Boolean((process.env.CRON_SECRET ?? "").trim().length >= 16);
if (hasCronSecret) {
  record("PASS", "CRON_SECRET", "Vercel Cron bearer secret configured (16+ chars).");
} else if (isRemote) {
  record(
    "BLOCKED — REQUIRES CREDENTIALS",
    "CRON_SECRET",
    "Set CRON_SECRET (16+ random chars) in Vercel for /api/notifications/process and /api/crm/jobs/reminders."
  );
} else {
  record(
    "WARN",
    "CRON_SECRET",
    "Unset locally (required in Vercel production for scheduled outbox/reminder cron jobs)."
  );
}

// 9. CSP & Optional Admin MFA Posture
const cspMode = process.env.CSP_ENFORCE === "true" ? "ENFORCED" : "REPORT_ONLY";
record(
  "PASS",
  "CSP_POSTURE",
  cspMode === "ENFORCED"
    ? "Content-Security-Policy enforcement active."
    : "Content-Security-Policy-Report-Only staged validation active (/api/security/csp-report).",
  cspMode
);

const mfaOptIn = process.env.ADMIN_MFA_OPT_IN_ENABLED === "true";
record(
  "PASS",
  "ADMIN_MFA_OPT_IN_ENABLED",
  mfaOptIn
    ? "Optional Super Admin TOTP MFA enrollment enabled (non-forced)."
    : "Optional Super Admin MFA readiness module installed (disabled by default; zero forced lockout).",
  mfaOptIn ? "true" : "false"
);

// 10. Map Tile CDN & Nearby Places Provider Posture (BE-05 Phases 06, 47, 48)
const mapProvider = (process.env.NEXT_PUBLIC_MAP_PROVIDER ?? "").trim().toLowerCase();
const hasCommercialMap =
  (mapProvider === "maptiler" && (process.env.NEXT_PUBLIC_MAP_API_KEY ?? "").trim().length >= 8) ||
  (mapProvider === "mapbox" && (process.env.NEXT_PUBLIC_MAP_API_KEY ?? "").trim().startsWith("pk.")) ||
  (mapProvider === "custom" && (process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "").trim().startsWith("https://"));

if (hasCommercialMap) {
  record(
    "PASS",
    "MAP_TILE_PROVIDER",
    `Licensed commercial map tile provider configured (${mapProvider}).`,
    mapProvider.toUpperCase()
  );
} else {
  record(
    "WARN",
    "MAP_TILE_PROVIDER",
    "Using OpenStreetMap dev/evaluation tiles; set NEXT_PUBLIC_MAP_PROVIDER=maptiler|mapbox|custom with licensed credentials before commercial launch.",
    "[OSM_DEV]"
  );
}

// 11. Razorpay Payment Gateway & Live-Mode Safety Guard (BE-09 Phase 18)
const rzpMode = (process.env.RAZORPAY_MODE ?? "test").trim().toLowerCase();
const rzpKeyId = (process.env.RAZORPAY_KEY_ID ?? "").trim();
const rzpKeySecret = (process.env.RAZORPAY_KEY_SECRET ?? "").trim();
const rzpWebhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET ?? "").trim();
const rzpLiveApproved = process.env.RAZORPAY_LIVE_MODE_APPROVED === "true";

if (rzpMode === "live" && (!rzpLiveApproved || !rzpKeyId.startsWith("rzp_live_"))) {
  record(
    "FAIL",
    "RAZORPAY_MODE",
    "Live Razorpay mode requested without explicit RAZORPAY_LIVE_MODE_APPROVED='true' and rzp_live_ credentials.",
    "LIVE_BLOCKED"
  );
} else if (rzpKeyId.startsWith("rzp_test_") && rzpKeySecret.length >= 12 && rzpWebhookSecret.length >= 12) {
  record(
    "PASS",
    "PAYMENT_GATEWAY",
    "Razorpay Test Mode credentials configured (live payments remain disabled).",
    "RAZORPAY_TEST"
  );
} else {
  record(
    "WARN",
    "PAYMENT_GATEWAY",
    "Razorpay credentials unset (Payments/Subscriptions/Ads remain intentionally LOCKED; set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET & RAZORPAY_WEBHOOK_SECRET before enabling monetization).",
    "[LOCKED_UNSET]"
  );
}

async function runOptionalDbCheck() {
  if (!checkDb || (!mongoUri.startsWith("mongodb://") && !mongoUri.startsWith("mongodb+srv://"))) {
    return;
  }
  try {
    const mongooseMod = await import("mongoose");
    const mongoose = mongooseMod.default ?? mongooseMod;
    await mongoose.connect(mongoUri, {
      dbName: mongoDbName || undefined,
      serverSelectionTimeoutMS: 6000,
    });
    await mongoose.connection.db.admin().ping();
    await mongoose.disconnect();
    record("PASS", "MONGODB_CONNECTIVITY", "Live read-only MongoDB Atlas ping succeeded.", "CONNECTED");
  } catch (err) {
    record(
      "FAIL",
      "MONGODB_CONNECTIVITY",
      `Unable to reach MongoDB Atlas: ${err instanceof Error ? err.message : "connection error"}`,
      "UNREACHABLE"
    );
  }
}

await runOptionalDbCheck();

console.log(`\n=== LAND SPACE FINDER DEPLOYMENT PREFLIGHT (target=${targetArg}) ===`);
for (const c of checks) {
  console.log(
    `  [${c.status.padEnd(30)}] ${c.key.padEnd(26)} ${String(c.value).padEnd(24)} -> ${c.detail}`
  );
}
const passed = checks.length - errors - warnings - blocked;
console.log(
  `\nSummary: ${passed} passed, ${warnings} warnings, ${blocked} blocked (requires credentials), ${errors} failed.`
);

if (errors > 0 || (isRemote && blocked > 0)) {
  process.exit(1);
}
