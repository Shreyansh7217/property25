# 12 — Media Upload, Validation & Real Progress

Preserved and verified inside `src/components/posting/property-media-uploader.tsx`:

- **Dual Selection Support:** Drag-and-drop dropzone plus standard `Choose Files` input (works on desktop and mobile photo libraries without requiring drag gestures) plus `Select from My Uploaded Media`.
- **Real Client + Server Validation:** Enforces exact limits (`maxImages`, `maxFloorPlans`, `maxVideos`, `maxBrochures`, `maxImageSizeMb`, `maxVideoSizeMb`, `maxDocumentSizeMb`), MIME restrictions (`JPEG/PNG/WEBP` for photos, `MP4/WEBM` for video, `PDF` for brochures; SVG/executables blocked), and server-side signature checks on `POST /api/media/upload`.
- **Real Measurable Upload Progress:** Uses `XMLHttpRequest.upload.onprogress` to drive accessible `role="progressbar"` indicators (`aria-valuenow`, real percentage) — never displaying fake completion before server confirmation.
- **Recoverable Failures:** Failed files stay visible in `uploadQueue` with exact error reason, one-click `Retry`, and `Dismiss` actions.
