# 04 — Real Estate Marketplace Component Architecture

Phase 05 separates presentation primitives from route/database coupling so every marketplace component can be composed cleanly across Homepage (Phases 07–12), Search Results (Phases 13–15), Property & Project Detail Pages (Phases 16–18), and Conversion/Posting flows (Phases 19–20).

---

## 1. Location Discovery (`MarketplaceLocationAutocomplete`)
- **Supported Entities:** `CITY`, `LOCALITY`, `SECTOR`, `PROJECT` with entity badges and secondary context (`East Bengaluru, Karnataka`).
- **Concurrency Safety:** Combines debouncing (`220ms`), `AbortController` signal forwarding, and a monotonic sequence counter (`requestSeqRef`) so slow earlier responses never overwrite fresh user input (verified in [`tests/ui-component-library.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/ui-component-library.test.tsx)).
- **Data Integrity:** Displays recent searches strictly when passed by caller; never invents geographic records or tracking.

## 2. Indian Pricing & Budget Filtering (`PropertyPrice`, `BudgetRange`)
- Consumes existing [`src/lib/utils/format.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/utils/format.ts) (`formatIndianPrice`, `formatPricePerSqft`) without altering calculation logic.
- `BudgetRange` cleanly separates `SALE` (`₹10 L`–`₹10 Cr` with Lakh/Cr presets) from `RENT` (`₹5,000`–`₹3 L/mo` with monthly presets), validates `min > max` inline via `role="alert"`, and avoids fabricated distribution histograms.
- `PropertyPrice` supports single sale, project price ranges (`₹1.35 Cr – ₹2.95 Cr`), monthly rental + deposit/maintenance breakdown, `₹/sq.ft.`, and explicit `Price on Request`.

## 3. Category-Aware Property Cards & Specifications
- **`ConfigurationSelector`** automatically suppresses residential BHK buttons when `category` is `COMMERCIAL` or `PLOTS_LAND`.
- **`PropertySpecificationList`** filters out `null`, `undefined`, `""`, and `<= 0` numeric values and blocks `bedrooms` icons on `COMMERCIAL`/`PLOTS_LAND` listings.
- **`PropertyCardFoundation`** enforces zero-collision top media overlays (`PropertyCardBadgeSlot` left + `PropertyCardWishlistSlot` right) across `grid`, `list` (horizontal desktop SRP), and `compact` (280–300px map preview) layouts.

## 4. Media, Carousel, Fullscreen Lightbox & Conversion
- **`PropertyImage`** locks aspect ratio (`16/10`, `16/9`, `4/3`, `square`), bypasses `/_next/image` automatically for protected `/api/property-media/*` and `/images/properties/*` routes, and renders an honest unavailable fallback instead of unrelated stock photos.
- **`ImageCarousel` & `FullscreenGallery`** provide keyboard Arrow/Escape navigation, swipe support, slide counters (`1 / N`), thumbnail strip, and focus restoration with zero autoplay.
- **`EnquiryFormFoundation` & `FileUploadFoundation`** enforce Zod validation, un-preselected consent checkboxes, duplicate-submission prevention, and safe local object-URL previews with cleanup on unmount.
- **`WishlistButton` & `ShareButton`** surface rejected saves and copy failures honestly via `role="alert"` instead of faking success.
