# 04 — Projects Directory & Card System

## Brand Palette Discipline Applied
- **Burgundy Prime (`#6B0F29`):** Primary CTAs (`View Project`, `Search`, `Explore Active Properties`), active BHK/city filter chips, and active list/grid toggle buttons.
- **Slate Blue (`#2F4A64`):** Section eyebrows (`Geographic Discovery`, `For Builders & Developers`), architectural metadata icons (`Building2`, `Layers`, `Calendar`, `MapPin`, `ShieldCheck`), and RERA monospace accents.
- **Ivory Creme (`#F8F4EA`):** Editorial hero top wash, card pricing rail (`bg-warm/45`), developer monogram tiles, RERA toggle strip, and active filter chips.
- **Deep Slate (`#1E2936`):** Primary headings, form input text, dropdown labels, price figures (`tabular-nums`), and subtle cover-image bottom scrims (`bg-inverse`).
- **Soft Gray (`#D5D9DD`):** Hairline `1px` borders across cards, inputs, selects, and section dividers.

## Card Enhancements
- **List View (`ProjectListCard`):** 12-column desktop split (`4` cover media / `5` developer, title, location, BHK chips, scale, RERA / `3` Warm Ivory pricing & CTA rail), zero duplicate `PropertyStatusBadge` clutter, and `startNavigationProgress()` triggered immediately on click.
- **Grid View (`ProjectGridCard`):** Consistent `16:10` architectural image framing, clean single-row builder + possession metadata, tabular starting price, and Burgundy `View Project` CTA.
- **Context-Aware Empty States:** Distinguishes active filter misses (`No published projects match your filters` + Reset CTA) from zero-inventory onboarding (`No new residential projects published yet` + direct navigation to `/properties`, `/cities`, and `/for-builders`).
