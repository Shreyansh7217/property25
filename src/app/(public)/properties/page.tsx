import type { Metadata } from "next";
import {
  AdvancedSearchWorkspace,
  type SearchPageCmsContent,
} from "@/components/search/advanced-search-workspace";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { resolveCategoryImage } from "@/lib/constants/media-assets";
import { getPublishedSearchPageConfig } from "@/modules/cms/service";
import { getUserSavedPropertyIds } from "@/modules/properties/saved-property-service";
import {
  getPublishedSeoLocationMetadata,
  resolveAdvancedSearchSeoMetadata,
} from "@/modules/seo/service";
import {
  buildFaqPageJsonLd,
  serializeSafeJsonLd,
} from "@/modules/seo/structured-data";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import { searchPanIndiaCities } from "@/modules/locations/pan-india-queries";
import {
  SEED_INDIAN_CITIES,
  SEED_INDIAN_STATES,
  SEED_SEARCH_REGIONS,
} from "@/modules/locations/seed-data";
import {
  executeAdvancedPropertySearch,
  getPublicSearchPresets,
} from "@/modules/search/service";
import {
  getActiveCategories,
  getAllowedPurposes,
  type PublicCategoryDto,
  type PublicListingPurposeDto,
} from "@/modules/taxonomy/service";
import {
  SEED_LISTING_PURPOSES,
  SEED_PROPERTY_CATEGORIES,
  SEED_PROPERTY_TYPES,
} from "@/modules/taxonomy/seed-data";
import {
  parseAdvancedSearchUrl,
} from "@/validations/search-config";

export const dynamic = "force-dynamic";

function buildOfflineReferencePurposes(): PublicListingPurposeDto[] {
  return SEED_LISTING_PURPOSES.map((p) => ({
    id: `offline-purpose-${p.code.toLowerCase()}`,
    code: p.code,
    name: p.name,
    slug: p.slug,
    description: p.description,
    displayOrder: p.displayOrder,
  }));
}

function buildOfflineReferenceCategories(
  purposeItems: PublicListingPurposeDto[]
): PublicCategoryDto[] {
  const purposeMap = new Map(purposeItems.map((p) => [p.code, p]));
  return SEED_PROPERTY_CATEGORIES.map((cat) => {
    const allowedPurposes = cat.allowedPurposes
      .map((code) => purposeMap.get(code))
      .filter((p): p is PublicListingPurposeDto => Boolean(p));

    const propertyTypes = SEED_PROPERTY_TYPES.filter(
      (pt) => pt.categoryCode === cat.code || pt.contextCategoryCodes?.includes(cat.code)
    ).map((pt) => ({
      id: `offline-type-${pt.slug}`,
      categoryId: `offline-cat-${cat.slug}`,
      categoryCode: cat.code,
      categorySlug: cat.slug,
      categoryName: cat.name,
      code: pt.code,
      name: pt.name,
      slug: pt.slug,
      description: pt.description,
      icon: pt.icon,
      imageUrl: resolveCategoryImage(cat.slug, pt.slug),
      legacyPropertyType: pt.legacyPropertyType,
      supportsNewProjects: pt.supportsNewProjects,
      schemaVersion: 1,
      displayOrder: pt.displayOrder,
      contextCategoryCodes: pt.contextCategoryCodes ? [...pt.contextCategoryCodes] : [],
      allowedPurposes: pt.allowedPurposes
        .map((c) => purposeMap.get(c))
        .filter((p): p is PublicListingPurposeDto => Boolean(p)),
    }));

    return {
      id: `offline-cat-${cat.slug}`,
      code: cat.code,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      icon: cat.icon,
      imageUrl: resolveCategoryImage(cat.slug, null),
      legacyCategory: cat.legacyCategory,
      supportsNewProjects: cat.supportsNewProjects,
      displayOrder: cat.displayOrder,
      allowedPurposes,
      propertyTypeCount: propertyTypes.length,
      propertyTypes,
    };
  });
}

function buildOfflineReferenceCities(): PublicCityOrRegionDto[] {
  const stateMap = new Map(SEED_INDIAN_STATES.map((s) => [s.code, s.name]));
  const regions: PublicCityOrRegionDto[] = SEED_SEARCH_REGIONS.map((region) => ({
    id: `offline-region-${region.slug}`,
    kind: "SEARCH_REGION" as const,
    name: region.name,
    slug: region.slug,
    stateName: null,
    stateCode: null,
    countryCode: "IN",
    administrativeDistrict: null,
    description: region.description,
    isPopular: region.isPopular,
    aliases: [...region.aliases],
    matchedAlias: null,
  }));

  const cities: PublicCityOrRegionDto[] = SEED_INDIAN_CITIES.map((city) => ({
    id: `offline-city-${city.slug}`,
    kind: "CITY" as const,
    name: city.name,
    slug: city.slug,
    stateName: stateMap.get(city.stateCode) ?? null,
    stateCode: city.stateCode,
    countryCode: "IN",
    administrativeDistrict: city.administrativeDistrict ?? null,
    description: city.corridorSummary ?? null,
    isPopular: city.isPopular,
    aliases: [...city.aliases],
    matchedAlias: null,
  }));

  return [...regions, ...cities];
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const rawParams = await searchParams;
  const parsed = parseAdvancedSearchUrl(rawParams);
  const cms = await getPublishedSearchPageConfig();

  return resolveAdvancedSearchSeoMetadata({
    filters: parsed.filters,
    cmsTitleTemplate: cms?.config?.seoTitleTemplate ?? cms?.seoTitle,
    cmsDescriptionTemplate:
      cms?.config?.seoDescriptionTemplate ?? cms?.seoDescription,
    cmsOgImageUrl: cms?.config?.ogImageUrl,
  });
}

