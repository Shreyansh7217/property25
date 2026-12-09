# CMS Section Registry (`src/validations/cms.ts` & `src/components/cms/cms-sections.tsx`)

## Registered Visual Section Types
1. `HERO`: Full-width hero banner with eyebrow, heading, description, primary CTA, and optional cover image.
2. `SPLIT_HERO`: Two-column hero with eyebrow, heading, description, dual CTAs, trust badges, and media panel.
3. `TEXT_IMAGE`: Split narrative block with eyebrow, body copy, bullet points, CTA button, and left/right image positioning.
4. `FEATURE_GRID`: Responsive multi-card grid for platform capabilities and value propositions.
5. `PROCESS_STEPS`: Numbered step-by-step workflow cards with optional badges and links.
6. `ROLE_ECOSYSTEM`: Role-tailored cards for `BUYER`, `TENANT`, `OWNER`, `BROKER`, and `BUILDER` with feature highlights and onboarding CTAs.
7. `CALLOUT`: Highlighted banner supporting `info`, `accent`, `warning`, and `compliance` tones.
8. `TEXT`: Multi-paragraph editorial copy block.
9. `FAQ`: Expandable question-and-answer accordion section.
10. `CTA`: High-contrast conversion banner with primary action button.
11. `CONTACT_SUPPORT_CTA`: Support & Help Center escalation banner with primary/secondary actions and support note.
12. `EDITORIAL_HIGHLIGHTS`: Dynamic showcase linking to Blog, Guides, or Help Center resources.
13. `IMAGE`: Single featured architectural or city photograph with caption.
14. `IMAGE_GALLERY`: Multi-column visual gallery with captions.
15. `VIDEO_SECTION`: Poster-backed walkthrough media section restricted to verified `/images/` assets or approved HTTPS embeds.
16. `LEGAL_DOCUMENT`: Versioned policy renderer displaying `documentVersion`, `effectiveDate`, `lastUpdatedDate`, `reviewStatus` (`DRAFT_REQUIRES_LEGAL_REVIEW`), and numbered clauses.
17. `DIVIDER_SPACER`: Configurable vertical spacing and horizontal divider rule.
