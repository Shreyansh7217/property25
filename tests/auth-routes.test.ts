import { describe, expect, it } from "vitest";
import { GET as getOwnProfile } from "@/app/api/account/profile/route";
import { POST as login } from "@/app/api/auth/login/route";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";

describe("authentication route protections", () => {
  it("returns 401 for account data without a server-side session", async () => {
    const response = await getOwnProfile();
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ error: "UNAUTHENTICATED" });
  });

  it("rejects a login mutation without a same-origin Origin before touching the database", async () => {
    const request = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "person@example.com", password: "long-enough-password" }),
    });
    const response = await login(request);
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ error: "CSRF_REJECTED" });
  });

  it("rejects oversized auth request bodies", async () => {
    const request = new Request("http://localhost/api/auth/register", { method: "POST", body: "x".repeat(64) });
    await expect(readJsonBody(request, 32)).rejects.toMatchObject({ code: "BODY_TOO_LARGE", statusCode: 413 });
  });

  it("returns 503 DATABASE_UNAVAILABLE when MongoDB is unreachable instead of a generic 500 error", async () => {
    const mongoErr = new Error("connect ECONNREFUSED 127.0.0.1:27017");
    mongoErr.name = "MongooseServerSelectionError";
    const response = authErrorResponse(mongoErr);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: "DATABASE_UNAVAILABLE" });
  });
});
