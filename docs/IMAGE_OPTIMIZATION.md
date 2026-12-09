# Image, Video & PDF Optimization Strategy

## 1. Single-Pass Image Optimization

BhumiSetu eliminates double-compression and oversized image payloads through `buildOptimizedMediaUrl` (`src/lib/media/optimization.ts`) and `OptimizedMediaImage` (`src/components/media/optimized-media.tsx`):

| Variant Preset | Target Width | Primary Usage |
| --- | --- | --- |
| `tinyThumb` | `160px` | Admin tables, compact list rows, picker chips |
| `dashboardThumb` | `360px` | Owner/Broker inventory tables, revision cards |
| `adminCard` | `420px` | `/admin/media` grid cards, Global Media Picker grid |
| `propertyCard` | `720px` | Search result cards, homepage featured property cards |
| `editorialMedium` | `960px` | Blog/Guide article cards, inline editorial images |
| `propertyGallery` | `1440px` | Property detail primary showcase & side thumbnails |
| `hero` | `1920px` | Homepage hero banner & full-bleed split heroes |
| `fullscreen` | `2048px` | Lightbox modal & Media Library fullscreen inspector |

- **Cloudinary Assets**: `buildOptimizedMediaUrl` injects `f_auto,q_auto:good,w_<width>` (plus optional aspect ratio `ar_<ratio>,c_fill,g_auto` and rotation `a_<deg>`) directly into the Cloudinary delivery path and sets `unoptimized={true}` on `<Image>` so Next.js does not proxy or re-compress an already-optimized CDN asset.
- **Local Curated & Uploaded Assets (`/images/...` and `/api/media/file/...`)**: Served through Next.js `<Image>` with `formats: ["image/avif", "image/webp"]` enabled in `next.config.ts` and explicit responsive `sizes` attributes.

## 2. Non-Destructive Image Transformations

In `/admin/media`, the **Asset Details & Studio** inspector (`src/components/media/media-detail-inspector.tsx`) provides non-destructive presentation controls stored in `CmsAsset.transformations`:
- **Aspect Ratio Presets**: `original`, `1:1`, `4:3`, `3:2`, `16:9`
- **Focal Point Coordinates**: `focalX` (`0–100%`), `focalY` (`0–100%`) mapped to CSS `object-position`
- **Rotation**: `0°`, `90°`, `180°`, `270°`
- **Reset to Original**: One-click reset restores `original` aspect ratio, `50% / 50%` focal point, and `0°` rotation without altering the underlying binary file.

## 3. Bandwidth-Conscious Video & Safe PDF Rendering

- **`OptimizedVideoPlayer`**: Renders a lightweight poster frame first (`preload="none"`) and mounts the `<video>` element only when the user clicks play. Never auto-plays with sound.
- **`SafePdfPreview`**: Displays document title, badge, and file size with **Preview PDF** (sandboxed on-demand `<iframe>`) and **Download** actions (`?download=1` sets `Content-Disposition: attachment`).
