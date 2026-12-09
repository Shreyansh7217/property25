import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CmsAssetType, MediaFolderScope, MediaUploadPurpose, PrismaClient } from "@/lib/db/types";
import { MARKETPLACE_MEDIA_CATALOG } from "@/lib/constants/media-assets";
import { PUBLIC_LOCAL_MEDIA_ROOT, STATIC_PUBLIC_IMAGES_ROOT } from "@/modules/media/providers";
import { parseImageDimensions } from "@/modules/media/validation-service";

function buildDeterministicVectorPdf(params: {
  title: string;
  subtitle: string;
  lines: string[];
  drawFloorPlanRooms?: boolean;
}): Buffer {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const streamOps: string[] = [
    "q",
    "0.06 0.09 0.16 rg",
    "36 740 540 52 re f",
    "1 1 1 rg",
    "BT /F1 15 Tf 52 768 Td (" + esc(params.title) + ") Tj ET",
    "0.75 0.85 1 rg",
    "BT /F1 9 Tf 52 752 Td (" + esc(params.subtitle) + ") Tj ET",
    "0.08 0.10 0.15 rg",
  ];

  let cursorY = 706;
  for (const line of params.lines) {
    streamOps.push(`BT /F1 11 Tf 44 ${cursorY} Td (${esc(line)}) Tj ET`);
    cursorY -= 20;
  }

  if (params.drawFloorPlanRooms) {
    streamOps.push(
      "0.12 0.25 0.68 RG 1.5 w",
      "60 220 490 360 re S",
      "60 400 m 310 400 l S",
      "310 220 m 310 580 l S",
      "310 410 m 550 410 l S",
      "0.10 0.14 0.22 rg",
      "BT /F1 11 Tf 125 495 Td (Living & Dining Area - 22ft x 14ft) Tj ET",
      "BT /F1 11 Tf 115 310 Td (Master Bedroom - 15ft x 12ft) Tj ET",
      "BT /F1 11 Tf 365 495 Td (Bedroom 2 & Balcony - 13ft x 11ft) Tj ET",
      "BT /F1 11 Tf 365 310 Td (Modular Kitchen & Utility - 12ft x 10ft) Tj ET"
    );
  }

  streamOps.push("Q");
  const contentStream = streamOps.join("\n");

  const objects: string[] = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(contentStream, "utf8")} >> stream\n${contentStream}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${obj}\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

const SUGGESTED_MEDIA_FOLDERS: Array<{
  slug: string;
  name: string;
  scope: MediaFolderScope;
  description: string;
  sortOrder: number;
}> = [
  { slug: "property-images", name: "Property Images", scope: "PROPERTY", description: "General residential and commercial listing photographs", sortOrder: 1 },
  { slug: "residential-properties", name: "Residential Properties", scope: "PROPERTY", description: "Apartments, villas, builder floors, and penthouses", sortOrder: 2 },
  { slug: "commercial-properties", name: "Commercial Properties", scope: "PROPERTY", description: "Offices, retail showrooms, coworking, and warehouses", sortOrder: 3 },
  { slug: "project-media", name: "Project Media", scope: "PROPERTY", description: "Township and new-launch visual collections", sortOrder: 4 },
  { slug: "homepage", name: "Homepage", scope: "GLOBAL_CMS", description: "Homepage hero banners and showcase assets", sortOrder: 5 },
  { slug: "blog", name: "Blog", scope: "GLOBAL_CMS", description: "Real estate editorial blog cover imagery", sortOrder: 6 },
  { slug: "guides", name: "Guides", scope: "GLOBAL_CMS", description: "Step-by-step property buying, renting, and NRI guide visuals", sortOrder: 7 },
  { slug: "city-images", name: "City Images", scope: "GLOBAL_CMS", description: "Curated skyline photography across major Indian property markets", sortOrder: 8 },
  { slug: "category-images", name: "Category Images", scope: "GLOBAL_CMS", description: "Category showcase imagery across property25 taxonomy", sortOrder: 9 },
  { slug: "branding", name: "Branding", scope: "GLOBAL_CMS", description: "Approved property25 logos, favicons, and social OG defaults", sortOrder: 10 },
  { slug: "user-profiles", name: "User Profiles", scope: "USER", description: "User profile portraits and default avatars", sortOrder: 11 },
  { slug: "agency-logos", name: "Agency Logos", scope: "AGENCY", description: "Brokerage and developer organization emblems", sortOrder: 12 },
  { slug: "brochures", name: "Brochures", scope: "PROPERTY", description: "Property marketing brochures and information sheets", sortOrder: 13 },
  { slug: "floor-plans", name: "Floor Plans", scope: "PROPERTY", description: "Architectural floor plans (images and PDF schematics)", sortOrder: 14 },
];

