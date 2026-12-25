import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getPropertyMediaStorageStatus } from "@/lib/property/media-storage";
import { getPublishedPostPropertyCmsConfig } from "@/modules/cms/service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { searchCities } from "@/modules/locations/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import {
  getEditablePropertyDraft,
  getPropertyPostingSettings,
  listAmenitiesCatalog,
} from "@/modules/properties/posting-service";
import { getActiveCategories } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Property | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ id: string }> };

export default async function OwnerPropertyEditPage({ params }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const { id } = await params;
  const actor = await getCurrentActor();

  if (!actor.isAuthenticated || !actor.userId) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/dashboard/owner/properties/${id}/edit`)}`
    );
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
        <Card className="rounded-2xl border-destructive/30 bg-surface">
          <CardContent className="space-y-4 p-6">
            <h1 className="font-display text-xl font-bold text-destructive">
              Access Restricted
            </h1>
            <p className="text-sm text-muted-foreground">{error.message}</p>
            <Button asChild variant="outline">
              <Link href="/dashboard/owner/properties">Back to My Properties</Link>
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
      }),
    ]);

  const storageStatus = getPropertyMediaStorageStatus();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 h-8 gap-1.5 px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-primary"
          >
            <Link href={`/dashboard/owner/properties/${encodeURIComponent(id)}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Property Details</span>
            </Link>
          </Button>
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-[28px]">
            Edit property listing
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {draft.title || "Untitled Draft"} · Ref{" "}
            <span className="font-mono">{draft.referenceCode}</span>
          </p>
        </div>

        <Button
          asChild
          size="sm"
          variant="outline"
          className="h-10 w-fit gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold sm:h-9"
        >
          <Link href={`/dashboard/owner/properties/${encodeURIComponent(id)}/preview`}>
            <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Open Private Preview</span>
          </Link>
        </Button>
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
          fullName: user?.fullName ?? "Property Owner",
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
