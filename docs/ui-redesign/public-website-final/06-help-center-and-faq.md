# 06 — Help Center & FAQ Experience

**Routes:** `/help`, `/help/[slug]`, `/faq`  
**Files Modified:**
- `src/components/website/editorial-hub-views.tsx`
- `src/components/website/faq-explorer-view.tsx`
- `src/components/website/editorial-primitives.tsx`
- `src/app/(public)/help/[slug]/page.tsx`

## 1. Help Center (`/help` & `/help/[slug]`)

- **Search-First Hero:** Warm Ivory Creme centered hero (`max-w-5xl`) featuring accessible `#help-search-input` (`Search Help Center`) with live deterministic client-side filtering across article titles, excerpts, summaries, and category names, plus one-click clear control.
- **6 Visual Topic Category Cards:** Upgraded with contextual Lucide line icons (`Compass` for Getting Started, `ShieldCheck` for Account & Security, `Search` for Searching & Shortlisting, `FileCheck2` for Posting & Moderation, `Briefcase` for Broker & Agency CRM, `LifeBuoy` for Enquiries/Visits/Support), accurate article counts, and accessible `aria-pressed` selection states.
- **Help Articles & Quick Answers:** 2-column scannable help cards with category micro-label, reading time, Deep Slate titles, and Burgundy Prime `Read Help Guide ->` action, followed by featured FAQ accordions and a Deep Slate Support CTA banner (`Open Support Ticket`, `Report a Listing`).
- **Empty State Recovery:** Searching an unmatched query surfaces `ContentEmptyState` (`No help articles matched your query`) with `Show All Help Articles` reset control (`screenshots/interaction-states/help-search-empty.png`).

## 2. FAQ Directory (`/faq`)

- **Centered Search & Category Filter Tabs:** Instant search across all 20 Q&As + rectangular `rounded-lg` category tabs (`All Topics`, `General Platform`, `Buyers & Tenants`, `Property Owners`, `Brokers & Agencies`, `Builders & Developers`, `Property Posting & Media`, `Enquiries & Site Visits`, `Calculators & Area Tools`, `Privacy, Security & Support`) with Burgundy Prime active state.
- **Accessible Accordions (`EditorialFaqAccordion`):** Question titles upgraded from Burgundy `text-primary` to high-contrast Deep Slate `text-foreground`; semantic `<button aria-expanded aria-controls>` with `aria-labelledby` panels and smooth open/close affordances.
- **Closing Escalation Banner:** Deep Slate CTA directing unresolved queries to `/contact` or `/help`.

## 3. Verification Evidence

- Help Center before/after: `screenshots/before-after/baseline-help-1440.png` -> `screenshots/before-after/after-help-1440.png`
- Help Article detail: `screenshots/desktop/help-article.png`
- FAQ before/after: `screenshots/before-after/baseline-faq-1440.png` -> `screenshots/before-after/after-faq-1440.png`
- Interaction states: `screenshots/interaction-states/help-search-empty.png`, `screenshots/interaction-states/faq-accordion-active.png`
- Automated tests: `tests/phase25-public-website.test.tsx` (category `aria-pressed`, empty-state reset, FAQ accordion toggle).
