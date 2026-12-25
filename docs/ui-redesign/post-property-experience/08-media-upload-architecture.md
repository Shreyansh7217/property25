# 08 — Media Upload Architecture (Phase 24)

## Component & Backend Contract
- **UI Component:** `src/components/posting/property-media-uploader.tsx`
- **Upload Endpoint:** `POST /api/media/upload` (multipart FormData: `file`, `mediaType`, `altText`)
- **Cleanup Endpoint:** `DELETE /api/media/upload/[assetId]` (automatic cleanup of unattached freshly uploaded `CmsAsset` files removed before DB link)
- **Media Library Reuse:** Preserves `MediaPickerTriggerButton` (`scopeMode="MY_ASSETS"`) to attach already-uploaded media without duplicate uploads.

## Supported Media Streams & Enforced Limits
| Stream | Accepted MIME Types | Configured Policy Limit |
|---|---|---|
| Property Photos (`IMAGE`) | `image/jpeg`, `image/png`, `image/webp` | Up to `limits.maxImages`, `limits.maxImageSizeMb` each |
| Floor Plans (`FLOOR_PLAN`) | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` | Up to `limits.maxFloorPlans`, `limits.maxDocumentSizeMb` each |
| Walkthrough Videos (`VIDEO`) | `video/mp4`, `video/webm` | Up to `limits.maxVideos`, `limits.maxVideoSizeMb` each |
| Brochures (`BROCHURE`) | `application/pdf` | Up to `limits.maxBrochures`, `limits.maxDocumentSizeMb` each |

## Security Validation & Truthful Progress
- **SVG Security Block:** Client-side pre-check immediately rejects `.svg` files / `image/svg+xml` with exact alert: `"SVG files are blocked for security. Upload JPEG, PNG, WEBP, PDF, or MP4."` (mirrored by server-side binary signature verification).
- **Empty & Oversized File Guard:** Rejects `0`-byte files and files exceeding configured MB thresholds with clear file-specific error alerts before uploading.
- **Count Quota Guard:** Prevents uploading beyond configured per-stream limits.
- **Real Upload Progress Bar (`Phase 24 Upgrade`):** Renders an accessible `<div role="progressbar" aria-valuenow={q.progressPct}>` driven strictly by real `XMLHttpRequest.upload.onprogress` events (never simulated timers), alongside per-file `Retry` and `Dismiss` controls on network/server failure.

## Visual Ergonomics, Cover Photo & Reordering
- **Dropzone (`min-h-[188px]`):** Warm Ivory Creme dashed container transitioning to Burgundy Prime highlight on drag-over, paired with a Burgundy Prime `Choose Files` CTA button.
- **4:3 Media Management Grid (`grid-cols-1 sm:grid-cols-2`):** Clean media cards displaying media type badge, Burgundy Prime `Cover Photo` badge with star icon, photo category dropdown (`Exterior`, `Living Room`, `Bedroom`, `Kitchen`, etc.), floor plan title input, optional caption input, accessible `Move media left` / `Move media right` reorder buttons, `Set Cover` button, and `Remove` button (automatically promoting the next remaining image to `isPrimary: true` if the cover photo is deleted).
