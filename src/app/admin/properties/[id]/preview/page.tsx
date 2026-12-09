import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Edit3, ExternalLink, Eye, ShieldCheck } from "lucide-react";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { getPublishedPropertyDetailCmsConfig } from "@/modules/cms/service";
import { getPublicPropertyDetailBySlug } from "@/modules/properties/detail-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Property Preview | Super Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminPropertyPreviewPage({ params }: PageProps) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "property:moderate");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Admin Property Preview" />;
    }
    throw error;
  }

  if (!isDatabaseConfigured()) {
    notFound();
  }

  const { id } = await params;
  const propLookup = await prisma.property.findUnique({
    where: { id },
    select: { id: true, slug: true, referenceCode: true, status: true, deletedAt: true },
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
    <AdminShell
      title="Private Property Preview"
      eyebrow={`Ref ${propLookup.referenceCode} · Protected Admin Preview`}
      description="Inspect exactly how this listing renders on property25 before or after publication. Preview pages are strictly excluded from public indexing."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/properties">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inventory</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href={`/admin/properties/${propLookup.id}`}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inspector</span>
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href={`/admin/properties/${propLookup.id}/edit`}>
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Continue Editing</span>
            </Link>
          </Button>
          {propLookup.status === "ACTIVE" ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href={`/property/${propLookup.slug}`} target="_blank">
                <span>Open Live Page</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div
          data-testid="admin-private-preview-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Eye className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="font-semibold text-primary">
              Super Admin Preview Mode
            </span>
            <Badge variant={propLookup.status === "ACTIVE" ? "success" : "warning"}>
              {propLookup.status.replaceAll("_", " ")}
            </Badge>
          </div>
          <span className="text-muted-foreground">
            {propLookup.status === "ACTIVE"
              ? "Currently visible on public search."
              : "Unpublished — hidden from public search & search engines."}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-subtle">
          <PropertyDetailView
            property={detail}
            relatedProperties={[]}
            cms={cms}
          />
        </div>
      </div>
    </AdminShell>
  );
}
