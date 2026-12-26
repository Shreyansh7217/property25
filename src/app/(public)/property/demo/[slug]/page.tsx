import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import {
  getDemoPropertyDetailBySlug,
  getDemoRelatedProperties,
  isDemoPreviewEnabled,
} from "@/lib/property/demo-details";
import { getPublishedPropertyDetailCmsConfig } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!isDemoPreviewEnabled()) {
    notFound();
  }
  const { slug } = await params;
  const demo = getDemoPropertyDetailBySlug(slug);
  if (!demo) {
    notFound();
  }
  return {
    title: { absolute: `${demo.title} | Demo Detail Preview | property25` },
    description: demo.description,
    robots: { index: false, follow: false },
  };
}

export default async function DemoPropertyDetailPage({ params }: PageProps) {
  if (!isDemoPreviewEnabled()) {
    notFound();
  }

  const [{ slug }, cms] = await Promise.all([
    params,
    getPublishedPropertyDetailCmsConfig(),
  ]);

  const demo = getDemoPropertyDetailBySlug(slug);
  if (!demo) {
    notFound();
  }

  const related = getDemoRelatedProperties(slug, cms.config.relatedConfig.maxCards);

  return (
    <PropertyDetailView
      property={demo}
      relatedProperties={related}
      cms={cms}
    />
  );
}
