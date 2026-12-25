# 06 — Project, Developer & Regulatory Information

**Phase:** Super Master Prompt 18/50

---

## 1. Dedicated Project Overview (`src/components/property/detail/property-project-and-developer.tsx`)

- **Trigger Condition:** Renders (`id="project"`) strictly when `property.project` is populated — completely omitted (along with its `Project` section nav link) for standalone properties without a linked project.
- **Additive Real Schema Fields (`src/modules/properties/detail-service.ts`):** Extended `DETAIL_PROPERTY_INCLUDE` to read existing real `Project` columns (`description`, `coverImageUrl`, `totalAreaAcres`, `launchDate`, `possessionDate`, `priceRangeMin`, `priceRangeMax`, `units.bhkConfig`, and linked `organization` metadata) with zero DB schema or API breaking changes.
- **Visual Composition:** Subtle Warm Ivory Creme (`bg-warm/35`) card with `10–14px` radius (`rounded-xl`), optional `4:3` left cover image ONLY when `coverImageUrl` exists (zero stock image substitution!), clean fact grid (`Project Status`, `Total Towers`, `Total Units`, `Project Area` in Acres, `Configurations`, `Launch Date`, `Possession Target`, `Project Price Range`), explicit Project RERA ID, and direct `View Project Details →` link to `/projects/[slug]`.

---

## 2. Truthful Developer Identity (`PropertyDeveloperInformation`)

- Displays strictly recorded source fields from `project.developer*` or an actual `BUILDER` advertiser organization: developer name, logo (when uploaded; clean monogram fallback otherwise), `Registered Builder Organization` indicator when organization status is `VERIFIED`, Headquarters City, Established Year, active listings count (only when `> 0`), concise description, and `Developer Profile →` link to `/developers/[slug]` when slug exists.
- Never invents years of operation, completed/ongoing project counts, developer ratings, or trust awards.

---

## 3. RERA & Regulatory Transparency (`PropertyRegulatoryInformation`)

- Renders strictly when `property.reraRegistrationNo` or `project.reraRegistrationNo` exists.
- Explicitly distinguishes:
  - **`Identifier Reviewed on Platform`** (`property.isVerified === true`) vs **`Advertiser Supplied`** (`property.isVerified === false`).
  - Always includes a clear legal due-diligence reminder instructing buyers to independently verify statutory status on the relevant State RERA portal.
- Zero fake government seals, zero fabricated registration numbers, and zero implied statutory certification.
