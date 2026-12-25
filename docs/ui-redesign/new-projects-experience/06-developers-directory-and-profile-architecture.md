# 06 — Developers Directory & Profile Architecture

## `/developers` Directory Redesign
- **Header:** Warm Ivory editorial header (`max-w-[1360px]`) with architectural facade hero visual (`/images/auth/auth-architecture.jpg`), crisp `rounded-[10px]` search form (`Developer Name or City`, custom-chevron `Operating City`, `RERA Listed` toggle, Burgundy `Search` CTA).
- **Honest Directory Presentation:** Zero synthetic ratings, rankings, or fabricated "years of experience". Displays strictly documented fields: logo or Warm Ivory monogram, verified badge (strictly for `Organization.status === "VERIFIED"`), operating base, established year (when recorded), published project count, RERA reference, active cities, and links to `/developers/[slug]` & `/projects?developer=...`.
- **Verification Policy Strip:** Explains Property25's verification transparency policy and links directly to `/for-builders` and `/projects`.

## `/developers/[slug]` Profile Redesign
- **Warm Editorial Organization Card:** Displays logo/monogram, Verified Developer Organization badge, established year, headquarters city, active cities, official website link (`rel="noopener noreferrer"`), published project count, and `Organization RERA Reference (Provided by Developer)` with independent State RERA verification notice.
- **Stage-Filtered Portfolio (`DeveloperProjectInventory`):** Dynamically builds possession stage tabs (`All`, `Ready to Move`, `Under Construction`, `New Launch`) strictly from the developer's actual published projects, paired with desktop List/Grid toggle.
- **Linked Active Listings:** Renders verified active properties inside the developer's projects when present using production `PropertyCard`.
