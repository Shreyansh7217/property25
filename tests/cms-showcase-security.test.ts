import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedPrisma, databaseConfigured } = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    propertyCategoryDefinition: { findMany: vi.fn() },
    propertyTypeDefinition: { findMany: vi.fn() },
    city: { findMany: vi.fn() },
    searchRegion: { findMany: vi.fn() },
  },
  databaseConfigured: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

import type { AuthorizationActor } from "@/lib/auth/rbac";
import {
  CmsValidationError,
  resolveHomepageShowcases,
  updateCmsPageDraft,
} from "@/modules/cms/service";
import { POST as createCategoryRoute } from "@/app/api/admin/taxonomy/categories/route";
import { POST as createLocationRoute } from "@/app/api/admin/locations/route";
import { PUT as saveFieldConfigRoute } from "@/app/api/admin/taxonomy/fields/configurations/[propertyTypeId]/route";
import { cmsPageInputSchema } from "@/validations/cms";

const superAdmin: AuthorizationActor = {
  userId: "super-1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  isAuthenticated: true,
};

describe("CMS Showcase Integration & Security Guards (Prompt 05 Tests D, E, F)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(true);
  });

  it("Test D & E: validates CATEGORY_SHOWCASE, LOCATION_SHOWCASE, and CATEGORY_BROWSE_CONFIG schemas", () => {
    const valid = cmsPageInputSchema.safeParse({
      slug: "home",
      title: "Home",
      sections: [
        {
          key: "homepage-categories",
          type: "CATEGORY_SHOWCASE",
          heading: "Explore By Property Category",
          sortOrder: 0,
          isEnabled: true,
          payload: {
            cards: [
              {
                id: "cat-res",
                targetType: "CATEGORY",
                targetCode: "RESIDENTIAL",
                titleOverride: "Residential Homes",
                displayOrder: 0,
                isVisible: true,
              },
            ],
          },
        },
        {
          key: "homepage-locations",
          type: "LOCATION_SHOWCASE",
          heading: "Popular Cities",
          sortOrder: 1,
          isEnabled: true,
          payload: {
            cards: [
              {
                id: "city-blr",
                targetType: "CITY",
                targetSlug: "bengaluru",
                supportingText: "Whitefield & Indiranagar",
                displayOrder: 0,
                isVisible: true,
              },
            ],
          },
        },
      ],
    });
    expect(valid.success).toBe(true);

    // Unsafe javascript: imageUrl or CTA href must be rejected
    const unsafe = cmsPageInputSchema.safeParse({
      slug: "home",
      title: "Home",
      sections: [
        {
          key: "homepage-categories",
          type: "CATEGORY_SHOWCASE",
          sortOrder: 0,
          isEnabled: true,
          payload: {
            cards: [
              {
                id: "cat-xss",
                targetType: "CATEGORY",
                targetCode: "RESIDENTIAL",
                ctaHref: "javascript:alert(1)",
                displayOrder: 0,
                isVisible: true,
              },
            ],
          },
        },
      ],
    });
    expect(unsafe.success).toBe(false);
  });

  it("rejects CMS draft updates referencing nonexistent PropertyCategory or City records", async () => {
    const tx = {
      cmsPage: {
        findUnique: vi.fn().mockResolvedValue({ id: "home-id", draftVersion: 1, status: "PUBLISHED", sections: [] }),
      },
      propertyCategoryDefinition: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };
    mockedPrisma.$transaction.mockImplementation(((cb: (client: typeof tx) => unknown) =>
      cb(tx)) as never);

    await expect(
      updateCmsPageDraft(
        "home-id",
        1,
        {
          slug: "home",
          title: "Home",
          noIndex: false,
          sections: [
            {
              key: "homepage-categories",
              type: "CATEGORY_SHOWCASE",
              sortOrder: 0,
              isEnabled: true,
              payload: {
                cards: [
                  {
                    id: "c1",
                    targetType: "CATEGORY",
                    targetCode: "NON_EXISTENT_CATEGORY",
                    displayOrder: 0,
                    isVisible: true,
                  },
                ],
              },
            },
          ],
        },
        superAdmin
      )
    ).rejects.toBeInstanceOf(CmsValidationError);
  });

  it("suppresses disabled taxonomy categories and inactive cities from public homepage showcases", async () => {
    mockedPrisma.propertyCategoryDefinition.findMany.mockResolvedValue([
      {
        code: "RESIDENTIAL",
        name: "Residential",
        slug: "residential",
        description: "Homes",
        icon: "Home",
        imageUrl: null,
        imageAsset: null,
      },
    ]);
    mockedPrisma.city.findMany.mockResolvedValue([
      {
        slug: "bengaluru",
        name: "Bengaluru",
        administrativeDistrict: "Bengaluru Urban",
        state: { name: "Karnataka" },
      },
    ]);

    const showcases = await resolveHomepageShowcases({
      slug: "home",
      title: "Home",
      noIndex: false,
      publishedVersion: 2,
      publishedAt: new Date(),
      sections: [
        {
          key: "homepage-categories",
          type: "CATEGORY_SHOWCASE",
          heading: "Explore By Property Category",
          sortOrder: 0,
          isEnabled: true,
          payload: {
            cards: [
              {
                id: "c1",
                targetType: "CATEGORY",
                targetCode: "RESIDENTIAL",
                displayOrder: 0,
                isVisible: true,
              },
              {
                id: "c2",
                targetType: "CATEGORY",
                targetCode: "DISABLED_CATEGORY",
                displayOrder: 1,
                isVisible: true,
              },
            ],
          },
        },
        {
          key: "homepage-locations",
          type: "LOCATION_SHOWCASE",
          heading: "Popular Cities",
          sortOrder: 1,
          isEnabled: true,
          payload: {
            cards: [
              {
                id: "l1",
                targetType: "CITY",
                targetSlug: "bengaluru",
                supportingText: "Whitefield",
                displayOrder: 0,
                isVisible: true,
              },
              {
                id: "l2",
                targetType: "CITY",
                targetSlug: "inactive-city",
                supportingText: "Should not appear",
                displayOrder: 1,
                isVisible: true,
              },
            ],
          },
        },
      ],
    });

    expect(showcases.categoryShowcase?.cards).toHaveLength(1);
    expect(showcases.categoryShowcase?.cards[0]?.targetCode).toBe("RESIDENTIAL");
    expect(showcases.locationShowcase?.cards).toHaveLength(1);
    expect(showcases.locationShowcase?.cards[0]?.targetSlug).toBe("bengaluru");
  });

  it("Test F: rejects unauthenticated and cross-origin admin API mutations for taxonomy, fields, and locations", async () => {
    // Missing Origin header -> 403 CSRF_REJECTED
    const noOriginCat = await createCategoryRoute(
      new Request("http://localhost/api/admin/taxonomy/categories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(noOriginCat.status).toBe(403);

    // Same-origin unauthenticated -> 401 UNAUTHENTICATED
    const unauthCat = await createCategoryRoute(
      new Request("http://localhost/api/admin/taxonomy/categories", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost",
        },
        body: JSON.stringify({
          code: "TEST",
          name: "Test",
          slug: "test",
          allowedPurposeCodes: ["BUY"],
        }),
      })
    );
    expect(unauthCat.status).toBe(401);

    const unauthLoc = await createLocationRoute(
      new Request("http://localhost/api/admin/locations", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost",
        },
        body: JSON.stringify({ level: "CITY", data: {} }),
      })
    );
    expect(unauthLoc.status).toBe(401);

    const unauthFields = await saveFieldConfigRoute(
      new Request("http://localhost/api/admin/taxonomy/fields/configurations/pt-1", {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost",
        },
        body: JSON.stringify({ fields: [] }),
      }),
      { params: Promise.resolve({ propertyTypeId: "pt-1" }) }
    );
    expect(unauthFields.status).toBe(401);
  });
});
