import { MongoMemoryServer } from "mongodb-memory-server";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";

async function main() {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGODB_URI: mongo.getUri(),
    MONGODB_DB_NAME: "property25_claim_qa",
    DATABASE_URL: "",
    AUTH_SECRET: randomBytes(48).toString("hex"),
    NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3100",
    SESSION_COOKIE_NAME: "bhumisetu_session",
    PUBLIC_WAITLIST_MODE: "true",
    AUTH_DEV_MAIL_CAPTURE: "true",
    EMAIL_PROVIDER: "",
    RESEND_API_KEY: "",
    EMAIL_FROM: "",
    EARLY_ACCESS_NOTIFICATION_EMAILS: "",
    EARLY_ACCESS_POPUP_ENABLED: "true",
    EARLY_ACCESS_CAMPAIGN_START_AT: "",
    EARLY_ACCESS_CAMPAIGN_END_AT: "",
    EARLY_ACCESS_OFFER_PRICE: "25",
  });
  const { prisma } = await import("../src/lib/db/client");
  const { hashOpaqueToken } = await import("../src/lib/auth/crypto");
  const user = await prisma.user.create({ data: {
    fullName: "Claim QA Admin", email: "claims@hercules.local", status: "ACTIVE", emailVerifiedAt: new Date(),
  } });
  await prisma.roleAssignment.create({ data: { userId: user.id, role: "SUPER_ADMIN", status: "ACTIVE" } });
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000);
  await prisma.authenticationSession.create({ data: {
    userId: user.id, tokenHash: hashOpaqueToken(token), activeRole: "SUPER_ADMIN", persistent: false,
    expiresAt, lastSeenAt: new Date(),
  } });
  await mkdir(".hercules/cache", { recursive: true, mode: 0o700 });
  await writeFile(".hercules/cache/claim-admin-auth.json", JSON.stringify({
    cookies: [{ name: "bhumisetu_session", value: token, domain: "127.0.0.1", path: "/", expires: Math.floor(expiresAt.getTime() / 1000), httpOnly: true, secure: false, sameSite: "Lax" }], origins: [],
  }), { mode: 0o600 });
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3100"], { env: process.env, stdio: "inherit" });
  const stop = async () => { next.kill("SIGTERM"); await mongo.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  console.log("Isolated claim QA database and admin session ready; starting app on port 3100.");
}
main().catch((error) => { console.error(error); process.exit(1); });
