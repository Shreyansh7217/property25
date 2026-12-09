import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { Button } from "@/components/ui/button";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getPropertyMediaStorageStatus } from "@/lib/property/media-storage";
import { getPublishedPostPropertyCmsConfig } from "@/modules/cms/service";
import { searchCities } from "@/modules/locations/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import {
  getEditablePropertyDraft,
  getPropertyPostingSettings,
  listAmenitiesCatalog,
} from "@/modules/properties/posting-service";
import { getActiveCategories } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminEditPropertyPage({ params }: PageProps) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "property:moderate");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Admin Property Editor" />;
    }
    throw error;
  }

  const { id } = await params;

  let draft;
  try {
    draft = await getEditablePropertyDraft(actor, id);
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    throw error;
  }

  const [cms, settings, categoriesRes, citiesRes, amenities, user, draftCityRow] =
    await Promise.all([
      getPublishedPostPropertyCmsConfig(),
      getPropertyPostingSettings(),
      getActiveCategories({ includeTypes: true }),
      searchCities("", { popularOnly: true, includeRegions: false, limit: 35 }),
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
      draft.cityId
        ? prisma.city.findUnique({
          where: { id: draft.cityId },
          include: { state: { include: { country: true } } },
        })
        : Promise.resolve(null),
    ]);

  const initialCities = [...citiesRes.items];
  if (draftCityRow && !initialCities.some((c) => c.id === draftCityRow.id)) {
    initialCities.unshift({
      id: draftCityRow.id,
      kind: "CITY",
      name: draftCityRow.name,
      slug: draftCityRow.slug,
      stateId: draftCityRow.stateId,
      stateName: draftCityRow.state?.name ?? null,
      stateCode: draftCityRow.state?.code ?? null,
      districtId: draftCityRow.districtId ?? null,
      districtName: draftCityRow.administrativeDistrict ?? null,
      countryCode: draftCityRow.state?.country?.code ?? "IN",
      administrativeDistrict: draftCityRow.administrativeDistrict ?? null,
      description: null,
      isPopular: Boolean(draftCityRow.isPopular),
      aliases: [],
      matchedAlias: null,
    });
  }

  const storageStatus = getPropertyMediaStorageStatus();

  return (
    <AdminShell
      title={`Edit Property: ${draft.title}`}
      eyebrow={`Property Inventory · Ref ${draft.referenceCode}`}
      description="Update classification, city/locality, pricing, specifications, amenities, photo gallery, floor plans, or publication state."
      actions={
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href={`/admin/properties/${id}`}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Property Inspector</span>
          </Link>
        </Button>
      }
    >
      <PropertyPostingWizard
        categories={categoriesRes.items}
        cities={initialCities}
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
        initialDraft={{
          ...draft,
          media: draft.media.map((m) => ({
            ...m,
            mediaType: m.mediaType,
          })),
        }}
      />
    </AdminShell>
  );
}
