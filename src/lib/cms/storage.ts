import { getUnifiedMediaStorageStatus } from "@/modules/media/providers";

export type CmsStorageStatus = {
  available: boolean;
  provider: "CLOUDINARY" | "S3" | "LOCAL_DEV" | "SYSTEM_STATIC" | null;
  reason: string | null;
};

/**
 * Storage provider discovery delegating to the centralized MediaProvider engine.
 * Callers never receive credentials or API secrets.
 */
export function getCmsStorageStatus(): CmsStorageStatus {
  const status = getUnifiedMediaStorageStatus();
  return {
    available: status.available,
    provider: status.provider,
    reason: status.reason,
  };
}
