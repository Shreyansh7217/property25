import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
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

export default async function EditPropertyPage({ params }: PageProps) {
  const { id } = await params;
  const actor = await getCurrentActor();

  if (!actor.isAuthenticated || !actor.userId) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/dashboard/properties/${id}/edit`)}`);
  }

  let draft;
  try {
    draft = await getEditablePropertyDraft(actor, id);
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    if (error instanceof AuthorizationError) {
      return (
        <Card className="border-destructive/30 bg-surface">
          <CardContent className="space-y-4 p-6">
            <h1 className="font-display text-xl font-bold text-destructive">
              Access Denied
            </h1>
            <p className="text-sm text-muted-foreground">{error.message}</p>
            <Button asChild variant="outline">
              <Link href="/dashboard">Return to Dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      );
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
      prisma.user.findUnique({
        where: { id: actor.userId },
        select: {
          fullName: true,
          memberships: {
            where: { status: "ACTIVE" },
            include: {
              organization: {
                select: { id: true, name: true, type: true, status: true, deletedAt: true },
              },
            },
          },
        },
      }),
    ]);

  const storageStatus = getPropertyMediaStorageStatus();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1 gap-1 text-xs">
            <Link href="/dashboard">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Workspace</span>
            </Link>
          </Button>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Edit Property Listing
          </h1>
          <p className="text-xs text-muted-foreground">
            {draft.title} · Ref {draft.referenceCode}
          </p>
        </div>
      </div>

      <PropertyPostingWizard
        categories={categoriesRes.items}
        cities={citiesRes.items}
        amenities={amenities}
        limits={{
          ...settings,
          reReviewOnCriticalEdit: settings.reReviewOnCriticalEdit,
          allowedPurposes: settings.allowedPurposes,
        }}
        storageStatus={storageStatus}
        cmsConfig={cms.config}
        userContext={{
          fullName: user?.fullName ?? "Listing Owner",
          activeRole: actor.activeRole ?? null,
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
    </div>
  );
}
