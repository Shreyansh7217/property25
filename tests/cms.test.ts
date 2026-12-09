import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedPrisma, databaseConfigured } = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    cmsPage: { findFirst: vi.fn() },
  },
  databaseConfigured: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

import { AuthorizationError, GUEST_ACTOR } from "@/lib/auth/session";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import { CmsConflictError, getPublishedCmsPage, listCmsPages, updateCmsPageDraft } from "@/modules/cms/service";
import { cmsNavigationSchema, cmsPageInputSchema } from "@/validations/cms";

const superAdmin: AuthorizationActor = {
  userId: "admin-user-1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  isAuthenticated: true,
};

describe("CMS validation, authorization and publication rules", () => {
  beforeEach(() => vi.resetAllMocks());

  it("validates supported section payloads and rejects unsafe or duplicate links/keys", () => {
    const validPage = cmsPageInputSchema.safeParse({
      slug: "about-us",
      title: "About us",
      noIndex: false,
      sections: [{ key: "intro", type: "TEXT", sortOrder: 0, isEnabled: true, payload: { body: "About BhumiSetu." } }],
    });
    expect(validPage.success).toBe(true);

    const duplicateSections = cmsPageInputSchema.safeParse({
      slug: "about-us",
      title: "About us",
      sections: [
        { key: "intro", type: "TEXT", sortOrder: 0, isEnabled: true, payload: { body: "One" } },
        { key: "intro", type: "TEXT", sortOrder: 1, isEnabled: true, payload: { body: "Two" } },
      ],
    });
    expect(duplicateSections.success).toBe(false);
    expect(cmsNavigationSchema.safeParse({ placement: "HEADER", items: [{ id: "unsafe", label: "Unsafe", href: "javascript:alert(1)", enabled: true }] }).success).toBe(false);
  });

  it("does not authorize guest CMS requests at the domain service boundary", async () => {
    await expect(listCmsPages({}, GUEST_ACTOR)).rejects.toBeInstanceOf(AuthorizationError);
    expect(mockedPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects stale draft versions before changing CMS rows", async () => {
    const tx = {
      cmsPage: {
        findUnique: vi.fn().mockResolvedValue({ id: "page-1", draftVersion: 7, sections: [] }),
        updateMany: vi.fn(),
      },
    };
    mockedPrisma.$transaction.mockImplementation(((callback: (client: typeof tx) => Promise<unknown>) => callback(tx)) as never);

    await expect(updateCmsPageDraft("page-1", 6, {
      slug: "about-us", title: "About us", noIndex: false, sections: [],
    }, superAdmin)).rejects.toBeInstanceOf(CmsConflictError);
    expect(tx.cmsPage.updateMany).not.toHaveBeenCalled();
  });

  it("keeps the current public snapshot unchanged while saving a published page draft", async () => {
    const tx = {
      cmsPage: {
        findUnique: vi.fn().mockResolvedValue({ id: "page-1", draftVersion: 7, status: "PUBLISHED", sections: [] }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "page-1", draftVersion: 8 }),
      },
      cmsSection: { deleteMany: vi.fn(), createMany: vi.fn() },
      cmsRevision: { aggregate: vi.fn().mockResolvedValue({ _max: { revisionNumber: 4 } }), create: vi.fn() },
      auditLog: { create: vi.fn() },
    };
    mockedPrisma.$transaction.mockImplementation(((callback: (client: typeof tx) => Promise<unknown>) => callback(tx)) as never);

    await updateCmsPageDraft("page-1", 7, {
      slug: "about-us", title: "Updated draft", noIndex: false, sections: [],
    }, superAdmin);
    const updateData = tx.cmsPage.updateMany.mock.calls[0]?.[0]?.data;
    expect(updateData).toMatchObject({ title: "Updated draft", draftVersion: 8, status: "PUBLISHED" });
    expect(updateData).not.toHaveProperty("publishedContent");
    expect(updateData).not.toHaveProperty("publishedVersion");
  });

  it("public CMS reads query published state only and return no draft content", async () => {
    databaseConfigured.mockReturnValue(true);
    mockedPrisma.cmsPage.findFirst.mockResolvedValue(null);
    await expect(getPublishedCmsPage("draft-page")).resolves.toBeNull();
    expect(mockedPrisma.cmsPage.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ publishedSlug: "draft-page", status: "PUBLISHED" }),
    }));
  });
});
