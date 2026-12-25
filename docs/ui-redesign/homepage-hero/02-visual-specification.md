# Property25 — Phase 07 Hero Visual & Responsive Specification

## 1. Approved Brand Palette Application
- **Ivory Creme (`#F8F4EA` via `bg-warm`):** Upper editorial hero stage (`404px` on `lg+`, continuous stage on `< lg`), City Select surface (`bg-warm/75`), search refinement tray (`bg-warm/65`), Mobile Search Sheet header (`bg-warm/70`).
- **Burgundy Prime (`#6B0F29` via `bg-primary` / `text-primary`):** Primary `Search Properties` CTA (`12.17:1` white-on-burgundy contrast), active Transaction Intent tab bottom bar (`2.5px`), headline closing accent (`next move.`), active BHK / Status / Property Type chips, active mobile mode pill, location pin icon, focus rings.
- **Slate Blue (`#2F4A64` via `text-slate-blue-700`):** Uppercase hero eyebrow (`INDIA'S PROPERTY MARKETPLACE`), filter group labels (`BUDGET`, `BHK`, `STATUS`), `EXPLORE` shortcuts label, `Advanced Filters` control, `Jump to Featured Residences` link, autocomplete group headers.
- **Deep Slate (`#1E2936` via `text-foreground`):** Primary Manrope H1 (`13.41:1` contrast on Ivory Creme), search labels, active values.
- **Soft Gray (`#D5D9DD` via `border-border`):** Hairline borders around architectural frame, omnibox, refinement tray, and chips.

## 2. Typography Hierarchy (`Manrope` + `Inter`)
- **Eyebrow:** Inter `11–12px`, bold, uppercase, `+0.13em` tracking, prefixed by a `24px × 2.5px` Burgundy rule.
- **Primary H1:** Manrope ExtraBold (`800`), `-0.03em` tracking, `1.09` line-height — `26px` (`320px`) → `30px` (`375px+`) → `38px` (`sm:`) → `46px` (`lg:`) → `50px` (`xl:`). Default copy: *"Find the right property for your next move."* (CMS `heroCopy.heading` overrides cleanly when configured).
- **Subtitle:** Inter `13.5–15.5px`, `text-muted-foreground`, `max-w-xl` (`line-clamp-2` only below `375px` so search remains above the fold on `320×568`).
- **Numeric Controls:** `.tnum` (`font-variant-numeric: tabular-nums`) on budget brackets and PIN codes.

## 3. Architectural Photography Strategy & Licensing
- **Primary Hero Asset:** [`public/images/marketplace-hero.jpg`](../../../public/images/marketplace-hero.jpg) (`1536×1024`, existing authorized first-party repository asset — sunlit contemporary Indian residential apartment courtyard with sandstone masonry, bougainvillea, and mature landscaped trees).
- **Licensing Status:** Existing approved internal repository asset listed in `MARKETPLACE_MEDIA_CATALOG` (`id: "hero-courtyard"` in [`src/lib/constants/media-assets.ts`](../../../src/lib/constants/media-assets.ts)); zero watermarked or third-party hotlinked images.
- **Responsive Framing:** `object-cover object-[center_44%]`, `sizes="(max-width: 1023px) 100vw, 48vw"`, `priority` enabled; frame height `126px` (`320px`) → `152px` (`375px`) → `224px` (`640px`) → `304px` (`1024px+`). Zero dark wash overlay. Optional CMS `videoUrl` preserved with `prefers-reduced-motion` guard.

## 4. Responsive Layout Behavior
- **Desktop (`1024px–1920px`):** 2-column asymmetrical top stage (`1.04fr : 0.96fr`) with elevated `HeroSearch` omnibox straddling the Ivory-to-White boundary (`lg:-mt-9`), followed by horizontal `Explore` shortcuts and `Jump to Featured Residences`. Search CTA bottom sits at `524–537px` (comfortably above `768px` and `900px` folds).
- **Tablet (`768px–820px`):** Continuous warm Ivory Creme stage, wide landscape photo (`224px`), full typography + full `HeroSearch` omnibox (`searchCtaBottom` `821–863px`, above fold).
- **Mobile (`320px–430px`):** Continuous warm Ivory Creme stage, compact daylight courtyard photo (`126–152px`), concise headline + Pan-India coverage link + interactive `HomeSearchExperience` compact card (`Buy / Rent / Commercial / Plots / Projects` + tap-to-search bar opening full `90dvh` accessible bottom sheet). Search card sits completely above the fold even at `320×568` (`562px <= 568px`).
