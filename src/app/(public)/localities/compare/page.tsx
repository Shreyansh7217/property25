import type { Metadata } from "next";
import { DiscoveryBreadcrumb } from "@/components/discovery/discovery-primitives";
import { LocalityCompareWorkspace } from "@/components/locality/locality-compare-workspace";
import { getLocalityComparisonPageData } from "@/modules/locality/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(val: string | string[] | undefined): string | null {
  if (Array.isArray(val)) return val[0]?.trim() || null;
  return val?.trim() || null;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [sp, globalSeo] = await Promise.all([
    searchParams,
    getPublishedSeoGlobalConfig(),
  ]);
  const a = firstParam(sp.a);
  const b = firstParam(sp.b);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `Compare Localities & Neighborhood Markets | ${globalSeo.siteName}`;
  const description =
    "Compare two Indian localities side by side across published sale and rental inventory, category-separated asking price ranges, and active projects on property25.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${baseUrl}/localities/compare` },
    robots: a || b ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/localities/compare`,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function LocalitiesComparePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const a = firstParam(sp.a);
  const b = firstParam(sp.b);
  const data = await getLocalityComparisonPageData(a, b);

  return (
    <div className="min-h-screen bg-section pb-16 pt-6 sm:pt-8">
      <div className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6 lg:px-8">
        <DiscoveryBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Cities", href: "/cities" },
            { label: "Compare Localities" },
          ]}
        />

        <h1 className="sr-only">Compare Localities</h1>

        <LocalityCompareWorkspace
          localityA={data.localityA}
          localityB={data.localityB}
          availableLocalities={data.availableLocalities}
          duplicateSelection={data.duplicateSelection}
          missingRequestedKeys={data.missingRequestedKeys}
        />
      </div>
    </div>
  );
}
