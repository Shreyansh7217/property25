import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  listMediaAssets,
  uploadMediaBuffer,
} from "@/modules/media/service";
import { PropertyValidationError } from "@/modules/properties/errors";
import { MEDIA_UPLOAD_PURPOSES, type MediaUploadPurposeValue } from "@/validations/media";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const url = new URL(request.url);
    const rawQuery: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      rawQuery[key] = value;
    });
    const data = await listMediaAssets(actor, rawQuery);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      throw new PropertyValidationError("Multipart form-data payload is required.");
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      throw new PropertyValidationError("Uploaded file field is missing.");
    }

    const rawPurpose = String(formData.get("purpose") ?? "CMS_CONTENT_IMAGE").toUpperCase();
    const purpose: MediaUploadPurposeValue = (MEDIA_UPLOAD_PURPOSES as readonly string[]).includes(rawPurpose)
      ? (rawPurpose as MediaUploadPurposeValue)
      : "CMS_CONTENT_IMAGE";

    const rawVis = formData.get("visibility") ? String(formData.get("visibility")).toUpperCase() : undefined;
    const visibility =
      rawVis === "PUBLIC" || rawVis === "PRIVATE" || rawVis === "ORGANIZATION" || rawVis === "AUTHENTICATED"
        ? rawVis
        : undefined;

    const folderIdRaw = formData.get("folderId");
    const folderId = typeof folderIdRaw === "string" && folderIdRaw.trim() ? folderIdRaw.trim() : null;

    const agencyIdRaw = formData.get("agencyId");
    const agencyId = typeof agencyIdRaw === "string" && agencyIdRaw.trim() ? agencyIdRaw.trim() : null;

    const altTextRaw = formData.get("altText");
    const altText = typeof altTextRaw === "string" ? altTextRaw.slice(0, 240) : null;

    const captionRaw = formData.get("caption");
    const caption = typeof captionRaw === "string" ? captionRaw.slice(0, 320) : null;

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    const data = await uploadMediaBuffer(actor, {
      buffer,
      declaredMime: fileEntry.type,
      originalName: fileEntry.name,
      purpose,
      visibility,
      folderId,
      agencyId,
      altText,
      caption,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
