/**
 * Idempotent Database Branding Migration: BhumiSetu -> Land Space Finder
 *
 * Safely updates active customer-facing branding, CMS, SEO, editorial, FAQ,
 * notification template, and feature description records in MongoDB without:
 *   - resetting or dropping any collection
 *   - renaming collections, primary keys (_id), foreign keys, or URL slugs
 *   - modifying historical AuditLog entries
 *   - breaking authentication, sessions, media references, or property URLs
 */

import { connectToMongoDB } from "../../src/lib/db/mongodb";
import { SCHEMA_MODELS } from "../../src/lib/db/schema-metadata";
import { getMongooseModel } from "../../src/models/registry";
import { BRAND_ASSETS, BRAND_NAME, BRAND_TAGLINE } from "../../src/lib/constants/brand";

function replaceBrandText(value: string): string {
  // Never alter internal emails, slugs, cookies, or technical identifiers
  if (
    /@[a-z0-9.-]+/i.test(value) &&
    !value.includes(" ") &&
    value.toLowerCase().includes("bhumisetu")
  ) {
    return value;
  }

  return value
    .replaceAll("Sasti Properties", BRAND_NAME)
    .replaceAll("Land Space Finder", BRAND_NAME)
    .replaceAll("SASTI PROPERTIES", "PROPERTY25")
    .replaceAll("LAND SPACE FINDER", "PROPERTY25")
    .replaceAll("/images/brand/bhumisetu-icon.svg", BRAND_ASSETS.primaryLogo)
    .replaceAll("bhumisetu-icon.svg", "land-space-finder-logo.svg")
    .replaceAll("/icon.svg?v=bhumisetu1", BRAND_ASSETS.faviconSvg)
    .replaceAll("/apple-icon.png?v=bhumisetu1", BRAND_ASSETS.appleTouchIcon)
    .replaceAll("BhumiSetu — Property Exchange", BRAND_NAME)
    .replaceAll("BhumiSetu - Property Exchange", BRAND_NAME)
    .replaceAll("BhumiSetu Property Exchange Pvt. Ltd.", BRAND_NAME)
    .replaceAll("BhumiSetu Property Exchange", BRAND_NAME)
    .replaceAll("BhumiSetu Exchange", BRAND_NAME)
    .replaceAll("BhumiSetu Marketplace", BRAND_NAME)
    .replaceAll("BHUMISETU SAMPLE", "LAND SPACE FINDER SAMPLE")
    .replaceAll("BHUMISETU", "LAND SPACE FINDER")
    .replaceAll("BhumiSetu", BRAND_NAME)
    .replaceAll("Bhumi Setu", BRAND_NAME)
    .replaceAll("Bhumisetu", BRAND_NAME);
}

const SKIP_OBJECT_KEYS = new Set([
  "_id",
  "id",
  "slug",
  "href",
  "key",
  "code",
  "storageKey",
  "featureKey",
  "eventKey",
  "templateCode",
  "externalTemplateName",
  "email",
  "contactEmail",
  "organizationContactEmail",
]);

function deepTransformValue(val: unknown, keyName?: string): { changed: boolean; value: unknown } {
  if (keyName && SKIP_OBJECT_KEYS.has(keyName)) {
    return { changed: false, value: val };
  }
  if (typeof val === "string") {
    const next = replaceBrandText(val);
    return { changed: next !== val, value: next };
  }
  if (Array.isArray(val)) {
    let anyChanged = false;
    const nextArr = val.map((item) => {
      const res = deepTransformValue(item);
      if (res.changed) anyChanged = true;
      return res.value;
    });
    return { changed: anyChanged, value: anyChanged ? nextArr : val };
  }
  if (val && typeof val === "object" && !(val instanceof Date)) {
    let anyChanged = false;
    const nextObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const res = deepTransformValue(v, k);
      if (res.changed) anyChanged = true;
      nextObj[k] = res.value;
    }
    return { changed: anyChanged, value: anyChanged ? nextObj : val };
  }
  return { changed: false, value: val };
}

