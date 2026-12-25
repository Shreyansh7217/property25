# 07 — Project Details Information Hierarchy (`/projects/[slug]`)

## Section Flow (12-Column Desktop Architecture, `max-w-[1360px]`)
1. **Breadcrumb & Back Navigation:** `Home › New Projects › [City] › [Project Name]` + `Back to New Projects`.
2. **Project Identity Header:** Developer link badge, single deduplicated `PropertyStatusBadge`, `Verified Project` badge (when verified), H1 project name, canonical location + BHK summary, and Warm Ivory price/CTA block (`Enquire Now`, `Book Visit`, `Brochure`, accessible `Share` button with clipboard confirmation).
3. **Architectural Media Gallery:** Mosaic hero + thumbnails + Radix fullscreen viewer + on-demand video walkthrough.
4. **Sticky Section Nav (`ProjectSectionNav`):** Dynamically includes only sections backed by real data (`Overview`, `Configurations`, `Floor Plans`, `EMI Estimate`, `Towers`, `Amenities`, `Construction`, `RERA`, `Documents`, `Location`, `Developer`, `Active Listings`) with `IntersectionObserver` Burgundy active highlight.
5. **Primary Content Rail (8 Cols):**
   - Overview & Key Specifications Grid (`ProjectOverviewGrid`) + About Project description.
   - Interactive Configurations, Areas & Pricing (`ProjectConfigurationsSection`) syncing selection to Enquiry & EMI Estimator.
   - Floor Plans & Master Layouts (`ProjectFloorPlansSection`).
   - Inline Home Loan EMI Estimator (`PropertyEMICalculator`, rendered when starting/unit price > 0).
   - Towers, Blocks & Development Scale (`ProjectTowersSection`).
   - Documented Amenities (`ProjectAmenitiesSection`).
   - Construction Status & Timeline (`ProjectConstructionSection`).
   - RERA & Regulatory Information (`ProjectReraSection`).
   - Project Documents & Brochures (`ProjectDocumentsSection`).
   - Location & Locality Context (deep-linking to `/cities/[slug]` and locality search).
   - Developer Summary Card & Linked Active Properties.
6. **Sticky Direct Developer Desk (4 Cols):** `ProjectContactPanel` staying aligned while scrolling (`pb-24 lg:pb-0` mobile sticky bar clearance).
7. **More Published Projects in City:** Truthful same-city discovery list when related projects exist.
