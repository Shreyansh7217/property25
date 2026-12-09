import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getPropertyMediaStorageStatus } from "@/lib/property/media-storage";
import { getPublishedPostPropertyCmsConfig } from "@/modules/cms/service";
import { searchCities } from "@/modules/locations/service";
import {
  getPropertyPostingSettings,
  listAmenitiesCatalog,
} from "@/modules/properties/posting-service";
import { getActiveCategories } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

export default async function AdminNewPropertyPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "property:moderate");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Admin Property Creator" />;
    }
    throw error;
  }

  const [cms, settings, categoriesRes, citiesRes, amenities, user] =
    await Promise.all([
      getPublishedPostPropertyCmsConfig(),
      getPropertyPostingSettings(),
      getActiveCategories({ includeTypes: true }),
      searchCities("", { popularOnly: false, includeRegions: false, limit: 30 }),
      listAmenitiesCatalog(),
      actor.userId
        ? prisma.user.findUnique({
            where: { id: actor.userId },
            select: {
              fullName: true,
              memberships: {
                where: { status: "ACTIVE" },
                include: {
                  organization: {
                    select: {
                      id: true,
                      name: true,
                      type: true,
                      status: true,
                      deletedAt: true,
                    },
                  },
                },
              },
            },
          })
        : Promise.resolve(null),
    ]);

  const storageStatus = getPropertyMediaStorageStatus();

  return (
    <AdminShell
      title="Add Property Listing"
      eyebrow="Property Taxonomy & Inventory"
      description="Create an authorized residential, commercial, PG, or plot listing, attach photos and brochures, save a draft, or publish directly to the live property25 marketplace."
    >
      <PropertyPostingWizard
        categories={categoriesRes.items}
        cities={citiesRes.items}
        amenities={amenities}
        limits={{
          ...settings,
          reReviewOnCriticalEdit: false,
          allowedPurposes: settings.allowedPurposes,
        }}
        storageStatus={storageStatus}
        cmsConfig={cms.config}
        userContext={{
          fullName: user?.fullName ?? "property25 Super Admin",
          activeRole: actor.activeRole ?? "SUPER_ADMIN",
          roles: actor.roles,
          organizations: (user?.memberships ?? [])
            .filter((m) => m.organization.deletedAt === null)
            .map((m) => ({
              id: m.organization.id,
              name: m.organization.name,
              type: m.organization.type,
              status: m.organization.status,
            })),
        }}
      />
    </AdminShell>
  );
}
