import { createHash } from "node:crypto";
import { prisma } from "@/lib/db/client";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import {
  canReadRestrictedProperty,
  assertRestrictedPropertyAccess,
} from "@/modules/accounts/phone";
import { recordUserInterest } from "@/modules/accounts/leads";
import type { PropertyDetailDto } from "@/types/property-detail";
import { readAssetBinaryStream } from "@/modules/media/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import { readPrivateS3Object } from "@/modules/media/providers";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
export async function restrictPropertyDetail(
  detail: PropertyDetailDto,
  actor?: AuthorizationActor | null,
  exactAddress?: string | null,
): Promise<PropertyDetailDto> {
  if (actor?.userId)
    await recordUserInterest(actor.userId, {
      event: "PROPERTY_OPENED",
      propertyId: detail.id,
    });
  const allowed = await canReadRestrictedProperty(actor);
  if (!allowed)
    return {
      ...detail,
      requiresPhoneVerification: true,
      lockedMedia: {
        photos: detail.categorizedMedia.photos.length,
        floorPlans: detail.categorizedMedia.floorPlans.length,
        videos: detail.categorizedMedia.videos.length,
      },
      media: [],
      categorizedMedia: {
        photos: [],
        floorPlans: [],
        videos: [],
        virtualTours: [],
        brochures: [],
        photoCategories: [],
        totalCount: 0,
      },
      location: {
        ...detail.location,
        exactAddress: null,
        subLocality: null,
        subLocalitySlug: null,
        pincode: null,
        latitude: null,
        longitude: null,
        hasCoordinates: false,
      },
      dynamicAttributeSections: detail.dynamicAttributeSections.map((s) => ({
        ...s,
        fields: s.fields.filter(
          (f) =>
            !/(address|latitude|longitude|coordinate|phone|email)/i.test(f.key),
        ),
      })),
    };
  const rewrite = <T extends { id: string; url: string }>(items: T[]) =>
    items.map((m) => ({
      ...m,
      url: `/api/property-media/${encodeURIComponent(m.id)}`,
    }));
  if (actor?.userId && (exactAddress || detail.location.hasCoordinates))
    await recordUserInterest(actor.userId, {
      event: "LOCATION_VIEWED",
      propertyId: detail.id,
    });
  return {
    ...detail,
    requiresPhoneVerification: false,
    media: rewrite(detail.media),
    location: { ...detail.location, exactAddress: exactAddress ?? null },
    categorizedMedia: {
      ...detail.categorizedMedia,
      photos: rewrite(detail.categorizedMedia.photos),
      floorPlans: rewrite(detail.categorizedMedia.floorPlans),
      videos: rewrite(detail.categorizedMedia.videos),
      virtualTours: rewrite(detail.categorizedMedia.virtualTours),
      brochures: rewrite(detail.categorizedMedia.brochures),
    },
  };
}
export async function readProtectedPropertyMedia(
  actor: AuthorizationActor,
  id: string,
  assetMode = false,
  recordInterest = true,
) {
  const media = assetMode
    ? null
    : await prisma.propertyMedia.findUnique({
        where: { id },
        include: {
          property: {
            select: {
              id: true,
              ownerId: true,
              listedById: true,
              status: true,
              deletedAt: true,
            },
          },
        },
      });
  const assetId = assetMode ? id : media?.assetId;
  const asset = assetId
    ? await prisma.cmsAsset.findUnique({ where: { id: assetId } })
    : null;
  const own =
    actor.isAuthenticated &&
    Boolean(actor.userId) &&
    (asset?.ownerUserId === actor.userId ||
      media?.property?.ownerId === actor.userId ||
      media?.property?.listedById === actor.userId ||
      actor.roles.some((r) =>
        ["ADMIN", "SUPER_ADMIN", "MODERATOR"].includes(r),
      ));
  if (!own) {
    await assertRestrictedPropertyAccess(actor);
    const property = media?.property
      ? await prisma.property.findFirst({
          where: buildPublicActivePropertyWhere({ id: media.property.id }),
          select: { id: true },
        })
      : asset
        ? await prisma.propertyMedia.findFirst({
            where: {
              assetId: asset.id,
              moderationStatus: "APPROVED",
              property: buildPublicActivePropertyWhere(),
            },
            select: { propertyId: true },
          })
        : null;
    if (!property || (media && media.moderationStatus !== "APPROVED"))
      throw new PropertyNotFoundError("Property media is unavailable.");
  }
  if (!media && !asset)
    throw new PropertyNotFoundError("Property media not found.");
  if (asset?.deletedAt || (asset && !["AVAILABLE"].includes(asset.status)))
    throw new PropertyNotFoundError("Media unavailable.");
  if (asset?.purpose === "PRIVATE_VERIFICATION_DOC")
    throw new AuthorizationError("Use the private document review flow.");
  if (recordInterest && actor.userId && media?.property?.status === "ACTIVE")
    await recordUserInterest(actor.userId, {
      event: "PHOTOS_VIEWED",
      propertyId: media.property.id,
    });
  if (asset?.provider === "LOCAL_DEV") return readAssetBinaryStream(asset.id);
  if (asset?.provider === "S3") {
    const response = await readPrivateS3Object(
      asset.providerPublicId ?? asset.storageKey,
    );
    return {
      bytes: await boundedMediaBytes(response),
      asset: { mimeType: asset.mimeType },
    };
  }
  let source = asset?.publicUrl ?? media?.url;
  if (asset?.provider === "CLOUDINARY" && asset.visibility === "PRIVATE") {
    const cloud = process.env.CLOUDINARY_CLOUD_NAME;
    const secret = process.env.CLOUDINARY_API_SECRET;
    const key = process.env.CLOUDINARY_API_KEY;
    if (!cloud || !secret || !key)
      throw new Error("Cloud media provider unavailable");
    const params: Record<string, string> = {
      public_id: asset.providerPublicId ?? asset.storageKey,
      format: asset.format ?? "jpg",
      type: "authenticated",
      timestamp: String(Math.floor(Date.now() / 1000)),
      expires_at: String(Math.floor(Date.now() / 1000) + 60),
    };
    const signature = createHash("sha1")
      .update(
        Object.keys(params)
          .sort()
          .map((k) => `${k}=${params[k]}`)
          .join("&") + secret,
      )
      .digest("hex");
    source = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/${asset.type === "VIDEO" ? "video" : asset.type === "DOCUMENT" ? "raw" : "image"}/download?${new URLSearchParams({ ...params, signature, api_key: key })}`;
  }
  if (!source) throw new PropertyNotFoundError("Media unavailable.");
  if (source.startsWith("/images/")) {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const root = path.resolve(process.cwd(), "public/images");
    const file = path.resolve(process.cwd(), `public${source}`);
    if (!file.startsWith(root + path.sep))
      throw new AuthorizationError("Invalid image path.");
    return {
      bytes: await readFile(file),
      asset: { mimeType: source.endsWith(".png") ? "image/png" : "image/jpeg" },
    };
  }
  const url = new URL(source);
  if (
    url.protocol !== "https:" ||
    (![
      "res.cloudinary.com",
      "api.cloudinary.com",
      "images.unsplash.com",
    ].includes(url.hostname) &&
      !url.hostname.endsWith(".amazonaws.com") &&
      !url.hostname.endsWith(".cloudfront.net"))
  )
    throw new AuthorizationError("Unapproved media host.");
  const response = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new PropertyNotFoundError(
      "Media provider could not deliver this file.",
    );
  return {
    bytes: await boundedMediaBytes(response),
    asset: {
      mimeType:
        asset?.mimeType ??
        response.headers.get("content-type") ??
        "application/octet-stream",
    },
  };
}
export async function getRestrictedPropertyLocations(
  actor: AuthorizationActor,
  ids: string[],
) {
  await assertRestrictedPropertyAccess(actor);
  const rows = await prisma.property.findMany({
    where: buildPublicActivePropertyWhere({ id: { in: [...new Set(ids)] } }),
    select: {
      id: true,
      location: { select: { latitude: true, longitude: true } },
    },
    take: 100,
  });
  const locations = rows.flatMap((row) => {
    const latitude = Number(row.location?.latitude);
    const longitude = Number(row.location?.longitude);
    return row.location?.latitude != null &&
      row.location.longitude != null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
      ? [{ id: row.id, latitude, longitude }]
      : [];
  });
  for (const row of locations)
    await recordUserInterest(actor.userId!, {
      event: "LOCATION_VIEWED",
      propertyId: row.id,
    });
  return locations;
}
async function boundedMediaBytes(response: Response) {
  const limit = 100 * 1024 * 1024;
  if (
    Number(response.headers.get("content-length") ?? 0) > limit ||
    !response.body
  )
    throw new Error("Media too large or unavailable");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error("Media too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}