export async function runBrandMigration() {
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is required to run brand migration against MongoDB Atlas."
    );
  }
  if (!process.env.MONGODB_DB_NAME) {
    process.env.MONGODB_DB_NAME = "landspacefinder";
  }

  await connectToMongoDB();

  const summary: Record<string, number> = {};

  // 1. BrandingConfiguration — update official logos, favicons & OG defaults
  const BrandingModel = getMongooseModel("BrandingConfiguration");
  const brandingDocs = await BrandingModel.find({}).lean();
  let brandingUpdated = 0;
  for (const raw of brandingDocs) {
    const doc = raw as Record<string, unknown>;
    const nextDraft = deepTransformValue(doc.draftPayload).value as Record<string, unknown> | null;
    const patch: Record<string, unknown> = {
      primaryLogoUrl: BRAND_ASSETS.primaryLogo,
      darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
      headerLogoUrl: BRAND_ASSETS.primaryLogo,
      footerLogoUrl: BRAND_ASSETS.primaryLogo,
      faviconUrl: BRAND_ASSETS.faviconSvg,
      appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
      ogShareImageUrl: BRAND_ASSETS.ogImage,
      updatedAt: new Date(),
    };
    if (nextDraft && typeof nextDraft === "object") {
      patch.draftPayload = {
        ...nextDraft,
        primaryLogoUrl: BRAND_ASSETS.primaryLogo,
        darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
        headerLogoUrl: BRAND_ASSETS.primaryLogo,
        footerLogoUrl: BRAND_ASSETS.primaryLogo,
        faviconUrl: BRAND_ASSETS.faviconSvg,
        appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
        ogShareImageUrl: BRAND_ASSETS.ogImage,
      };
    }
    await BrandingModel.updateOne({ _id: doc._id }, { $set: patch });
    brandingUpdated++;
  }
  summary.BrandingConfiguration = brandingUpdated;

  // 2. CmsSiteSettings — update display name, tagline, SEO defaults, favicon, OG & footer
  const SiteSettingModel = getMongooseModel("CmsSiteSettings");
  const siteDocs = await SiteSettingModel.find({}).lean();
  let siteUpdated = 0;
  for (const raw of siteDocs) {
    const doc = raw as Record<string, unknown>;
    const syncPayload = (payload: unknown) => {
      if (!payload || typeof payload !== "object") return payload;
      const p = deepTransformValue(payload).value as Record<string, unknown>;
      return {
        ...p,
        siteName: BRAND_NAME,
        tagline: BRAND_TAGLINE,
        copyrightLabel: "All rights reserved.",
        faviconUrl: BRAND_ASSETS.faviconSvg,
        ogImageUrl: BRAND_ASSETS.ogImage,
        defaultSeoTitle: `${BRAND_NAME} | Buy, Sell & Rent Properties`,
        defaultSeoDescription:
          "Discover residential and commercial properties with Land Space Finder. Explore property listings, compare options and connect with advertisers.",
      };
    };

    const nextDraft = syncPayload(doc.draftSettings);
    const nextPublished = syncPayload(doc.publishedSettings);
    await SiteSettingModel.updateOne(
      { _id: doc._id },
      {
        $set: {
          ...(nextDraft ? { draftSettings: nextDraft } : {}),
          ...(nextPublished ? { publishedSettings: nextPublished } : {}),
          updatedAt: new Date(),
        },
        $unset: {
          draftPayload: "",
          publishedPayload: "",
        },
      }
    );
    siteUpdated++;
  }
  summary.CmsSiteSettings = siteUpdated;

  // 3. SeoGlobalConfig — update global SEO templates, OG image & Organization metadata
  const SeoModel = getMongooseModel("SeoGlobalConfig");
  const seoDocs = await SeoModel.find({}).lean();
  let seoUpdated = 0;
  for (const raw of seoDocs) {
    const doc = raw as Record<string, unknown>;
    const transformed = deepTransformValue(doc).value as Record<string, unknown>;
    const patch: Record<string, unknown> = {
      siteName: BRAND_NAME,
      defaultTitleTemplate: "{{pageTitle}} | Land Space Finder",
      defaultMetaDescription:
        "Discover residential and commercial properties with Land Space Finder. Explore property listings, compare options and connect with advertisers.",
      defaultOgImageUrl: BRAND_ASSETS.ogImage,
      organizationLegalName: BRAND_NAME,
      organizationLogoUrl: BRAND_ASSETS.icon192,
      twitterHandle: null,
      propertyTitleTemplate: transformed.propertyTitleTemplate,
      propertyDescriptionTemplate: transformed.propertyDescriptionTemplate,
      categoryTitleTemplate: transformed.categoryTitleTemplate,
      categoryDescriptionTemplate: transformed.categoryDescriptionTemplate,
      cityTitleTemplate: transformed.cityTitleTemplate,
      cityDescriptionTemplate: transformed.cityDescriptionTemplate,
      localityTitleTemplate: transformed.localityTitleTemplate,
      localityDescriptionTemplate: transformed.localityDescriptionTemplate,
      updatedAt: new Date(),
    };
    if (doc.draftPayload && typeof doc.draftPayload === "object") {
      const dp = deepTransformValue(doc.draftPayload).value as Record<string, unknown>;
      patch.draftPayload = {
        ...dp,
        siteName: BRAND_NAME,
        defaultTitleTemplate: "{{pageTitle}} | Land Space Finder",
        defaultOgImageUrl: BRAND_ASSETS.ogImage,
        organizationLegalName: BRAND_NAME,
        organizationLogoUrl: BRAND_ASSETS.icon192,
        twitterHandle: null,
      };
    }
    await SeoModel.updateOne({ _id: doc._id }, { $set: patch });
    seoUpdated++;
  }
  summary.SeoGlobalConfig = seoUpdated;

  // 4. Generic safe recursive brand copy migration for customer-facing content collections
  // Explicitly EXCLUDES AuditLog, User, Property, Enquiry, Lead, AuthSession, Location, Category
  const contentModels = [
    "CmsNavigationMenu",
    "CmsPage",
    "CmsSection",
    "CrmPlatformSettings",
    "ContentCategory",
    "EditorialCategory",
    "EditorialArticle",
    "FaqCategory",
    "FaqItem",
    "MediaFolder",
    "MediaReference",
    "NotificationTemplate",
    "NotificationPlatformSettings",
    "PlatformFeatureFlag",
    "SeoLocationMetadata",
    "CmsAsset",
  ] as const;

  for (const modelName of contentModels) {
    if (!(modelName in SCHEMA_MODELS)) continue;
    const Model = getMongooseModel(modelName);
    const docs = await Model.find({}).lean();
    let updatedCount = 0;

    for (const raw of docs) {
      const doc = raw as Record<string, unknown>;
      const res = deepTransformValue(doc);
      if (res.changed && res.value && typeof res.value === "object") {
        const nextFields = { ...(res.value as Record<string, unknown>) };
        delete nextFields._id;
        delete nextFields.__v;
        nextFields.updatedAt = new Date();
        await Model.updateOne({ _id: doc._id }, { $set: nextFields });
        updatedCount++;
      }
    }
    summary[modelName] = updatedCount;
  }

  // 5. Update ONLY the currently active published CmsRevision snapshots referenced by CmsPage.publishedRevisionId
  // (Preserves all older historical revisions untouched.)
  if ("CmsPage" in SCHEMA_MODELS && "CmsRevision" in SCHEMA_MODELS) {
    const CmsPageModel = getMongooseModel("CmsPage");
    const CmsRevisionModel = getMongooseModel("CmsRevision");
    const pages = await CmsPageModel.find({}, { publishedRevisionId: 1 }).lean();
    const activeRevisionIds = pages
      .map((p) => (p as Record<string, unknown>).publishedRevisionId)
      .filter((id): id is string => typeof id === "string" && id.length > 0);
    let revUpdated = 0;
    if (activeRevisionIds.length > 0) {
      const revs = await CmsRevisionModel.find({ _id: { $in: activeRevisionIds } }).lean();
      for (const raw of revs) {
        const doc = raw as Record<string, unknown>;
        const res = deepTransformValue(doc.snapshot);
        if (res.changed) {
          await CmsRevisionModel.updateOne(
            { _id: doc._id },
            { $set: { snapshot: res.value } }
          );
          revUpdated++;
        }
      }
    }
    summary.CmsRevisionActivePublished = revUpdated;
  }

  console.log("=== LAND SPACE FINDER — MONGODB BRANDING MIGRATION COMPLETE ===");
  for (const [model, count] of Object.entries(summary)) {
    console.log(`  ${model.padEnd(28)} : ${count} document(s) updated`);
  }
  return summary;
}

const isMain =
  process.argv[1]?.endsWith("migrate-brand-land-space-finder.ts") ||
  process.argv[1]?.endsWith("migrate-brand-land-space-finder.js");

if (isMain) {
  runBrandMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Brand migration failed:", err);
      process.exit(1);
    });
}
