# Media Performance & Website Optimization Report

## 1. Image Delivery & Layout Shift Prevention

1. **Single-Pass Optimization**:
   - `buildOptimizedMediaUrl` (`src/lib/media/optimization.ts`) ensures Cloudinary URLs carry `f_auto,q_auto:good,w_<variant>` directly and sets `unoptimized={true}` on `<Image>` to prevent double-compression through Next.js's local image proxy.
   - Local static (`/images/...`) and local-dev (`/api/media/file/...`) assets are optimized by Next.js `<Image>` into `image/avif` and `image/webp` (`next.config.ts`) with responsive `sizes` hints.
2. **CLS Prevention**:
   - Every image container in `OptimizedMediaImage`, `MarketplaceImage`, `PropertyCard`, `PropertyMediaShowcase`, and `MediaLibraryWorkspace` reserves explicit aspect ratio space (`aspect-[16/10]`, `aspect-video`, `aspect-square`, or explicit `width` / `height` extracted during upload via `parseImageDimensions`).
3. **Priority vs Lazy Loading**:
   - Above-the-fold hero images and primary property showcase photos use `priority={true}`.
   - Below-the-fold cards, thumbnails, and gallery items use `loading="lazy"`.

## 2. Bandwidth-Conscious Video & PDF Delivery

1. **`OptimizedVideoPlayer`**:
   - Renders a lightweight poster frame first (`buildVideoPosterUrl` or custom poster) with `preload="none"`.
   - The HTML5 `<video>` element is mounted only after user interaction (`onClick`), eliminating background video bandwidth on property detail and CMS pages.
2. **`SafePdfPreview`**:
   - Renders a compact metadata card (`title`, `badgeText`, `sizeLabel`) first.
   - Inline `<iframe loading="lazy">` mounts only when the user clicks **Preview PDF**.
   - Direct download links append `?download=1` (`Content-Disposition: attachment`).

## 3. Upload Concurrency & Memory Hygiene

- `MediaUploadManager` (`src/components/media/media-upload-manager.tsx`) caps concurrent uploads at `maxConcurrentUploads = 3` (configurable in `MediaPlatformSettings`) so large multi-file batches never saturate browser connections.
- All `URL.createObjectURL` preview blobs are revoked via `URL.revokeObjectURL` when items are removed or the component unmounts.
