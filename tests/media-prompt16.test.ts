import { describe, expect, it, afterEach } from "vitest";
import {
  validateMediaBinary,
  sanitizeUploadFilename,
  detectActualMimeFromMagicBytes,
} from "@/modules/media/validation-service";
import {
  createCloudinarySignedUploadParams,
  getUnifiedMediaStorageStatus,
  resolveCloudinaryFolder,
} from "@/modules/media/providers";
import {
  assertCanUploadForPurpose,
  assertCanManageAsset,
  assertCanReadPrivateAsset,
  buildAuthorizedAssetWhere,
  createPrivateMediaAccessToken,
  verifyPrivateMediaAccessToken,
  resolvePermittedVisibilityForPurpose,
} from "@/modules/media/access-policy";
import {
  buildOptimizedMediaUrl,
  buildVideoPosterUrl,
  getNonDestructivePreviewStyle,
} from "@/lib/media/optimization";
import type { AuthorizationActor } from "@/lib/auth/session";

// Valid binary fixtures with authentic magic bytes (SOF0 1200x800 immediately after SOI)
const VALID_JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x03, 0x20, 0x04, 0xb0, 0x03, 0x01,
  0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xff, 0xd9,
]);

// Minimal valid PNG with 1200x800 IHDR
const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x04, 0xb0, // width = 1200
  0x00, 0x00, 0x03, 0x20, // height = 800
  0x08, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
]);

// Minimal valid WEBP RIFF header
const VALID_WEBP_BYTES = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
  0x18, 0x00, 0x00, 0x00, 0x30, 0x01, 0x00, 0x9d,
  0x01, 0x2a, 0x20, 0x03, 0x58, 0x02, 0x00, 0x00,
]);

// Minimal valid ICO header (00 00 01 00, 1 image, 32x32)
const VALID_ICO_BYTES = Buffer.from([
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x20, 0x20,
  0x00, 0x00, 0x01, 0x00, 0x20, 0x00, 0x10, 0x00,
  0x00, 0x00, 0x16, 0x00, 0x00, 0x00, 0x00, 0x00,
]);

const VALID_PDF_BYTES = Buffer.from(
  "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n",
  "utf8"
);

const VALID_MP4_BYTES = Buffer.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
  0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00,
  0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32,
]);

const superAdminActor: AuthorizationActor = {
  isAuthenticated: true,
  userId: "usr_super_admin_1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
};

const cmsEditorActor: AuthorizationActor = {
  isAuthenticated: true,
  userId: "usr_cms_editor_1",
  roles: ["ADMIN"],
  organizations: [],
};

const ownerActorA: AuthorizationActor = {
  isAuthenticated: true,
  userId: "usr_owner_a",
  roles: ["OWNER"],
  organizations: [],
};

const ownerActorB: AuthorizationActor = {
  isAuthenticated: true,
  userId: "usr_owner_b",
  roles: ["OWNER"],
  organizations: [],
};

const brokerActorAgency1: AuthorizationActor = {
  isAuthenticated: true,
  userId: "usr_broker_1",
  roles: ["BROKER"],
  organizations: [
    {
      organizationId: "agency_alpha",
      role: "OWNER",
      isActive: true,
    },
  ],
};

const buyerActor: AuthorizationActor = {
  isAuthenticated: true,
  userId: "usr_buyer_1",
  roles: ["BUYER"],
  organizations: [],
};

