import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { getCmsStorageStatus } from "@/lib/cms/storage";
import { cmsErrorResponse } from "@/lib/cms/http";
import { listMediaAssets, uploadMediaBuffer } from "@/modules/media/service";
import { PropertyValidationError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const url = new URL(request.url);
    const q = url.searchParams.get("q") ?? undefined;
    const [result, storage] = await Promise.all([
      listMediaAssets(actor, { scopeMode: "ADMIN_LIBRARY", pageSize: 48, q }),
      Promise.resolve(getCmsStorageStatus()),
    ]);
    return NextResponse.json({ items: result.items, totalCount: result.totalCount, storage });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const storage = getCmsStorageStatus();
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
      throw new PropertyValidationError("No uploaded file provided.");
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    const uploaded = await uploadMediaBuffer(actor, {
      buffer,
      declaredMime: fileEntry.type,
      originalName: fileEntry.name,
      purpose: "CMS_CONTENT_IMAGE",
      visibility: "PUBLIC",
    });

    return NextResponse.json({ data: uploaded }, { status: 201 });
  } catch (error) {
    return cmsErrorResponse(error);
  }
}
