# 08 — Project Media Gallery & Video Experience

## Component: `src/components/projects/project-gallery-lightbox.tsx`
- **Media Origin Transparency:** Every visual explicitly surfaces its `mediaOriginLabel` (`Architectural Rendering / Elevation` vs `Published Property Photo`), never mislabeling CGI renderings as site photographs.
- **Dynamic Category Tabs:** When a project has both architectural renderings and site/unit photos, clean `role="tablist"` tabs (`All Media`, `Architectural Renderings`, `Site & Unit Photos`) filter the gallery cleanly without empty tabs.
- **Architectural Mosaic & Mobile Strip:** Desktop `8 + 4` mosaic with Deep Slate scrim (`bg-inverse/85`) and crisp thumbnail rings (`border-primary`); mobile swipeable hero (`onTouchStart`/`onTouchEnd`, 40px threshold) plus horizontal thumbnail tablist.
- **Accessible Radix Fullscreen Lightbox:** Built on `@radix-ui/react-dialog` (`aria-label="${projectName} media gallery"`), supporting focus trap, Escape dismissal, focus restoration, `ArrowLeft`/`ArrowRight` navigation, `100%` ↔ `150%` zoom toggle, and safe-area thumbnail bar.
- **On-Demand Video Walkthrough Modal:** Radix Dialog triggered only on explicit user click, `preload="metadata"`, native `<video controls>`, zero autoplay.
- **Graceful Media Fallback:** When zero images exist, displays `MediaFallbackSurface` with honest `"Project imagery pending upload"` message instead of broken images or random stock photos.
