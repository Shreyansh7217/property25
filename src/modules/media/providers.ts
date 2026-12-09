import { createHash, createHmac } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CmsStorageProvider } from "@/lib/db/types";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";
import type { MediaVisibilityValue } from "@/validations/media";

export const PUBLIC_LOCAL_MEDIA_ROOT = path.resolve(process.cwd(), "storage", "property-media");
export const PRIVATE_LOCAL_MEDIA_ROOT = path.resolve(process.cwd(), "storage", "private-media");
export const STATIC_PUBLIC_IMAGES_ROOT = path.resolve(process.cwd(), "public");

export interface UnifiedMediaStorageStatus {
  available: boolean;
  provider: CmsStorageProvider | null;
  modeLabel: string;
  cloudinaryConfigured: boolean;
  environmentLabel: string;
  reason: string | null;
}

export function isProductionCloudRuntime(): boolean {
  const isServerless =
    process.env.VERCEL === "1" ||
    process.env.VERCEL === "true" ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
  const isProdTier =
    process.env.VERCEL_ENV?.trim().toLowerCase() === "production" ||
    process.env.NEXT_PUBLIC_APP_ENV?.trim().toLowerCase() === "production" ||
    process.env.APP_ENV?.trim().toLowerCase() === "production";
  return isServerless || isProdTier;
}

export function getUnifiedMediaStorageStatus(): UnifiedMediaStorageStatus {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const hasCloudinary = Boolean(cloudName && apiKey && apiSecret);
  const envLabel = process.env.MEDIA_ENVIRONMENT?.trim() || process.env.NODE_ENV || "development";
  const preferredProvider = (
    process.env.MEDIA_PROVIDER ??
    process.env.MEDIA_STORAGE_PROVIDER ??
    ""
  )
    .trim()
    .toUpperCase();

  const s3Bucket = process.env.AWS_S3_BUCKET?.trim();
  const s3Region = process.env.AWS_REGION?.trim();
  const s3AccessKey = process.env.AWS_ACCESS_KEY_ID?.trim();
  const s3SecretKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const hasS3 = Boolean(s3Bucket && s3Region && s3AccessKey && s3SecretKey);

  if (hasCloudinary && (!preferredProvider || preferredProvider === "CLOUDINARY")) {
    return {
      available: true,
      provider: "CLOUDINARY",
      modeLabel: `Cloudinary CDN (${cloudName})`,
      cloudinaryConfigured: true,
      environmentLabel: envLabel,
      reason: null,
    };
  }

  if (hasS3 && (!preferredProvider || preferredProvider === "S3")) {
    const cdnHost = process.env.AWS_CLOUDFRONT_URL?.trim();
    return {
      available: true,
      provider: "S3",
      modeLabel: cdnHost
        ? `AWS S3 + CloudFront (${s3Bucket} · ${s3Region})`
        : `AWS S3 (${s3Bucket} · ${s3Region})`,
      cloudinaryConfigured: hasCloudinary,
      environmentLabel: envLabel,
      reason: null,
    };
  }

  // Strictly block ephemeral local filesystem fallback on Vercel/serverless or production tiers
  const isCloudProd = isProductionCloudRuntime();
  const allowLocalDev =
    !isCloudProd &&
    (process.env.NODE_ENV !== "production" ||
      process.env.ALLOW_LOCAL_MEDIA_STORAGE === "true");

  if (allowLocalDev) {
    return {
      available: true,
      provider: "LOCAL_DEV",
      modeLabel: "Persistent Local Development Storage + MongoDB",
      cloudinaryConfigured: hasCloudinary,
      environmentLabel: envLabel,
      reason: hasCloudinary
        ? "CLOUDINARY_* credentials detected while MEDIA_PROVIDER favors local storage."
        : "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured yet; uploads persist to isolated local storage + MongoDB CmsAsset metadata.",
    };
  }

  return {
    available: false,
    provider: null,
    modeLabel: "Unconfigured (Production Uploads Disabled)",
    cloudinaryConfigured: false,
    environmentLabel: envLabel,
    reason: isCloudProd
      ? "Local filesystem media fallback is disabled on Vercel/production runtimes. Configure Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) or AWS S3 before accepting uploads."
      : "Production media uploads require Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) or AWS S3 environment variables.",
  };
}

