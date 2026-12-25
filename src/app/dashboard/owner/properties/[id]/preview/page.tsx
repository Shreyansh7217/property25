import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Edit3, ExternalLink, Lock } from "lucide-react";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getPublishedPropertyDetailCmsConfig } from "@/modules/cms/service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getPublicPropertyDetailBySlug } from "@/modules/properties/detail-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import type { ListingStatusValue } from "@/validations/property";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Listing Preview | Property25",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ id: string }> };

export default async function OwnerPropertyPreviewPage({ params }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const { id } = await params;
  const actor = await getCurrentActor();

  if (!actor.isAuthenticated || !actor.userId) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/dashboard/owner/properties/${id}/preview`)}`
    );
  }

  const propLookup = await prisma.property.findUnique({
    where: { id },
    select: { slug: true, status: true, deletedAt: true },
  });

  if (!propLookup || propLookup.deletedAt !== null) {
    notFound();
  }

  let detail;
  try {
    detail = await getPublicPropertyDetailBySlug(propLookup.slug, {
      actor,
      allowDraftPreview: true,
    });
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      notFound();
    }
    throw error;
  }

  const cms = await getPublishedPropertyDetailCmsConfig();
  const isPublished = propLookup.status === "ACTIVE";

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:flex-row sm:items-center sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 px-2.5 text-xs font-semibold text-slate-blue-700 hover:bg-background hover:text-primary"
          >
            <Link href={`/dashboard/owner/properties/${encodeURIComponent(id)}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Property</span>
            </Link>
          </Button>
          <PropertyStatusBadge status={propLookup.status as ListingStatusValue} />
          <Badge
            variant="outline"
            className="gap-1 border-slate-blue-200 bg-slate-blue-50 text-[11px] font-semibold text-slate-blue-700"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>
              {isPublished
                ? "Owner Preview (Published Listing)"
                : "Private Draft Preview — Not Publicly Visible"}
            </span>
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            size="sm"
            className="h-9 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <Link href={`/dashboard/owner/properties/${encodeURIComponent(id)}/edit`}>
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Continue Editing</span>
            </Link>
          </Button>
          {isPublished ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-9 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
            >
              <Link href={`/property/${propLookup.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Open Public URL</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <PropertyDetailView property={detail} relatedProperties={[]} cms={cms} />
    </div>
  );
}
