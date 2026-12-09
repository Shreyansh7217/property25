import { createHash } from "node:crypto";
import path from "node:path";
import type { CmsAssetType } from "@/lib/db/types";
import { PropertyValidationError } from "@/modules/properties/errors";
import type { MediaUploadPurposeValue } from "@/validations/media";

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_PDF_MIMES = new Set(["application/pdf"]);
const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/webm"]);
const ALLOWED_FAVICON_MIMES = new Set(["image/png", "image/x-icon", "image/webp"]);

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/x-icon": "ico",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export function sanitizeUploadFilename(originalName: string, fallbackExt: string): string {
  const parsedBase = path
    .basename(originalName || "upload")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
  const safeBase = parsedBase || "media-asset";
  return `${safeBase}.${fallbackExt}`;
}

export function detectActualMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }

  // ICO: 00 00 01 00
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return "image/x-icon";
  }

  // WEBP: RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  // PDF: %PDF-
  if (buf.toString("ascii", 0, 5) === "%PDF-") {
    return "application/pdf";
  }

  // MP4: ....ftyp
  if (buf.toString("ascii", 4, 8) === "ftyp") {
    return "video/mp4";
  }

  // WebM: 1A 45 DF A3
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return "video/webm";
  }

  return null;
}

export function parseImageDimensions(
  buf: Buffer,
  mimeType: string
): { width: number | null; height: number | null } {
  try {
    if (mimeType === "image/png" && buf.length >= 24) {
      return {
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
      };
    }

    if (mimeType === "image/jpeg") {
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) break;
        const marker = buf[offset + 1];
        if (
          marker !== undefined &&
          (marker === 0xc0 || marker === 0xc1 || marker === 0xc2)
        ) {
          return {
            height: buf.readUInt16BE(offset + 5),
            width: buf.readUInt16BE(offset + 7),
          };
        }
        const segLen = buf.readUInt16BE(offset + 2);
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
    }

    if (mimeType === "image/webp" && buf.length >= 30) {
      const chunkHeader = buf.toString("ascii", 12, 16);
      if (chunkHeader === "VP8 " && buf.length >= 30) {
        return {
          width: buf.readUInt16LE(26) & 0x3fff,
          height: buf.readUInt16LE(28) & 0x3fff,
        };
      }
      if (chunkHeader === "VP8X" && buf.length >= 30) {
        return {
          width: 1 + buf.readUIntLE(24, 3),
          height: 1 + buf.readUIntLE(27, 3),
        };
      }
    }

    if (mimeType === "image/x-icon" && buf.length >= 8) {
      const w = buf[6] === 0 ? 256 : (buf[6] ?? 32);
      const h = buf[7] === 0 ? 256 : (buf[7] ?? 32);
      return { width: w, height: h };
    }
  } catch {
    // Skip malformed optional dimension headers
  }
  return { width: null, height: null };
}

export interface ValidatedMediaBinary {
  actualMime: string;
  extension: string;
  cmsAssetType: CmsAssetType;
  width: number | null;
  height: number | null;
  safeFilename: string;
  checksumSha256: string;
}

