import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOpaqueToken, hashOpaqueToken, hashPassword, hashRateLimitKey, verifyPassword } from "@/lib/auth/crypto";
import { registrationSchema, safeRedirectPath, normalizePhoneNumber } from "@/validations/auth";
import { hasPermission } from "@/lib/auth/rbac";
import { GUEST_ACTOR } from "@/lib/auth/session";

const originalSecret = process.env.AUTH_SECRET;

beforeAll(() => { process.env.AUTH_SECRET = "test-only-auth-secret-with-at-least-32-bytes"; });
afterAll(() => {
  if (originalSecret === undefined) delete process.env.AUTH_SECRET;
  else process.env.AUTH_SECRET = originalSecret;
});

describe("authentication primitives and input rules", () => {
  it("creates opaque tokens whose stored value is a keyed digest", () => {
    const token = createOpaqueToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{40,60}$/);
    expect(hashOpaqueToken(token)).not.toBe(token);
    expect(hashOpaqueToken(token)).toBe(hashOpaqueToken(token));
    expect(hashRateLimitKey("login", "User@Example.com")).toBe(hashRateLimitKey("login", " user@example.com "));
  });

  it("hashes passwords with a salted adaptive scrypt encoding and verifies the correct value", async () => {
    const first = await hashPassword("long-enough-test-password");
    const second = await hashPassword("long-enough-test-password");
    expect(first).toMatch(/^scrypt\$32768\$8\$3\$/);
    expect(first).not.toBe(second);
    await expect(verifyPassword("long-enough-test-password", first)).resolves.toBe(true);
    await expect(verifyPassword("incorrect-password", first)).resolves.toBe(false);
  }, 20_000);

  it("accepts the five public account types and normalizes email and Indian phone", () => {
    const result = registrationSchema.safeParse({
      fullName: "Aarav Sharma", email: "AARAV@example.com", phone: "98765 43210",
      password: "long-enough-password", confirmPassword: "long-enough-password",
      accountType: "OWNER", termsAccepted: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("aarav@example.com");
      expect(normalizePhoneNumber(result.data.phone)).toBe("+919876543210");
    }
    expect(registrationSchema.safeParse({ fullName: "Admin User", email: "admin@example.com", phone: "+919876543210", password: "long-enough-password", confirmPassword: "long-enough-password", accountType: "SUPER_ADMIN", termsAccepted: true }).success).toBe(false);
  });

  it("blocks unsafe redirects and keeps admin permissions out of public actors", () => {
    expect(safeRedirectPath("/dashboard/profile")).toBe("/dashboard/profile");
    expect(safeRedirectPath("//evil.example/path")).toBe("/dashboard");
    expect(safeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(hasPermission(GUEST_ACTOR, "admin:access_dashboard")).toBe(false);
    expect(hasPermission({ userId: "admin", roles: ["ADMIN"], organizations: [], isAuthenticated: true }, "admin:view_users")).toBe(true);
    expect(hasPermission({ userId: "admin", roles: ["ADMIN"], organizations: [], isAuthenticated: true }, "admin:manage_roles")).toBe(false);
  });
});