const SUGGESTED_MEDIA_TAGS = [
  { slug: "luxury", name: "Luxury" },
  { slug: "apartment", name: "Apartment" },
  { slug: "villa", name: "Villa" },
  { slug: "interior", name: "Interior" },
  { slug: "commercial", name: "Commercial" },
  { slug: "homepage", name: "Homepage" },
  { slug: "gurugram", name: "Gurugram" },
  { slug: "mumbai", name: "Mumbai" },
  { slug: "bengaluru", name: "Bengaluru" },
  { slug: "residential", name: "Residential" },
  { slug: "plots", name: "Plots" },
  { slug: "rera", name: "RERA" },
  { slug: "floor-plan", name: "Floor Plan" },
  { slug: "brochure", name: "Brochure" },
  { slug: "brand", name: "Brand" },
];

export async function seedCentralizedMediaLibrary(prisma: PrismaClient) {
  // 1. Seed default operational settings & branding configuration if absent
  await prisma.mediaPlatformSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  // 2. Seed logical system folders
  const folderIdBySlug = new Map<string, string>();
  for (const folderDef of SUGGESTED_MEDIA_FOLDERS) {
    const existing = await prisma.mediaFolder.findFirst({
      where: {
        scope: folderDef.scope,
        slug: folderDef.slug,
        ownerUserId: null,
        agencyId: null,
      },
    });
    const row = existing
      ? existing
      : await prisma.mediaFolder.create({
          data: {
            name: folderDef.name,
            slug: folderDef.slug,
            scope: folderDef.scope,
            description: folderDef.description,
            sortOrder: folderDef.sortOrder,
            isSystem: true,
          },
        });
    folderIdBySlug.set(folderDef.slug, row.id);
  }

  // 3. Seed reusable media tags
  const tagIdBySlug = new Map<string, string>();
  for (const t of SUGGESTED_MEDIA_TAGS) {
    const row = await prisma.mediaTag.upsert({
      where: { slug: t.slug },
      update: {},
      create: { name: t.name, slug: t.slug },
    });
    tagIdBySlug.set(t.slug, row.id);
  }

  // 4. Register all curated architectural/city/brand assets from public/images/
  const assetByUrl = new Map<string, { id: string; publicUrl: string }>();

  for (const item of MARKETPLACE_MEDIA_CATALOG) {
    const relPath = item.url.replace(/^\/+/, "");
    const absPath = path.resolve(STATIC_PUBLIC_IMAGES_ROOT, relPath);
    let sizeBytes = 0;
    let width: number | null = null;
    let height: number | null = null;
    let checksumSha256: string | null = null;

    try {
      const bytes = await readFile(absPath);
      sizeBytes = bytes.length;
      const dims = parseImageDimensions(bytes, "image/jpeg");
      width = dims.width;
      height = dims.height;
      checksumSha256 = createHash("sha256").update(bytes).digest("hex");
    } catch {
      continue;
    }

    const folderSlug =
      item.group === "Hero"
        ? "homepage"
        : item.group === "City"
          ? "city-images"
          : item.group === "Category"
            ? "category-images"
            : "branding";
    const purpose: MediaUploadPurpose =
      item.group === "Hero"
        ? "HOMEPAGE_BANNER"
        : item.group === "City"
          ? "CITY_IMAGE"
          : item.group === "Category"
            ? "CATEGORY_IMAGE"
            : "CMS_CONTENT_IMAGE";

    const storageKey = `system-static:${item.id}`;
    const asset = await prisma.cmsAsset.upsert({
      where: { storageKey },
      update: {
        sizeBytes: BigInt(sizeBytes),
        width,
        height,
        checksumSha256,
        folderId: folderIdBySlug.get(folderSlug) ?? null,
        isDemoAsset: true,
        licenseSource: "property25 First-Party Curated Architectural Imagery (Licensed Demo Asset)",
      },
      create: {
        type: "IMAGE",
        provider: "SYSTEM_STATIC",
        storageKey,
        publicUrl: item.url,
        thumbnailUrl: item.url,
        originalName: path.basename(relPath),
        displayName: item.label,
        mimeType: "image/jpeg",
        format: "jpg",
        sizeBytes: BigInt(sizeBytes),
        width,
        height,
        altText: item.alt,
        caption: item.alt,
        checksumSha256,
        purpose,
        visibility: "PUBLIC",
        status: "AVAILABLE",
        folderId: folderIdBySlug.get(folderSlug) ?? null,
        isDemoAsset: true,
        licenseSource: "property25 First-Party Curated Architectural Imagery (Licensed Demo Asset)",
      },
    });
    assetByUrl.set(item.url, { id: asset.id, publicUrl: asset.publicUrl });

    // Associate relevant tags
    const autoTags: string[] = [];
    if (item.group === "Hero") autoTags.push("homepage", "luxury", "interior");
    if (item.group === "Category") autoTags.push("residential", "commercial");
    if (item.url.includes("mumbai")) autoTags.push("mumbai");
    if (item.url.includes("gurugram")) autoTags.push("gurugram");
    if (item.url.includes("bengaluru")) autoTags.push("bengaluru");
    if (item.url.includes("apartments")) autoTags.push("apartment");
    if (item.url.includes("villas")) autoTags.push("villa");
    if (item.url.includes("land-plots")) autoTags.push("plots");

    for (const tagSlug of autoTags) {
      const tId = tagIdBySlug.get(tagSlug);
      if (tId) {
        await prisma.mediaAssetTag.upsert({
          where: { assetId_tagId: { assetId: asset.id, tagId: tId } },
          update: {},
          create: { assetId: asset.id, tagId: tId },
        });
      }
    }
  }

  // Register official SVG brand mark in CmsAsset (read-only approved SYSTEM_STATIC brand asset)
  const brandIconPath = path.resolve(STATIC_PUBLIC_IMAGES_ROOT, "branding/land-space-finder-logo.svg");
  let brandIconSize = 866;
  let brandChecksum: string | null = null;
  try {
    const svgBytes = await readFile(brandIconPath);
    brandIconSize = svgBytes.length;
    brandChecksum = createHash("sha256").update(svgBytes).digest("hex");
  } catch {
    // Fallback size preserved
  }

  const brandAsset = await prisma.cmsAsset.upsert({
    where: { storageKey: "system-static:bhumisetu-brand-icon" },
    update: {},
    create: {
      type: "LOGO",
      provider: "SYSTEM_STATIC",
      storageKey: "system-static:bhumisetu-brand-icon",
      publicUrl: "/branding/land-space-finder-logo.svg",
      thumbnailUrl: "/branding/land-space-finder-logo.svg",
      originalName: "land-space-finder-logo.svg",
      displayName: "property25 Primary Brand Emblem",
      mimeType: "image/svg+xml",
      format: "svg",
      sizeBytes: BigInt(brandIconSize),
      width: 64,
      height: 64,
      altText: "property25 official brand mark",
      checksumSha256: brandChecksum,
      purpose: "BRAND_LOGO",
      visibility: "PUBLIC",
      status: "AVAILABLE",
      folderId: folderIdBySlug.get("branding") ?? null,
      isDemoAsset: true,
      licenseSource: "property25 Official First-Party Brand Identity",
    },
  });
  assetByUrl.set("/branding/land-space-finder-logo.svg", {
    id: brandAsset.id,
    publicUrl: brandAsset.publicUrl,
  });

  // 5. Generate & register genuine vector demonstration Floor Plan & Brochure PDFs in LOCAL_DEV storage
  await mkdir(PUBLIC_LOCAL_MEDIA_ROOT, { recursive: true });
  const demoFloorPlanBytes = buildDeterministicVectorPdf({
    title: "DEMONSTRATION FLOOR PLAN — 3 BHK ILLUSTRATIVE LAYOUT",
    subtitle: "property25 • Sample Schematic (Not Construction Blueprint)",
    lines: [
      "Unit Configuration: 3 BHK + Utility Balcony (Sample Carpet Area: 1,485 sq.ft.)",
      "Note: Illustrative architectural layout provided for platform workflow verification.",
    ],
    drawFloorPlanRooms: true,
  });
  const demoBrochureBytes = buildDeterministicVectorPdf({
    title: "DEMONSTRATION PROPERTY BROCHURE — PROPERTY25 SAMPLE",
    subtitle: "Information Summary • Illustrative Marketplace Specification Sheet",
    lines: [
      "1. Property Overview: Sample RERA-aware residential specification format.",
      "2. Area Breakdown: Carpet Area, Built-up Area & Covered Parking allocation.",
      "3. Amenities & Location: Public marketplace discovery & visit scheduling workflow.",
      "Disclaimer: Demonstration document for testing PDF preview, download & access policies.",
    ],
  });

  const samplePdfs: Array<{
    storageKey: string;
    diskName: string;
    bytes: Buffer;
    displayName: string;
    purpose: MediaUploadPurpose;
    folderSlug: string;
    tagSlug: string;
  }> = [
    {
      storageKey: "demo-seed:demo-floor-plan-3bhk.pdf",
      diskName: "demo-floor-plan-3bhk.pdf",
      bytes: demoFloorPlanBytes,
      displayName: "3 BHK Sample Schematic Floor Plan (PDF)",
      purpose: "FLOOR_PLAN",
      folderSlug: "floor-plans",
      tagSlug: "floor-plan",
    },
    {
      storageKey: "demo-seed:demo-property-brochure.pdf",
      diskName: "demo-property-brochure.pdf",
      bytes: demoBrochureBytes,
      displayName: "property25 Sample Property Brochure (PDF)",
      purpose: "BROCHURE",
      folderSlug: "brochures",
      tagSlug: "brochure",
    },
  ];

  for (const pdfSpec of samplePdfs) {
    await writeFile(path.resolve(PUBLIC_LOCAL_MEDIA_ROOT, pdfSpec.diskName), pdfSpec.bytes);
    const pdfHash = createHash("sha256").update(pdfSpec.bytes).digest("hex");

    const existingPdf = await prisma.cmsAsset.findFirst({
      where: { OR: [{ storageKey: pdfSpec.storageKey }, { storageKey: pdfSpec.diskName }] },
    });

    let pdfAssetId: string;
    if (existingPdf) {
      pdfAssetId = existingPdf.id;
    } else {
      const createdPdf = await prisma.cmsAsset.create({
        data: {
          type: "DOCUMENT" as CmsAssetType,
          provider: "LOCAL_DEV",
          storageKey: pdfSpec.diskName,
          publicUrl: "/api/media/file/pending",
          originalName: pdfSpec.diskName,
          displayName: pdfSpec.displayName,
          mimeType: "application/pdf",
          format: "pdf",
          sizeBytes: BigInt(pdfSpec.bytes.length),
          altText: pdfSpec.displayName,
          checksumSha256: pdfHash,
          purpose: pdfSpec.purpose,
          visibility: "PUBLIC",
          status: "AVAILABLE",
          folderId: folderIdBySlug.get(pdfSpec.folderSlug) ?? null,
          isDemoAsset: true,
          licenseSource: "property25 Generated Demonstration PDF Schematic",
        },
      });
      await prisma.cmsAsset.update({
        where: { id: createdPdf.id },
        data: { publicUrl: `/api/media/file/${createdPdf.id}` },
      });
      pdfAssetId = createdPdf.id;
    }

    const tagId = tagIdBySlug.get(pdfSpec.tagSlug);
    if (tagId) {
      await prisma.mediaAssetTag.upsert({
        where: { assetId_tagId: { assetId: pdfAssetId, tagId } },
        update: {},
        create: { assetId: pdfAssetId, tagId },
      });
    }
  }

  // 6. Initialize default BrandingConfiguration without overwriting existing edits
  const heroAsset = assetByUrl.get("/images/marketplace-hero.jpg");
  await prisma.brandingConfiguration.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      primaryLogoAssetId: brandAsset.id,
      primaryLogoUrl: "/branding/land-space-finder-logo.svg",
      headerLogoAssetId: brandAsset.id,
      headerLogoUrl: "/branding/land-space-finder-logo.svg",
      footerLogoAssetId: brandAsset.id,
      footerLogoUrl: "/branding/land-space-finder-logo.svg",
      faviconUrl: "/icon.svg?v=lsf2",
      appleTouchIconUrl: "/apple-icon.png?v=lsf2",
      ogShareImageAssetId: heroAsset?.id ?? null,
      ogShareImageUrl: "/images/marketplace-hero.jpg",
      defaultPropertyCoverUrl: "/images/categories/residential-apartments.jpg",
    },
  });

  // 7. Backfill assetId & MediaReference rows on existing PropertyMedia, EditorialArticles, and Categories
  const propMediaRows = await prisma.propertyMedia.findMany({
    where: { assetId: null },
    select: { id: true, propertyId: true, url: true, mediaType: true, property: { select: { title: true, slug: true, status: true } } },
  });
  for (const pm of propMediaRows) {
    const matched = assetByUrl.get(pm.url);
    if (!matched) continue;
    await prisma.propertyMedia.update({
      where: { id: pm.id },
      data: { assetId: matched.id },
    });
    await prisma.mediaReference.upsert({
      where: {
        assetId_entityType_entityId_fieldKey: {
          assetId: matched.id,
          entityType: "PROPERTY_MEDIA",
          entityId: pm.propertyId,
          fieldKey: `pm_${pm.id}`,
        },
      },
      update: {},
      create: {
        assetId: matched.id,
        entityType: "PROPERTY_MEDIA",
        entityId: pm.propertyId,
        fieldKey: `pm_${pm.id}`,
        label: `${pm.property.title} (${pm.mediaType})`,
        href: `/property/${pm.property.slug}`,
        isPublished: pm.property.status === "ACTIVE",
      },
    });
  }

  const editorialRows = await prisma.editorialArticle.findMany({
    where: { coverAssetId: null, coverImageUrl: { not: null } },
    select: { id: true, contentType: true, title: true, slug: true, status: true, coverImageUrl: true },
  });
  for (const art of editorialRows) {
    if (!art.coverImageUrl) continue;
    const matched = assetByUrl.get(art.coverImageUrl);
    if (!matched) continue;
    await prisma.editorialArticle.update({
      where: { id: art.id },
      data: { coverAssetId: matched.id },
    });
    const prefix =
      art.contentType === "GUIDE" ? "/guides" : art.contentType === "HELP" ? "/help" : "/blog";
    await prisma.mediaReference.upsert({
      where: {
        assetId_entityType_entityId_fieldKey: {
          assetId: matched.id,
          entityType: "EDITORIAL_ARTICLE_COVER",
          entityId: art.id,
          fieldKey: "cover",
        },
      },
      update: {},
      create: {
        assetId: matched.id,
        entityType: "EDITORIAL_ARTICLE_COVER",
        entityId: art.id,
        fieldKey: "cover",
        label: `${art.contentType}: ${art.title}`,
        href: `${prefix}/${art.slug}`,
        isPublished: art.status === "PUBLISHED",
      },
    });
  }

  const catRows = await prisma.propertyCategoryDefinition.findMany({
    where: { imageAssetId: null, imageUrl: { not: null } },
    select: { id: true, name: true, slug: true, imageUrl: true },
  });
  for (const cat of catRows) {
    if (!cat.imageUrl) continue;
    const matched = assetByUrl.get(cat.imageUrl);
    if (!matched) continue;
    await prisma.propertyCategoryDefinition.update({
      where: { id: cat.id },
      data: { imageAssetId: matched.id },
    });
    await prisma.mediaReference.upsert({
      where: {
        assetId_entityType_entityId_fieldKey: {
          assetId: matched.id,
          entityType: "TAXONOMY_CATEGORY",
          entityId: cat.id,
          fieldKey: "image",
        },
      },
      update: {},
      create: {
        assetId: matched.id,
        entityType: "TAXONOMY_CATEGORY",
        entityId: cat.id,
        fieldKey: "image",
        label: `Category: ${cat.name}`,
        href: `/properties?category=${cat.slug}`,
        isPublished: true,
      },
    });
  }
}
