import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { SearchFiltersConsole } from "@/components/admin/search-filters-console";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getActiveCategories, getAllowedPurposes } from "@/modules/taxonomy/service";
import {
  SEED_LISTING_PURPOSES,
  SEED_PROPERTY_CATEGORIES,
  SEED_PROPERTY_TYPES,
} from "@/modules/taxonomy/seed-data";

export const dynamic = "force-dynamic";

export default async function AdminSearchFiltersPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_search");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Search filters & presets studio" />;
    }
    throw error;
  }

  const [purposesRes, categoriesRes] = await Promise.all([
    getAllowedPurposes(),
    getActiveCategories({ includeTypes: true }),
  ]);

  const purposes =
    purposesRes.items.length > 0
      ? purposesRes.items
      : SEED_LISTING_PURPOSES.map((p) => ({
          id: p.code,
          code: p.code,
          name: p.name,
          slug: p.slug,
          description: p.description,
          displayOrder: p.displayOrder,
        }));

  const categories =
    categoriesRes.items.length > 0
      ? categoriesRes.items
      : SEED_PROPERTY_CATEGORIES.map((cat) => ({
          id: cat.code,
          code: cat.code,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          icon: cat.icon,
          imageUrl: null,
          legacyCategory: cat.legacyCategory,
          supportsNewProjects: cat.supportsNewProjects,
          displayOrder: cat.displayOrder,
          allowedPurposes: purposes.filter((p) => cat.allowedPurposes.includes(p.code)),
          propertyTypeCount: 0,
          propertyTypes: SEED_PROPERTY_TYPES.filter((pt) => pt.categoryCode === cat.code).map(
            (pt) => ({
              id: pt.slug,
              categoryId: cat.code,
              categoryCode: cat.code,
              categorySlug: cat.slug,
              categoryName: cat.name,
              code: pt.code,
              name: pt.name,
              slug: pt.slug,
              description: pt.description,
              icon: pt.icon,
              imageUrl: null,
              legacyPropertyType: pt.legacyPropertyType,
              supportsNewProjects: pt.supportsNewProjects,
              schemaVersion: 1,
              displayOrder: pt.displayOrder,
              contextCategoryCodes: [],
              allowedPurposes: purposes.filter((p) => pt.allowedPurposes.includes(p.code)),
            })
          ),
        }));

  return <SearchFiltersConsole purposes={purposes} categories={categories} />;
}
