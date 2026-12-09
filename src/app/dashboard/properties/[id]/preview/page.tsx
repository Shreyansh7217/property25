import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Edit3 } from "lucide-react";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { Button } from "@/components/ui/button";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getPublishedPropertyDetailCmsConfig } from "@/modules/cms/service";
import { getPublicPropertyDetailBySlug } from "@/modules/properties/detail-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Listing Preview | property25",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PrivatePropertyPreviewPage({ params }: PageProps) {
  const { id } = await params;
  const actor = await getCurrentActor();

  if (!actor.isAuthenticated) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/dashboard/properties/${id}/preview`)}`);
  }

  const propLookup = await prisma.property.findUnique({
    where: { id },
    select: { slug: true, deletedAt: true },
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/dashboard">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Workspace</span>
            </Link>
          </Button>
          <span className="text-xs font-medium text-muted-foreground">
            Private Preview · Protected from Public Indexing
          </span>
        </div>
        <Button asChild variant="accent" size="sm" className="gap-1.5">
          <Link href={`/dashboard/properties/${id}/edit`}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Continue Editing</span>
          </Link>
        </Button>
      </div>

      <PropertyDetailView
        property={detail}
        relatedProperties={[]}
        cms={cms}
      />
    </div>
  );
}
