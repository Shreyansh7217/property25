import type { Metadata } from "next";
import {
  PropertySearchPage,
  runPageSearch,
} from "@/components/search/property-search-page";
import { getPublishedSearchPageConfig } from "@/modules/cms/service";
import { resolveAdvancedSearchSeoMetadata } from "@/modules/seo/service";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

export const dynamic = "force-dynamic";

interface PropertiesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: PropertiesPageProps): Promise<Metadata> {
  const { filters } = parseAdvancedSearchUrl(await searchParams);
  const [cms, result] = await Promise.all([
    getPublishedSearchPageConfig(),
    runPageSearch(filters),
  ]);

  return resolveAdvancedSearchSeoMetadata({
    filters,
    cmsTitleTemplate: cms?.config?.seoTitleTemplate ?? cms?.seoTitle,
    cmsDescriptionTemplate:
      cms?.config?.seoDescriptionTemplate ?? cms?.seoDescription,
    cmsOgImageUrl: cms?.config?.ogImageUrl,
    // An outage says nothing about inventory, so it must not drop the page from search engines.
    totalCount: result.dbStatus === "connected" ? result.totalCount : undefined,
  });
}

export default async function PropertiesSearchPage({
  searchParams,
}: PropertiesPageProps) {
  const { filters, warnings } = parseAdvancedSearchUrl(await searchParams);
  return <PropertySearchPage filters={filters} warnings={warnings} />;
}