export function resolveCloudinaryFolder(purpose: string): string {
  const prefix = process.env.MEDIA_ENVIRONMENT?.trim()
    ? `bhumisetu/${process.env.MEDIA_ENVIRONMENT.trim()}`
    : "bhumisetu";

  if (purpose === "PRIVATE_VERIFICATION_DOC") return `${prefix}/private-verification`;
  if (purpose === "FLOOR_PLAN") return `${prefix}/floor-plans`;
  if (purpose === "BROCHURE") return `${prefix}/brochures`;
  if (purpose === "BLOG_COVER" || purpose === "GUIDE_IMAGE") return `${prefix}/editorial`;
  if (purpose === "BRAND_LOGO" || purpose === "FAVICON" || purpose === "AGENCY_LOGO") {
    return `${prefix}/branding`;
  }
  if (purpose === "HOMEPAGE_BANNER" || purpose === "CMS_CONTENT_IMAGE") return `${prefix}/cms`;
  return `${prefix}/properties`;
}

export interface SignedCloudinaryUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  resourceType: "image" | "video" | "raw";
  deliveryType: "upload" | "authenticated";
  signature: string;
  uploadUrl: string;
}

export function createCloudinarySignedUploadParams(params: {
  publicId: string;
  folder: string;
  mimeType: string;
  visibility: MediaVisibilityValue;
}): SignedCloudinaryUploadParams {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new PropertyValidationError(
      "Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const resourceType: "image" | "video" | "raw" = params.mimeType.startsWith("video/")
    ? "video"
    : params.mimeType === "application/pdf"
      ? "raw"
      : "image";
  const deliveryType: "upload" | "authenticated" =
    params.visibility === "PRIVATE" ? "authenticated" : "upload";

  // Sort signed parameters alphabetically per Cloudinary specification
  const signEntries: Array<[string, string]> = [
    ["folder", params.folder] as [string, string],
    ["public_id", params.publicId] as [string, string],
    ["timestamp", String(timestamp)] as [string, string],
    ...(deliveryType === "authenticated" ? ([["type", "authenticated"]] as Array<[string, string]>) : []),
  ].sort((a, b) => a[0].localeCompare(b[0]));

  const paramsToSign = signEntries.map(([k, v]) => `${k}=${v}`).join("&");
  const signature = createHash("sha1")
    .update(`${paramsToSign}${apiSecret}`)
    .digest("hex");

  return {
    cloudName,
    apiKey,
    timestamp,
    folder: params.folder,
    publicId: params.publicId,
    resourceType,
    deliveryType,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
  };
}

export async function uploadBufferToCloudinary(params: {
  buffer: Buffer;
  actualMime: string;
  safeFilename: string;
  publicId: string;
  folder: string;
  visibility: MediaVisibilityValue;
}) {
  const signed = createCloudinarySignedUploadParams({
    publicId: params.publicId,
    folder: params.folder,
    mimeType: params.actualMime,
    visibility: params.visibility,
  });

  const form = new FormData();
  const fileBlob = new Blob([new Uint8Array(params.buffer)], {
    type: params.actualMime,
  });
  form.append("file", fileBlob, params.safeFilename);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("folder", signed.folder);
  form.append("public_id", signed.publicId);
  if (signed.deliveryType === "authenticated") {
    form.append("type", "authenticated");
  }
  form.append("signature", signed.signature);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(signed.uploadUrl, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => ({}))) as {
      asset_id?: string;
      secure_url?: string;
      public_id?: string;
      width?: number;
      height?: number;
      duration?: number;
      format?: string;
      bytes?: number;
      error?: { message?: string };
    };

    if (!res.ok || !body.secure_url || !body.public_id) {
      throw new PropertyValidationError(
        body.error?.message ?? "Cloudinary media upload failed."
      );
    }

    return {
      providerAssetId: body.asset_id ?? null,
      providerPublicId: body.public_id,
      publicUrl: body.secure_url,
      storageKey: body.public_id,
      width: body.width ?? null,
      height: body.height ?? null,
      durationSec: body.duration ?? null,
      format: body.format ?? null,
      bytes: body.bytes ?? params.buffer.length,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function verifyCloudinaryResource(params: {
  publicId: string;
  resourceType: "image" | "video" | "raw";
  deliveryType: "upload" | "authenticated";
}) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new PropertyValidationError("Cloudinary Admin credentials are not configured.");
  }

  const authHeader = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`;
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/${params.resourceType}/${params.deliveryType}/${encodeURIComponent(params.publicId)}`,
    {
      headers: { Authorization: authHeader },
      cache: "no-store",
    }
  );
  const body = (await res.json().catch(() => ({}))) as {
    asset_id?: string;
    public_id?: string;
    secure_url?: string;
    format?: string;
    bytes?: number;
    width?: number;
    height?: number;
    duration?: number;
    error?: { message?: string };
  };

  if (!res.ok || !body.public_id || !body.secure_url) {
    throw new PropertyValidationError(
      body.error?.message ??
        "Could not verify uploaded resource directly with Cloudinary Admin API."
    );
  }

  return {
    providerAssetId: body.asset_id ?? null,
    providerPublicId: body.public_id,
    publicUrl: body.secure_url,
    format: body.format ?? null,
    sizeBytes: body.bytes ?? 0,
    width: body.width ?? null,
    height: body.height ?? null,
    durationSec: body.duration ?? null,
  };
}