export function validateMediaBinary(params: {
  buffer: Buffer;
  declaredMime: string;
  originalName: string;
  purpose: MediaUploadPurposeValue;
  maxImageSizeMb?: number;
  maxVideoSizeMb?: number;
  maxDocumentSizeMb?: number;
}): ValidatedMediaBinary {
  const { buffer, declaredMime, originalName, purpose } = params;
  const maxImageMb = params.maxImageSizeMb ?? 8;
  const maxVideoMb = params.maxVideoSizeMb ?? 50;
  const maxDocMb = params.maxDocumentSizeMb ?? 10;

  if (!buffer || buffer.length === 0) {
    throw new PropertyValidationError("Uploaded file cannot be empty.");
  }

  const lowerName = (originalName || "").toLowerCase();
  const lowerDeclared = (declaredMime || "").toLowerCase();

  // Strictly block SVG, HTML, XML, and executable scripts on upload endpoints
  if (
    lowerName.endsWith(".svg") ||
    lowerName.endsWith(".html") ||
    lowerName.endsWith(".htm") ||
    lowerName.endsWith(".js") ||
    lowerDeclared.includes("svg") ||
    lowerDeclared.includes("html") ||
    lowerDeclared.includes("javascript")
  ) {
    throw new PropertyValidationError(
      "SVG, HTML, and script files are blocked on upload endpoints for security. Upload JPEG, PNG, WEBP, PDF, or MP4/WebM."
    );
  }

  const headSnippet = buffer.subarray(0, Math.min(256, buffer.length)).toString("utf8").trimStart().toLowerCase();
  if (
    headSnippet.startsWith("<svg") ||
    headSnippet.startsWith("<!doctype html") ||
    headSnippet.startsWith("<html") ||
    headSnippet.startsWith("<script")
  ) {
    throw new PropertyValidationError(
      "File payload contains blocked markup signatures and was rejected."
    );
  }

  const detectedMime = detectActualMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    throw new PropertyValidationError(
      "Unsupported or unreadable file signature. Accepted formats: JPEG, PNG, WEBP, ICO (favicon), PDF, MP4, and WebM."
    );
  }

  if (declaredMime && declaredMime !== "application/octet-stream") {
    const normalizedDeclared = declaredMime.split(";")[0]?.trim().toLowerCase();
    const compatibleJpeg =
      normalizedDeclared === "image/jpg" && detectedMime === "image/jpeg";
    const compatibleIco =
      (normalizedDeclared === "image/vnd.microsoft.icon" || normalizedDeclared === "image/ico") &&
      detectedMime === "image/x-icon";
    if (!compatibleJpeg && !compatibleIco && normalizedDeclared !== detectedMime) {
      throw new PropertyValidationError(
        `File signature (${detectedMime}) does not match declared MIME type (${normalizedDeclared}).`
      );
    }
  }

  let cmsAssetType: CmsAssetType = "IMAGE";
  let maxBytes = Math.min(maxImageMb, 25) * 1024 * 1024;

  if (purpose === "PROPERTY_VIDEO") {
    if (!ALLOWED_VIDEO_MIMES.has(detectedMime)) {
      throw new PropertyValidationError(
        "Property videos must be valid MP4 or WebM video files."
      );
    }
    cmsAssetType = "VIDEO";
    maxBytes = Math.min(maxVideoMb, 200) * 1024 * 1024;
  } else if (purpose === "BROCHURE") {
    if (!ALLOWED_PDF_MIMES.has(detectedMime)) {
      throw new PropertyValidationError("Property brochures must be valid PDF documents.");
    }
    cmsAssetType = "DOCUMENT";
    maxBytes = Math.min(maxDocMb, 50) * 1024 * 1024;
  } else if (
    purpose === "FLOOR_PLAN" ||
    purpose === "PRIVATE_VERIFICATION_DOC" ||
    purpose === "OTHER_DOCUMENT"
  ) {
    if (!ALLOWED_IMAGE_MIMES.has(detectedMime) && !ALLOWED_PDF_MIMES.has(detectedMime)) {
      throw new PropertyValidationError(
        "Documents and floor plans must be valid JPEG, PNG, WEBP images or PDF files."
      );
    }
    cmsAssetType = ALLOWED_PDF_MIMES.has(detectedMime) ? "DOCUMENT" : "IMAGE";
    maxBytes = Math.min(cmsAssetType === "DOCUMENT" ? maxDocMb : maxImageMb, 25) * 1024 * 1024;
  } else if (purpose === "FAVICON") {
    if (!ALLOWED_FAVICON_MIMES.has(detectedMime)) {
      throw new PropertyValidationError(
        "Uploaded favicons must be PNG, ICO, or WEBP format."
      );
    }
    cmsAssetType = "FAVICON";
    maxBytes = 2 * 1024 * 1024;
  } else if (purpose === "BRAND_LOGO" || purpose === "AGENCY_LOGO" || purpose === "BUILDER_LOGO") {
    if (!ALLOWED_IMAGE_MIMES.has(detectedMime)) {
      throw new PropertyValidationError("Uploaded logos must be PNG, JPEG, or WEBP format.");
    }
    cmsAssetType = "LOGO";
    maxBytes = 5 * 1024 * 1024;
  } else {
    if (!ALLOWED_IMAGE_MIMES.has(detectedMime)) {
      throw new PropertyValidationError(
        "Images must be valid JPEG, PNG, or WEBP format."
      );
    }
    cmsAssetType = "IMAGE";
  }

  if (buffer.length > maxBytes) {
    const mbCap = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
    throw new PropertyValidationError(
      `File exceeds the maximum permitted limit of ${mbCap} MB.`
    );
  }

  const ext = EXT_BY_MIME[detectedMime] ?? "bin";
  const dims =
    ALLOWED_IMAGE_MIMES.has(detectedMime) || detectedMime === "image/x-icon"
      ? parseImageDimensions(buffer, detectedMime)
      : { width: null, height: null };

  const checksumSha256 = createHash("sha256").update(buffer).digest("hex");

  return {
    actualMime: detectedMime,
    extension: ext,
    cmsAssetType,
    width: dims.width,
    height: dims.height,
    safeFilename: sanitizeUploadFilename(originalName, ext),
    checksumSha256,
  };
}