describe("Super Prompt 16 — Centralized Media Management System", () => {
  describe("Test A — Magic-Byte, MIME, Size & Sanitization Validation", () => {
    it("accepts valid JPEG, PNG, WEBP, ICO (favicon), PDF, and MP4 signatures and extracts dimensions", () => {
      const jpgRes = validateMediaBinary({
        buffer: VALID_JPEG_BYTES,
        originalName: "skyline-photo.jpg",
        declaredMime: "image/jpeg",
        purpose: "PROPERTY_PHOTO",
      });
      expect(jpgRes.actualMime).toBe("image/jpeg");
      expect(jpgRes.cmsAssetType).toBe("IMAGE");
      expect(jpgRes.width).toBe(1200);
      expect(jpgRes.height).toBe(800);
      expect(jpgRes.checksumSha256).toHaveLength(64);

      const pngRes = validateMediaBinary({
        buffer: VALID_PNG_BYTES,
        originalName: "layout.png",
        declaredMime: "image/png",
        purpose: "FLOOR_PLAN",
      });
      expect(pngRes.actualMime).toBe("image/png");
      expect(pngRes.width).toBe(1200);
      expect(pngRes.height).toBe(800);

      const webpRes = validateMediaBinary({
        buffer: VALID_WEBP_BYTES,
        originalName: "banner.webp",
        declaredMime: "image/webp",
        purpose: "HOMEPAGE_BANNER",
      });
      expect(webpRes.actualMime).toBe("image/webp");

      const icoRes = validateMediaBinary({
        buffer: VALID_ICO_BYTES,
        originalName: "favicon.ico",
        declaredMime: "image/x-icon",
        purpose: "FAVICON",
      });
      expect(icoRes.actualMime).toBe("image/x-icon");
      expect(icoRes.cmsAssetType).toBe("FAVICON");

      const pdfRes = validateMediaBinary({
        buffer: VALID_PDF_BYTES,
        originalName: "tower-brochure.pdf",
        declaredMime: "application/pdf",
        purpose: "BROCHURE",
      });
      expect(pdfRes.actualMime).toBe("application/pdf");
      expect(pdfRes.cmsAssetType).toBe("DOCUMENT");

      const mp4Res = validateMediaBinary({
        buffer: VALID_MP4_BYTES,
        originalName: "walkthrough.mp4",
        declaredMime: "video/mp4",
        purpose: "PROPERTY_VIDEO",
      });
      expect(mp4Res.actualMime).toBe("video/mp4");
      expect(mp4Res.cmsAssetType).toBe("VIDEO");
    });

    it("strictly blocks SVG uploads across all user/admin upload flows to prevent embedded XSS", () => {
      const svgBuffer = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" onload="alert('xss')"><circle r="10"/></svg>`,
        "utf8"
      );

      expect(() =>
        validateMediaBinary({
          buffer: svgBuffer,
          originalName: "logo.svg",
          declaredMime: "image/svg+xml",
          purpose: "BRAND_LOGO",
        })
      ).toThrow(/SVG/i);

      expect(() =>
        validateMediaBinary({
          buffer: svgBuffer,
          originalName: "disguised-svg.png",
          declaredMime: "image/png",
          purpose: "PROPERTY_PHOTO",
        })
      ).toThrow(/blocked markup|signature/i);
    });

    it("rejects HTML/script payloads and disguised executables (MIME spoofing)", () => {
      const htmlSpoofedAsJpg = Buffer.from(
        "<!DOCTYPE html><html><body><script>evil()</script></body></html>",
        "utf8"
      );
      expect(() =>
        validateMediaBinary({
          buffer: htmlSpoofedAsJpg,
          originalName: "photo.jpg",
          declaredMime: "image/jpeg",
          purpose: "PROPERTY_PHOTO",
        })
      ).toThrow(/blocked markup|signature/i);

      const exeSpoofedAsPng = Buffer.from([
        0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      ]);
      expect(detectActualMimeFromMagicBytes(exeSpoofedAsPng)).toBeNull();
      expect(() =>
        validateMediaBinary({
          buffer: exeSpoofedAsPng,
          originalName: "floorplan.png",
          declaredMime: "image/png",
          purpose: "FLOOR_PLAN",
        })
      ).toThrow(/signature|Unsupported/i);

      expect(() =>
        validateMediaBinary({
          buffer: VALID_PDF_BYTES,
          originalName: "not-a-photo.jpg",
          declaredMime: "application/pdf",
          purpose: "PROPERTY_PHOTO",
        })
      ).toThrow(/Images must be valid JPEG, PNG, or WEBP/i);
    });

    it("rejects empty files and files exceeding purpose size limits", () => {
      expect(() =>
        validateMediaBinary({
          buffer: Buffer.alloc(0),
          originalName: "empty.jpg",
          declaredMime: "image/jpeg",
          purpose: "PROPERTY_PHOTO",
        })
      ).toThrow(/empty/i);

      // Favicon limit is 2MB; test with 3MB buffer
      const oversizedFavicon = Buffer.concat([
        VALID_PNG_BYTES,
        Buffer.alloc(3 * 1024 * 1024),
      ]);
      expect(() =>
        validateMediaBinary({
          buffer: oversizedFavicon,
          originalName: "huge-favicon.png",
          declaredMime: "image/png",
          purpose: "FAVICON",
        })
      ).toThrow(/exceeds the maximum permitted limit of 2 MB/i);
    });

    it("sanitizes dangerous filenames and blocks path traversal sequences", () => {
      const cleaned = sanitizeUploadFilename("../../etc/passwd\0<script>evil.php.jpg", "jpg");
      expect(cleaned).not.toContain("..");
      expect(cleaned).not.toContain("/");
      expect(cleaned).not.toContain("\\");
      expect(cleaned).not.toContain("<");
      expect(cleaned).not.toContain("\0");
      expect(cleaned.endsWith(".jpg")).toBe(true);
    });
  });

  describe("Test B — Cloudinary Signed Upload & Provider Truthfulness", () => {
    const origEnv = { ...process.env };

    afterEach(() => {
      process.env = { ...origEnv };
    });

    it("generates valid SHA-1 signed upload parameters without exposing CLOUDINARY_API_SECRET", () => {
      process.env.CLOUDINARY_CLOUD_NAME = "bhumisetu-demo-cloud";
      process.env.CLOUDINARY_API_KEY = "123456789012345";
      process.env.CLOUDINARY_API_SECRET = "super_secret_cloudinary_key_do_not_leak";

      const signed = createCloudinarySignedUploadParams({
        publicId: "prop_mumbai_01",
        folder: resolveCloudinaryFolder("PROPERTY_PHOTO"),
        mimeType: "image/jpeg",
        visibility: "PUBLIC",
      });

      expect(signed.cloudName).toBe("bhumisetu-demo-cloud");
      expect(signed.apiKey).toBe("123456789012345");
      expect(signed.signature).toMatch(/^[a-f0-9]{40}$/);
      expect(signed.deliveryType).toBe("upload");
      expect(signed.uploadUrl).toBe(
        "https://api.cloudinary.com/v1_1/bhumisetu-demo-cloud/image/upload"
      );
      expect(JSON.stringify(signed)).not.toContain("super_secret_cloudinary_key_do_not_leak");

      const privateSigned = createCloudinarySignedUploadParams({
        publicId: "kyc_doc_01",
        folder: resolveCloudinaryFolder("PRIVATE_VERIFICATION_DOC"),
        mimeType: "application/pdf",
        visibility: "PRIVATE",
      });
      expect(privateSigned.deliveryType).toBe("authenticated");
      expect(privateSigned.resourceType).toBe("raw");
    });

    it("reports LOCAL_DEV truthfully in development and 503 unavailable in unconfigured production", () => {
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;
      delete process.env.ALLOW_LOCAL_MEDIA_STORAGE;

      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      const devStatus = getUnifiedMediaStorageStatus();
      expect(devStatus.provider).toBe("LOCAL_DEV");
      expect(devStatus.available).toBe(true);
      expect(devStatus.cloudinaryConfigured).toBe(false);

      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      const prodStatus = getUnifiedMediaStorageStatus();
      expect(prodStatus.available).toBe(false);
      expect(prodStatus.reason).toMatch(/CLOUDINARY_CLOUD_NAME/i);
    });
  });

  describe("Test C — Role-Based Media Access Policy Matrix", () => {
    it("enforces upload purpose permissions across SUPER_ADMIN, CMS Editor, OWNER, BROKER, and BUYER", () => {
      // SUPER_ADMIN & CMS Editor (ADMIN) can upload CMS and editorial assets
      expect(() =>
        assertCanUploadForPurpose(superAdminActor, "HOMEPAGE_BANNER")
      ).not.toThrow();
      expect(() =>
        assertCanUploadForPurpose(cmsEditorActor, "BLOG_COVER")
      ).not.toThrow();

      // Only SUPER_ADMIN (admin:manage_cms_settings) can upload BRAND_LOGO & FAVICON
      expect(() =>
        assertCanUploadForPurpose(superAdminActor, "BRAND_LOGO")
      ).not.toThrow();
      expect(() =>
        assertCanUploadForPurpose(cmsEditorActor, "BRAND_LOGO")
      ).toThrow(/super administrators/i);

      // OWNER can upload property media & verification docs, but NOT homepage banners or site logos
      expect(() =>
        assertCanUploadForPurpose(ownerActorA, "PROPERTY_PHOTO")
      ).not.toThrow();
      expect(() =>
        assertCanUploadForPurpose(ownerActorA, "PRIVATE_VERIFICATION_DOC")
      ).not.toThrow();
      expect(() =>
        assertCanUploadForPurpose(ownerActorA, "HOMEPAGE_BANNER")
      ).toThrow(/permission/i);

      // BUYER can only upload USER_AVATAR, blocked from PROPERTY_PHOTO & CMS
      expect(() =>
        assertCanUploadForPurpose(buyerActor, "USER_AVATAR")
      ).not.toThrow();
      expect(() =>
        assertCanUploadForPurpose(buyerActor, "PROPERTY_PHOTO")
      ).toThrow(/permission/i);
      expect(() =>
        assertCanUploadForPurpose(buyerActor, "CMS_CONTENT_IMAGE")
      ).toThrow(/permission/i);
    });

    it("prevents cross-owner and cross-agency asset mutation and blocks CMS editors from private KYC docs", async () => {
      const ownerAAsset = {
        id: "asset_owner_a_1",
        uploadedById: ownerActorA.userId,
        ownerUserId: ownerActorA.userId,
        agencyId: null,
        visibility: "PUBLIC",
        purpose: "PROPERTY_PHOTO",
      };

      // Owner A can update their own asset
      await expect(
        assertCanManageAsset(ownerActorA, ownerAAsset, "UPDATE")
      ).resolves.toBeUndefined();
      // Owner B is blocked (403)
      await expect(
        assertCanManageAsset(ownerActorB, ownerAAsset, "UPDATE")
      ).rejects.toThrow(/permission/i);
      // Broker from Agency 1 is blocked from Owner A's asset
      await expect(
        assertCanManageAsset(brokerActorAgency1, ownerAAsset, "UPDATE")
      ).rejects.toThrow(/permission/i);
      // Permanent deletion requires SUPER_ADMIN
      await expect(
        assertCanManageAsset(ownerActorA, ownerAAsset, "DELETE_PERMANENT")
      ).rejects.toThrow(/SUPER_ADMIN/i);
      await expect(
        assertCanManageAsset(superAdminActor, ownerAAsset, "DELETE_PERMANENT")
      ).resolves.toBeUndefined();

      const privateKycAsset = {
        id: "asset_kyc_owner_a",
        uploadedById: ownerActorA.userId,
        ownerUserId: ownerActorA.userId,
        agencyId: null,
        visibility: "PRIVATE",
        purpose: "PRIVATE_VERIFICATION_DOC",
        status: "AVAILABLE",
        deletedAt: null,
      };

      // Owner A and Super Admin can read Owner A's private verification doc
      await expect(
        assertCanReadPrivateAsset(ownerActorA, privateKycAsset)
      ).resolves.toBeUndefined();
      await expect(
        assertCanReadPrivateAsset(superAdminActor, privateKycAsset)
      ).resolves.toBeUndefined();
      // Owner B is blocked!
      await expect(
        assertCanReadPrivateAsset(ownerActorB, privateKycAsset)
      ).rejects.toThrow(/permission/i);
    });

    it("excludes PRIVATE assets from GlobalMediaPicker (CMS_PICKER scope) and forces PRIVATE visibility on verification docs", async () => {
      const where = await buildAuthorizedAssetWhere(superAdminActor, "CMS_PICKER");
      expect(where.visibility).toBe("PUBLIC");
      expect(
        resolvePermittedVisibilityForPurpose("PRIVATE_VERIFICATION_DOC", "PUBLIC")
      ).toBe("PRIVATE");
    });
  });

  describe("Test D — Private Media Signed Tokens & Route Isolation", () => {
    it("issues short-lived HMAC-SHA256 tokens bound to assetId and userId and rejects tampering or mismatch", () => {
      const issued = createPrivateMediaAccessToken({
        assetId: "asset_private_123",
        userId: ownerActorA.userId!,
        ttlSeconds: 300,
      });

      const validCheck = verifyPrivateMediaAccessToken(
        issued.token,
        "asset_private_123",
        ownerActorA.userId!
      );
      expect(validCheck.assetId).toBe("asset_private_123");
      expect(validCheck.userId).toBe(ownerActorA.userId);

      // Wrong assetId rejected
      expect(() =>
        verifyPrivateMediaAccessToken(
          issued.token,
          "asset_other_999",
          ownerActorA.userId!
        )
      ).toThrow(/does not match/i);

      // Wrong userId rejected
      expect(() =>
        verifyPrivateMediaAccessToken(
          issued.token,
          "asset_private_123",
          ownerActorB.userId!
        )
      ).toThrow(/does not match/i);

      // Tampered signature rejected
      const tampered = `${issued.token.slice(0, -4)}ffff`;
      expect(() =>
        verifyPrivateMediaAccessToken(
          tampered,
          "asset_private_123",
          ownerActorA.userId!
        )
      ).toThrow(/signature/i);
    });
  });

  describe("Test G — Single-Pass Image Optimization & Non-Destructive Transformations", () => {
    it("builds single-pass Cloudinary delivery URLs and avoids double transformation", () => {
      const rawCloudinary =
        "https://res.cloudinary.com/bhumisetu/image/upload/v1700000000/bhumisetu/properties/tower.jpg";

      const cardUrl = buildOptimizedMediaUrl(rawCloudinary, "propertyCard", {
        aspectRatio: "16:9",
        rotateDeg: 90,
      });
      expect(cardUrl).toBe(
        "https://res.cloudinary.com/bhumisetu/image/upload/f_auto,q_auto:good,w_720,ar_16:9,c_fill,g_auto,a_90/v1700000000/bhumisetu/properties/tower.jpg"
      );

      // Calling buildOptimizedMediaUrl again on an already-transformed URL does NOT duplicate f_auto
      expect(buildOptimizedMediaUrl(cardUrl, "hero")).toBe(cardUrl);

      // Local curated paths remain clean for Next.js <Image /> optimization
      expect(buildOptimizedMediaUrl("/images/cities/mumbai.jpg", "propertyCard")).toBe(
        "/images/cities/mumbai.jpg"
      );

      const videoPoster = buildVideoPosterUrl(
        "https://res.cloudinary.com/bhumisetu/video/upload/v1/walkthrough.mp4"
      );
      expect(videoPoster).toBe(
        "https://res.cloudinary.com/bhumisetu/video/upload/so_1,f_jpg,q_auto,w_720/v1/walkthrough.jpg"
      );
    });

    it("computes non-destructive CSS aspect ratio, focal point, and rotation preview styles", () => {
      const styles = getNonDestructivePreviewStyle({
        aspectRatio: "4:3",
        focalX: 25,
        focalY: 75,
        rotateDeg: 180,
      });
      expect(styles.aspectRatioCss).toBe("4 / 3");
      expect(styles.objectPosition).toBe("25% 75%");
      expect(styles.rotateDeg).toBe(180);
    });
  });
});