export async function deleteCloudinaryResource(params: {
  publicId: string;
  resourceType: "image" | "video" | "raw";
  deliveryType?: "upload" | "authenticated";
}): Promise<{ deleted: boolean; result: string }> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return { deleted: false, result: "unconfigured" };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signEntries: Array<[string, string]> = [
    ["public_id", params.publicId] as [string, string],
    ["timestamp", String(timestamp)] as [string, string],
    ...(params.deliveryType === "authenticated" ? ([["type", "authenticated"]] as Array<[string, string]>) : []),
  ].sort((a, b) => a[0].localeCompare(b[0]));

  const signature = createHash("sha1")
    .update(`${signEntries.map(([k, v]) => `${k}=${v}`).join("&")}${apiSecret}`)
    .digest("hex");

  const form = new FormData();
  form.append("public_id", params.publicId);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  if (params.deliveryType === "authenticated") {
    form.append("type", "authenticated");
  }
  form.append("signature", signature);

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${params.resourceType}/destroy`,
      { method: "POST", body: form }
    );
    const body = (await res.json().catch(() => ({}))) as { result?: string };
    const ok = res.ok && (body.result === "ok" || body.result === "not found");
    return { deleted: ok, result: body.result ?? (res.ok ? "ok" : "error") };
  } catch {
    return { deleted: false, result: "network_error" };
  }
}

// ============================================================================
// AWS S3 + CLOUDFRONT STORAGE ADAPTER (AWS Signature Version 4)
// ============================================================================

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function encodeS3UriPath(objectKey: string): string {
  return objectKey
    .split("/")
    .map((segment) => encodeURIComponent(segment).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join("/");
}

function getAwsS3Config() {
  const bucket = process.env.AWS_S3_BUCKET?.trim();
  const region = process.env.AWS_REGION?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const cloudfrontUrl = process.env.AWS_CLOUDFRONT_URL?.trim()?.replace(/\/+$/, "");

  if (!bucket || !region || !accessKeyId || !secretAccessKey) {
    throw new PropertyValidationError(
      "AWS S3 credentials are not configured. Set AWS_S3_BUCKET, AWS_REGION, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY."
    );
  }

  return { bucket, region, accessKeyId, secretAccessKey, cloudfrontUrl };
}

function buildAwsSigV4Headers(params: {
  method: "PUT" | "DELETE" | "HEAD" | "GET";
  host: string;
  canonicalUri: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  payloadHash: string;
  extraHeaders?: Record<string, string>;
}): Record<string, string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const headersMap: Record<string, string> = {
    host: params.host,
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate,
    ...(params.extraHeaders ?? {}),
  };

  const sortedHeaderKeys = Object.keys(headersMap)
    .map((k) => k.toLowerCase())
    .sort();

  const canonicalHeaders = sortedHeaderKeys
    .map((k) => `${k}:${headersMap[k]!.trim()}\n`)
    .join("");
  const signedHeaders = sortedHeaderKeys.join(";");

  const canonicalRequest = [
    params.method,
    params.canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${params.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, params.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");

  return {
    ...headersMap,
    Authorization: `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

