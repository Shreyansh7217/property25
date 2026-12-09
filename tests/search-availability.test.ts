import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/modules/search/service", () => ({ executeAdvancedPropertySearch: vi.fn() }));
vi.mock("@/modules/properties/service", () => ({ searchActiveProperties: vi.fn() }));
import { executeAdvancedPropertySearch } from "@/modules/search/service";
import { searchActiveProperties } from "@/modules/properties/service";
import { GET as advancedGET } from "@/app/api/search/properties/route";
import { GET as legacyGET } from "@/app/api/properties/search/route";

describe("Search API availability contract", () => {
  beforeEach(() => vi.clearAllMocks());
  for (const [name, handler, query] of [
    ["advanced", advancedGET, executeAdvancedPropertySearch],
    ["legacy", legacyGET, searchActiveProperties],
  ] as const) {
    for (const dbStatus of ["unreachable", "unconfigured", "connected"] as const) {
      it(`${name}: distinguishes ${dbStatus} from a successful empty search`, async () => {
        vi.mocked(query).mockResolvedValue({ items: [], totalCount: 0, validationErrors: [], dbStatus } as never);
        const response = await handler(new NextRequest("http://localhost:3000/api/search/properties"));
        expect(response.status).toBe(dbStatus === "connected" ? 200 : 503);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        const body = await response.json();
        expect(body.items).toEqual([]);
        expect(body.error).toBe(dbStatus === "connected" ? undefined : "PROPERTY_SEARCH_UNAVAILABLE");
      });
    }
  }
});
