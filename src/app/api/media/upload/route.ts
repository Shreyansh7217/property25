import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import {
  getPropertyMediaStorageStatus,
  uploadPropertyMediaAsset,
} from "@/lib/property/media-storage";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { PropertyValidationError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

const ALLOWED_MEDIA_TYPES = new Set([
  "IMAGE",
  "FLOOR_PLAN",
  "VIDEO",
  "BROCHURE",
  "SITE_PLAN",
]);

export async function GET() {
  try {
    const actor = await getCurrentActor();
    if (!actor.isAuthenticated) {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "Sign in to check upload availability." },
        { status: 401 }
      );
    }
    return NextResponse.json({ storage: getPropertyMediaStorageStatus() }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "property:create_draft");

    const storage = getPropertyMediaStorageStatus();
    if (!storage.available) {
      return NextResponse.json(
        { error: "STORAGE_UNAVAILABLE", message: storage.reason },
        { status: 503 }
      );
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      throw new PropertyValidationError("Multipart form-data payload is required.");
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      throw new PropertyValidationError("No file field found in upload request.");
    }

    const mediaTypeRaw = String(formData.get("mediaType") ?? "IMAGE").toUpperCase();
    const mediaType = ALLOWED_MEDIA_TYPES.has(mediaTypeRaw)
      ? (mediaTypeRaw as "IMAGE" | "FLOOR_PLAN" | "VIDEO" | "BROCHURE" | "SITE_PLAN")
      : "IMAGE";

    const altTextRaw = formData.get("altText");
    const altText = typeof altTextRaw === "string" ? altTextRaw.slice(0, 240) : undefined;

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadPropertyMediaAsset(actor, {
      buffer,
      declaredMime: fileEntry.type,
      originalName: fileEntry.name,
      mediaType,
      altText,
    });

    return NextResponse.json({ asset: uploaded }, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