export async function uploadBufferToS3(params: {
  buffer: Buffer;
  actualMime: string;
  safeFilename: string;
  publicId: string;
  folder: string;
  visibility: MediaVisibilityValue | string;
}) {
  const { bucket, region, accessKeyId, secretAccessKey, cloudfrontUrl } = getAwsS3Config();
  const ext = path.extname(params.safeFilename) || "";
  const cleanFolder = params.folder.replace(/^\/+|\/+$/g, "");
  const objectKey = `${cleanFolder}/${params.publicId}${ext}`;
  const canonicalUri = `/${encodeS3UriPath(objectKey)}`;
  const host = `${bucket}.s3.${region}.amazonaws.com`;
  const payloadHash = sha256Hex(params.buffer);

  const signedHeaders = buildAwsSigV4Headers({
    method: "PUT",
    host,
    canonicalUri,
    region,
    accessKeyId,
    secretAccessKey,
    payloadHash,
    extraHeaders: {
      "content-type": params.actualMime,
      "cache-control":
        params.visibility === "PRIVATE"
          ? "private, no-store"
          : "public, max-age=31536000, immutable",
    },
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(`https://${host}${canonicalUri}`, {
      method: "PUT",
      headers: signedHeaders,
      body: new Uint8Array(params.buffer),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new PropertyValidationError(
        `AWS S3 media upload failed (HTTP ${res.status}): ${errText.slice(0, 180) || res.statusText}`
      );
    }

    const etag = res.headers.get("etag")?.replace(/"/g, "") ?? null;
    const publicUrl = cloudfrontUrl
      ? `${cloudfrontUrl}${canonicalUri}`
      : `https://${host}${canonicalUri}`;

    return {
      providerAssetId: etag,
      providerPublicId: objectKey,
      publicUrl,
      storageKey: objectKey,
      format: ext.replace(/^\./, "") || null,
      bytes: params.buffer.length,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function deleteS3Object(params: {
  objectKey: string;
}): Promise<{ deleted: boolean; result: string }> {
  try {
    const { bucket, region, accessKeyId, secretAccessKey } = getAwsS3Config();
    const canonicalUri = `/${encodeS3UriPath(params.objectKey.replace(/^\/+/, ""))}`;
    const host = `${bucket}.s3.${region}.amazonaws.com`;
    const payloadHash = sha256Hex("");

    const signedHeaders = buildAwsSigV4Headers({
      method: "DELETE",
      host,
      canonicalUri,
      region,
      accessKeyId,
      secretAccessKey,
      payloadHash,
    });

    const res = await fetch(`https://${host}${canonicalUri}`, {
      method: "DELETE",
      headers: signedHeaders,
    });

    if (res.ok || res.status === 204 || res.status === 404) {
      return { deleted: true, result: "ok" };
    }
    return { deleted: false, result: `http_${res.status}` };
  } catch {
    return { deleted: false, result: "network_error" };
  }
}

/** Server-only authenticated delivery; never returns a storage URL to visitors. */
export async function readPrivateS3Object(objectKey: string) {
  const { bucket, region, accessKeyId, secretAccessKey } = getAwsS3Config();
  const canonicalUri = `/${encodeS3UriPath(objectKey.replace(/^\/+/, ""))}`;
  const host = `${bucket}.s3.${region}.amazonaws.com`;
  const headers = buildAwsSigV4Headers({method:"GET", host, canonicalUri, region, accessKeyId, secretAccessKey, payloadHash:sha256Hex("")});
  const response = await fetch(`https://${host}${canonicalUri}`, {headers, cache:"no-store", redirect:"error", signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new PropertyNotFoundError("Media provider could not deliver this file.");
  return response;
}

export function resolveLocalRootForVisibility(visibility: MediaVisibilityValue | string): string {
  return visibility === "PUBLIC" ? PUBLIC_LOCAL_MEDIA_ROOT : PRIVATE_LOCAL_MEDIA_ROOT;
}

export async function writeLocalDevFile(params: {
  filename: string;
  buffer: Buffer;
  visibility: MediaVisibilityValue | string;
}): Promise<{ fullPath: string; diskFilename: string }> {
  const root = resolveLocalRootForVisibility(params.visibility);
  await mkdir(root, { recursive: true });
  const safeName = path.basename(params.filename);
  const fullPath = path.resolve(root, safeName);
  if (!fullPath.startsWith(root + path.sep)) {
    throw new PropertyValidationError("Invalid upload target path.");
  }
  await writeFile(fullPath, params.buffer);
  return { fullPath, diskFilename: safeName };
}

export async function readLocalDevFile(params: {
  storageKey: string;
  visibility: MediaVisibilityValue | string;
}): Promise<Buffer> {
  const safeName = path.basename(params.storageKey);
  const primaryRoot = resolveLocalRootForVisibility(params.visibility);
  const primaryPath = path.resolve(primaryRoot, safeName);
  if (primaryPath.startsWith(primaryRoot + path.sep)) {
    const bytes = await readFile(primaryPath).catch(() => null);
    if (bytes) return bytes;
  }

  // Fallback check if legacy LOCAL_DEV file was persisted in property-media root
  if (primaryRoot !== PUBLIC_LOCAL_MEDIA_ROOT) {
    const fallbackPath = path.resolve(PUBLIC_LOCAL_MEDIA_ROOT, safeName);
    if (fallbackPath.startsWith(PUBLIC_LOCAL_MEDIA_ROOT + path.sep)) {
      const bytes = await readFile(fallbackPath).catch(() => null);
      if (bytes) return bytes;
    }
  }

  throw new PropertyNotFoundError("Media file missing on storage volume.");
}

export async function deleteLocalDevFile(params: {
  storageKey: string;
  visibility: MediaVisibilityValue | string;
}): Promise<boolean> {
  const safeName = path.basename(params.storageKey);
  const root = resolveLocalRootForVisibility(params.visibility);
  const target = path.resolve(root, safeName);
  if (!target.startsWith(root + path.sep)) return false;

  const exists = await stat(target).catch(() => null);
  if (!exists) return true;
  await unlink(target);
  return true;
}
