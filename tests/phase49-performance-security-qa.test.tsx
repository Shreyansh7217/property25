import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import nextConfigFactory from "@/../next.config";
import robots from "@/app/robots";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { safeRedirectPath } from "@/validations/auth";
import { getMongooseModel } from "@/models/registry";
import { GET as getAdminProperties } from "@/app/api/admin/properties/route";
import { GET as getAdminUsers } from "@/app/api/admin/users/route";
import { GET as getAdminAuditLogs } from "@/app/api/admin/cms/audit-logs/route";
import { GET as getAdminMfaStatus } from "@/app/api/admin/security/mfa-status/route";
import { GET as getOwnerOverview } from "@/app/api/owner/overview/route";
import { GET as getBrokerLeads } from "@/app/api/broker/leads/route";
import { GET as getPaymentsHistory } from "@/app/api/payments/history/route";
import { POST as postRazorpayWebhook } from "@/app/api/webhooks/razorpay/route";

function walkTsxFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsxFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("Phase 49 — Platform Performance, Security Hardening, DB Optimization & SEO QA", () => {
  it("escapes script-breaking characters in serializeSafeJsonLd and leaves zero unescaped JSON-LD injections in src/app", () => {
    const payload = {
      name: "Luxury Home </script><script>alert('xss')</script> & More",
      lineSep: "a\u2028b\u2029c",
    };
    const serialized = serializeSafeJsonLd(payload);
    expect(serialized).not.toContain("</script>");
    expect(serialized).not.toContain("<script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
    expect(serialized).not.toContain("\u2028");
    expect(serialized).not.toContain("\u2029");
    expect(JSON.parse(serialized)).toEqual(payload);

    const appFiles = walkTsxFiles(path.resolve(process.cwd(), "src/app"));
    const unescaped: string[] = [];
    for (const file of appFiles) {
      const src = fs.readFileSync(file, "utf8");
      if (/dangerouslySetInnerHTML=\{\{\s*__html:\s*JSON\.stringify\(/.test(src)) {
        unescaped.push(path.relative(process.cwd(), file));
      }
    }
    expect(unescaped).toEqual([]);
  });

  it("blocks external and protocol-relative open redirects via safeRedirectPath", () => {
    expect(safeRedirectPath("https://evil.example.com/phish", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.example.com", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("javascript:alert(1)", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/property/lodha-world-towers-worli-mumbai", "/dashboard")).toBe(
      "/property/lodha-world-towers-worli-mumbai"
    );
  });

  it("emits hardened browser security headers and expanded optimizePackageImports in next.config.ts", async () => {
    const cfg = nextConfigFactory("phase-production-build");
    expect(cfg.poweredByHeader).toBe(false);
    expect(cfg.compress).toBe(true);
    expect(cfg.experimental?.optimizePackageImports).toContain("motion");
    expect(cfg.experimental?.optimizePackageImports).toContain("lucide-react");

    const headerRules = (await cfg.headers?.()) ?? [];
    const globalRule = headerRules.find((r) => r.source === "/(.*)");
    expect(globalRule).toBeDefined();
    const map = new Map(globalRule!.headers.map((h) => [h.key, h.value]));

    expect(map.get("X-Content-Type-Options")).toBe("nosniff");
    expect(map.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(map.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(map.get("Cross-Origin-Opener-Policy")).toBe("same-origin-allow-popups");
    expect(map.get("Permissions-Policy")).toContain("camera=()");
    expect(
      map.has("Content-Security-Policy") || map.has("Content-Security-Policy-Report-Only")
    ).toBe(true);
  });

  it("disallows private dashboards, accounts, auth, and internal design-system routes in robots.ts", async () => {
    const res = await robots();
    const rules = Array.isArray(res.rules) ? res.rules[0] : res.rules;
    const disallowed = Array.isArray(rules?.disallow) ? rules.disallow : [];
    for (const prefix of [
      "/api/",
      "/admin/",
      "/dashboard/",
      "/account/",
      "/complete-profile",
      "/design-system/",
      "/login",
      "/register",
    ]) {
      expect(disallowed).toContain(prefix);
    }
  });

  it("registers real compound indexes on Property, Enquiry, Lead, and AuditLog schemas", () => {
    const propIndexes = getMongooseModel("Property").schema.indexes().map(([spec]) => spec);
    expect(
      propIndexes.some(
        (spec) =>
          spec.status === 1 &&
          spec.deletedAt === 1 &&
          spec.transactionType === 1 &&
          spec.category === 1 &&
          spec.price === 1
      )
    ).toBe(true);
    expect(
      propIndexes.some(
        (spec) => spec.ownerId === 1 && spec.status === 1 && spec.deletedAt === 1
      )
    ).toBe(true);

    const enquiryIndexes = getMongooseModel("Enquiry").schema.indexes().map(([spec]) => spec);
    expect(
      enquiryIndexes.some((spec) => spec.propertyId === 1 && spec.createdAt === -1)
    ).toBe(true);

    const leadIndexes = getMongooseModel("Lead").schema.indexes().map(([spec]) => spec);
    expect(
      leadIndexes.some((spec) => spec.assignedToId === 1 && spec.status === 1)
    ).toBe(true);

    const auditIndexes = getMongooseModel("AuditLog").schema.indexes().map(([spec]) => spec);
    expect(auditIndexes.some((spec) => spec.createdAt === -1)).toBe(true);
  });

  it("enforces strict server-side auth denials across Admin, Owner, Broker, Payment & Webhook endpoints", async () => {
    const checks: Array<{ name: string; response: Response }> = [
      {
        name: "GET /api/admin/properties",
        response: await getAdminProperties(new NextRequest("http://localhost:3000/api/admin/properties")),
      },
      {
        name: "GET /api/admin/users",
        response: await getAdminUsers(new NextRequest("http://localhost:3000/api/admin/users")),
      },
      {
        name: "GET /api/admin/cms/audit-logs",
        response: await getAdminAuditLogs(new NextRequest("http://localhost:3000/api/admin/cms/audit-logs")),
      },
      {
        name: "GET /api/admin/security/mfa-status",
        response: await getAdminMfaStatus(),
      },
      {
        name: "GET /api/owner/overview",
        response: await getOwnerOverview(),
      },
      {
        name: "GET /api/broker/leads",
        response: await getBrokerLeads(new NextRequest("http://localhost:3000/api/broker/leads")),
      },
      {
        name: "GET /api/payments/history",
        response: await getPaymentsHistory(new Request("http://localhost:3000/api/payments/history")),
      },
      {
        name: "POST /api/webhooks/razorpay (invalid signature)",
        response: await postRazorpayWebhook(
          new Request("http://localhost:3000/api/webhooks/razorpay", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-razorpay-signature": "0".repeat(64),
            },
            body: JSON.stringify({ event: "payment.captured" }),
          })
        ),
      },
    ];

    for (const c of checks) {
      expect(
        [400, 401, 403, 503].includes(c.response.status),
        `${c.name} returned unexpected ${c.response.status}`
      ).toBe(true);
    }
  });

  it("keeps cross-request AUTHORIZATION_MODELS uncached while enabling query-scoped snapshot deduplication and public cache invalidation", () => {
    const adapterSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/db/mongoose-adapter.ts"),
      "utf8"
    );
    expect(adapterSrc).toContain("const AUTHORIZATION_MODELS = new Set");
    expect(adapterSrc).toContain("queryReadSnapshot");
    expect(adapterSrc).toContain("runWithQueryReadSnapshot");

    for (const svc of [
      "src/modules/properties/admin-service.ts",
      "src/modules/properties/admin-detail-service.ts",
      "src/modules/properties/posting-service.ts",
    ]) {
      const src = fs.readFileSync(path.resolve(process.cwd(), svc), "utf8");
      expect(src).toContain("invalidatePublicMarketplaceCache");
      expect(src).toContain("PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES");
    }
  });
});