export default async function PropertiesSearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const parsed = parseAdvancedSearchUrl(rawParams);
  const citySlug = parsed.filters.city?.trim().toLowerCase() || null;
  const categorySlug = parsed.filters.category?.trim().toLowerCase() || null;

  const [
    actorAndSaved,
    searchResult,
    purposesRes,
    categoriesRes,
    citiesRes,
    presetsRes,
    cmsData,
    citySeo,
    categorySeo,
  ] = await Promise.all([
    getCachedCurrentActor().then(async (actor) => ({
      actor,
      savedIds: await getUserSavedPropertyIds(actor),
    })),
    executeAdvancedPropertySearch(parsed.filters, { strictValidation: false }),
    getAllowedPurposes(),
    getActiveCategories({ includeTypes: true }),
    searchPanIndiaCities({ popularOnly: true, includeRegions: true, limit: 20 }),
    getPublicSearchPresets(),
    getPublishedSearchPageConfig(),
    citySlug ? getPublishedSeoLocationMetadata("CITY", citySlug) : Promise.resolve(null),
    categorySlug
      ? getPublishedSeoLocationMetadata("CATEGORY", categorySlug)
      : Promise.resolve(null),
  ]);

  const { actor, savedIds: initialSavedIds } = actorAndSaved;

  const offlinePurposes = buildOfflineReferencePurposes();
  const purposes = purposesRes.items.length > 0 ? purposesRes.items : offlinePurposes;
  const categories =
    categoriesRes.items.length > 0
      ? categoriesRes.items
      : buildOfflineReferenceCategories(purposes);
  const citiesAndRegions =
    citiesRes.items.length > 0 ? citiesRes.items : buildOfflineReferenceCities();

  const cmsFaqs =
    cmsData?.faqSections?.flatMap((sec) =>
      sec.type === "FAQ" ? sec.payload.items : []
    ) ?? [];
  const mergedFaqs =
    citySeo?.faqs && citySeo.faqs.length > 0
      ? citySeo.faqs
      : categorySeo?.faqs && categorySeo.faqs.length > 0
        ? categorySeo.faqs
        : cmsFaqs;

  const mergedLocationHeadings: Record<
    string,
    { heading: string; description?: string }
  > = {
    ...(cmsData?.config?.locationHeadings ?? {}),
    ...(citySeo && (citySeo.h1Heading || citySeo.introContent)
      ? {
          [citySeo.targetSlug]: {
            heading: citySeo.h1Heading || `Verified Properties in ${citySeo.targetLabel}`,
            description: citySeo.introContent ?? undefined,
          },
        }
      : {}),
  };

  const mergedCategoryDescriptions: Record<string, string> = {
    ...(cmsData?.config?.categoryDescriptions ?? {}),
    ...(categorySeo?.introContent
      ? { [categorySeo.targetSlug]: categorySeo.introContent }
      : {}),
  };

  const cmsContent: SearchPageCmsContent | null = cmsData?.config
    ? {
        headingTemplate: cmsData.config.headingTemplate,
        introText: cmsData.config.introText,
        bannerImageUrl:
          citySeo?.featuredImageUrl ??
          categorySeo?.featuredImageUrl ??
          cmsData.config.bannerImageUrl,
        bannerImageAlt:
          citySeo?.featuredImageAlt ??
          categorySeo?.featuredImageAlt ??
          cmsData.config.bannerImageAlt,
        helpTitle: cmsData.config.helpTitle,
        helpBody: cmsData.config.helpBody,
        emptyStateTitle: cmsData.config.emptyStateTitle,
        emptyStateBody: cmsData.config.emptyStateBody,
        ctaTitle: cmsData.config.ctaTitle,
        ctaBody: cmsData.config.ctaBody,
        ctaButtonLabel: cmsData.config.ctaButtonLabel,
        ctaButtonHref: cmsData.config.ctaButtonHref,
        showBanner: cmsData.config.showBanner,
        showFieldReadinessPanel: cmsData.config.showFieldReadinessPanel,
        showHelpSection: cmsData.config.showHelpSection,
        showCta: cmsData.config.showCta,
        categoryDescriptions: mergedCategoryDescriptions,
        locationHeadings: mergedLocationHeadings,
        faqs: mergedFaqs,
      }
    : null;

  const faqJsonLd = mergedFaqs.length > 0 ? buildFaqPageJsonLd(mergedFaqs) : null;

  return (
    <>
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeSafeJsonLd(faqJsonLd),
          }}
        />
      ) : null}
      <AdvancedSearchWorkspace
        initialResult={searchResult}
        purposes={purposes}
        categories={categories}
        citiesAndRegions={citiesAndRegions}
        presets={presetsRes.presets}
        cmsContent={cmsContent}
        isAuthenticated={actor.isAuthenticated}
        initialSavedIds={initialSavedIds}
        initialUrlWarnings={parsed.warnings}
      />
    </>
  );
}
