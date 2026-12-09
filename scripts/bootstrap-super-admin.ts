import { Prisma } from "../src/lib/db/types";
import { prisma } from "../src/lib/db/client";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createOpaqueToken, getAuthSecret, hashPassword } from "../src/lib/auth/crypto";

async function ask(label: string) {
  const readline = createInterface({ input: stdin, output: stdout });
  try { return (await readline.question(label)).trim(); }
  finally { readline.close(); }
}

async function askSecret(label: string) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") throw new Error("Run this command in an interactive terminal so the password is not echoed.");
  stdout.write(label);
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise<string>((resolve, reject) => {
    let value = "";
    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.off("data", onData);
      stdout.write("\n");
    };
    const onData = (chunk: Buffer) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") { cleanup(); reject(new Error("Cancelled.")); return; }
        if (character === "\r" || character === "\n") { cleanup(); resolve(value); return; }
        if (character === "\u007f" || character === "\b") value = value.slice(0, -1);
        else if (character >= " ") value += character;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  if (process.env.ALLOW_SUPER_ADMIN_BOOTSTRAP !== "true") throw new Error("Set ALLOW_SUPER_ADMIN_BOOTSTRAP=true for this one-time interactive operation.");
  getAuthSecret();
  if (await prisma.user.count({ where: { status: "ACTIVE", deletedAt: null, roleAssignments: { some: { role: "SUPER_ADMIN", status: "ACTIVE" } } } })) {
    throw new Error("An active super administrator already exists. Bootstrap is disabled after the first account.");
  }
  const fullName = await ask("Administrator full name: ");
  const email = (await ask("Administrator email: ")).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) throw new Error("Enter a valid email address.");
  const password = await askSecret("New password (12+ characters, input hidden): ");
  if (password.length < 12 || password.trim().length < 12 || password.length > 128) throw new Error("Password must contain at least 12 non-space characters and no more than 128 characters.");
  const confirm = await askSecret("Confirm password: ");
  if (password !== confirm) throw new Error("Passwords do not match.");
  if (await ask("Type BOOTSTRAP to create this administrator: ") !== "BOOTSTRAP") throw new Error("Bootstrap confirmation did not match. No account was created.");
  if (fullName.length < 2 || fullName.length > 120) throw new Error("Enter a name between 2 and 120 characters.");
  if (await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } })) throw new Error("An account with that email already exists. Choose a new administrator email.");

  const passwordHash = await hashPassword(password);
  const opaqueAuditId = createOpaqueToken().slice(0, 12);
  const user = await prisma.$transaction(async (tx) => {
    const activeAdmins = await tx.roleAssignment.count({ where: { role: "SUPER_ADMIN", status: "ACTIVE", user: { status: "ACTIVE", deletedAt: null } } });
    if (activeAdmins > 0) throw new Error("A super administrator was created while this command was running. No account was added.");
    const created = await tx.user.create({
      data: {
        email, fullName, passwordHash, roles: ["BUYER", "SUPER_ADMIN"], status: "ACTIVE", emailVerifiedAt: new Date(),
        profile: { create: { accountType: "BUYER" } },
        roleAssignments: { create: [{ role: "BUYER", status: "ACTIVE" }, { role: "SUPER_ADMIN", status: "ACTIVE" }] },
        notificationPreferences: { create: {} },
      },
      select: { id: true, email: true, fullName: true },
    });
    await tx.auditLog.create({ data: { actorId: created.id, action: "auth.bootstrap.super_admin", entityType: "User", entityId: created.id, previousState: Prisma.DbNull, nextState: { bootstrapId: opaqueAuditId } } });
    return created;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  stdout.write(`Created verified SUPER_ADMIN account for ${user.email}. Sign in through /login.\n`);
}

main().catch((error: unknown) => {
  console.error("Super administrator bootstrap failed:", error instanceof Error ? error.message : "Unexpected error.");
  process.exitCode = 1;
}).finally(async () => { await prisma.$disconnect(); });
